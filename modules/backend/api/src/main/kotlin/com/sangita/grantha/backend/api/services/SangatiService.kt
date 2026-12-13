package com.sangita.grantha.backend.api.services

import com.sangita.grantha.backend.dal.SangitaDal
import com.sangita.grantha.shared.domain.model.*
import kotlin.uuid.Uuid
import java.text.Normalizer
import com.sangita.grantha.backend.dal.repositories.semantics

private fun String.foldSearch() = Normalizer.normalize(this,Normalizer.Form.NFD)
    .lowercase().replace(Regex("[^\\p{L}\\p{N}]"),"")

class SangatiService(private val dal: SangitaDal) {
    suspend fun authorised(actor: Uuid) = dal.users.findById(actor)?.isActive == true &&
        dal.users.getUserRoles(actor).any { it.roleCode == com.sangita.grantha.backend.api.support.Roles.ADMIN }

    suspend fun graph() = SangatiGraph(dal.sangatiGraph.works(),dal.sangatiGraph.placeDeities(),dal.sangatiGraph.semantics())
    suspend fun detail(id: String) = dal.sangatiDecisions.detail(id) ?: throw NoSuchElementException("Published work not found")

    suspend fun queue(page: Int, filters: Map<String,String>): SangatiPage {
        val query = filters["q"].orEmpty().foldSearch()
        fun matches(key: String, value: String?) = filters[key].isNullOrEmpty() || filters[key]==value
        val works = dal.sangatiGraph.works().filter { w ->
            matches("composer",w.composer.id) && matches("place",w.place?.id) &&
                (filters["raga"].isNullOrBlank() || w.ragas.any { matches("raga",it.id) }) &&
                (query.isEmpty() || w.title.foldSearch().contains(query)) &&
                when(filters["evidence"]) {
                    "text" -> w.clues.any { !it.startsWith("Place ·") }
                    "place" -> w.clues.any { it.startsWith("Place ·") }
                    "none" -> w.clues.isEmpty()
                    else -> true
                }
        }
        val counts = works.groupingBy { it.status }.eachCount() + mapOf(
            "ALL" to works.size, "LINKED" to works.count { it.deity!=null },
            "OPEN" to works.count { it.openGap() },
            "DEFER" to works.count { it.outcome=="DEFER" },
            "REVIEWED" to works.count { it.outcome in listOf("INDETERMINATE","INAPPLICABLE") })
        val items = works.filter {
            matches("outcome",it.outcome) && when(filters["status"]) {
                "OPEN" -> it.openGap()
                "LINKED" -> it.deity!=null
                else -> matches("status",it.status)
            }
        }
        return SangatiPage(items.drop(page*20).take(20),items.size,counts)
    }

    private fun SangatiWork.openGap() = deity==null && outcome !in listOf("INDETERMINATE","INAPPLICABLE","DEFER")

    suspend fun decide(id: String, actor: Uuid, cmd: SangatiCommand): String {
        require(Uuid.parse(cmd.requestId).toString()==cmd.requestId)
        return dal.sangatiDecisions.decide(id,actor,cmd,::validateSangati) ?: throw NoSuchElementException("Work not found")
    }
}

internal fun validateSangati(detail: SangatiDetail, cmd: SangatiCommand): String? {
    val before = detail.work.deity?.id
    val target = cmd.target
    require(cmd.reason.isNotBlank() && cmd.reason.length<=2000) { "Provide a reason" }
    require((cmd.action in setOf("ADD","REPLACE","PROPOSE")) == (target!=null))
    require(target==null || detail.deities.any { it.id==target }) { "Select a catalogue deity" }
    require((cmd.action=="REVERSE")== (cmd.reverses!=null))
    require((cmd.action=="REJECT")== (cmd.clue!=null))
    if (cmd.anchor!=null || cmd.action=="VERIFY") {
        require(cmd.action in setOf("VERIFY","ADD","REPLACE","PROPOSE","DEFER","REJECT","DISPUTE","INDETERMINATE","INAPPLICABLE"))
        val evidence = requireNotNull(detail.evidence.find { it.anchor==cmd.anchor }) { "Select evidence from this work" }
        val excerpt = cmd.excerpt.orEmpty()
        val locator = cmd.locator.orEmpty()
        require(!locator.trim().startsWith("http",ignoreCase=true) && locator.isNotBlank() && locator.length<=500 && locator.trim()!=evidence.url) { "Specify a passage or page" }
        require(!excerpt.trim().startsWith("http",ignoreCase=true) && excerpt.isNotBlank() && excerpt.length<=2000 && excerpt.trim()!=evidence.url)
        require(evidence.content?.contains(excerpt) != false) { "The excerpt must match the cited passage" }
    } else require(cmd.excerpt==null && cmd.locator==null)
    return when(cmd.action) {
        "ADD" -> { require(before==null); target }
        "REPLACE" -> { require(before!=null && before!=target); target }
        "CLEAR" -> { require(before!=null); null }
        "VERIFY","DISPUTE" -> { require(before!=null); before }
        "REJECT" -> { require(cmd.clue in detail.work.clues); before }
        "PROPOSE" -> { require(before!=target); before }
        "DEFER" -> before
        "INDETERMINATE","INAPPLICABLE" -> { require(before==null); null }
        "REVERSE" -> {
            val prior = requireNotNull(detail.history.firstOrNull { it.action in setOf("ADD","REPLACE","CLEAR","VERIFY","DISPUTE","REVERSE") })
            require(prior.id==cmd.reverses && prior.after==before)
            require(prior.before==null || detail.deities.any { it.id==prior.before })
            prior.before
        }
        else -> throw IllegalArgumentException("Unknown decision")
    }
}

/** One request-scoped adjacency index. Suggestions never become edges. */
class SangatiGraph(works: List<SangatiWork>, places: List<Pair<String,SangatiNode>>,
    private val semantics: Map<String, List<SangatiNode>> = emptyMap()
) {
    private val nodes = linkedMapOf<String,SangatiNode>()
    private val edges = mutableMapOf<String,MutableList<SangatiEdge>>()

    private fun connect(a: SangatiNode,b: SangatiNode,forward: String,back: String,order: Int?=null) {
        nodes[a.id]=a
        nodes[b.id]=b
        edges.getOrPut(a.id) { mutableListOf() }.add(SangatiEdge(b,forward,order))
        edges.getOrPut(b.id) { mutableListOf() }.add(SangatiEdge(a,back,order))
    }

    init {
        works.forEach { w ->
            val n = SangatiNode(w.id,"work",w.title,w.composer.name,w.form)
            connect(n,w.composer,"Composer","Composed")
            w.tala?.let { connect(n,it,"Tāla","Set to tāla") }
            w.ragas.forEachIndexed { i,r -> connect(n,r,"Rāga","Set in rāga",i+1) }
            w.deity?.let { connect(n,it,"Deity · "+w.status,"Associated work · "+w.status) }
            w.place?.let { connect(n,it,"Associated place","Associated work") }
        }
        // Append semantic links after the catalogue edges to keep established neighbours stable.
        works.forEach { work ->
            for (term in semantics[work.id].orEmpty()) {
                val label = when (term.kind) {
                    "cycle" -> "Reviewed collection"
                    "tag" -> "Catalogue tag"
                    else -> "Indexed · ${term.context}"
                }
                connect(nodes.getValue(work.id),term,label,label)
            }
        }
        places.forEach { (id,d) -> nodes[id]?.let { connect(it,d,"Primary deity of place","Place of deity") } }
    }

    fun search(query: String,kind: String?,page: Int): List<SangatiNode> {
        fun String.key() = foldSearch().replace("pancha","panca")
        val q = query.key()
        val words = query.trim().split(Regex("""[\s-]+""")).map { it.key() }.filter { it.isNotBlank() }
        fun matches(text: String): Boolean {
            val key = text.key()
            return key.contains(q) || (words.size > 1 && words.all { key.contains(it) })
        }
        fun SangatiNode.terms() = "$name $context ${form.orEmpty()} ${slug.orEmpty()}"
        val matchedTerms = nodes.values.filter { it.kind in setOf("cycle","tag","keyword") && matches(it.terms()) }
            .mapTo(mutableSetOf()) { it.id }
        return nodes.values.asSequence().filter { kind.isNullOrBlank() || it.kind==kind }
            .mapNotNull { node ->
                val via = semantics[node.id]?.firstOrNull { it.id in matchedTerms }
                val rank = when {
                    node.id in matchedTerms -> 0
                    node.name.key().startsWith(q) -> 1
                    matches(node.terms()) -> 2
                    via != null -> 3
                    else -> return@mapNotNull null
                }
                rank to if (via != null) node.copy(matchedBy="${via.context} · ${via.name}") else node
            }
            .sortedWith(compareBy({it.first},{it.second.name},{it.second.id}))
            .drop(page*20).take(20).map { it.second }.toList()
    }

    fun neighbourhood(id: String,page: Int): SangatiGraphDto {
        val links = edges.getValue(id)
        // Derive the visible second hop from the same adjacency index. Keep occurrences in order.
        val visible = links.drop(page*9).take(9).map { edge ->
            if (edge.node.kind != "work") edge else {
                val related = edges.getValue(edge.node.id).map { it.node }
                    .filter { it.id != id && (it.kind == "raga" || it.kind == "tala") }
                edge.copy(music = related)
            }
        }
        return SangatiGraphDto(nodes.getValue(id),visible,links.size,semantics=semantics[id].orEmpty())
    }

    fun path(from: String,to: String): SangatiGraphDto {
        val start = nodes.getValue(from)
        if (to !in nodes) throw NoSuchElementException("Unknown destination")
        val queue = ArrayDeque(listOf(from))
        val parents = mutableMapOf<String,Pair<String,SangatiEdge>>()
        var examined = 0
        while(queue.isNotEmpty() && to !in parents && from!=to) {
            val id = queue.removeFirst()
            for (edge in edges.getValue(id)) {
                if (++examined>25000) return SangatiGraphDto(start,emptyList(),0,true)
                val next = edge.node.id
                if (next==from || next in parents) continue
                parents[next]=id to edge
                queue.addLast(next)
                if(next==to) break
            }
        }
        val result = mutableListOf<SangatiEdge>()
        var cursor = to
        while(cursor in parents) {
            val (previous,edge) = parents.getValue(cursor)
            result.add(edge)
            cursor=previous
        }
        return SangatiGraphDto(start,result.reversed(),result.size)
    }
}
