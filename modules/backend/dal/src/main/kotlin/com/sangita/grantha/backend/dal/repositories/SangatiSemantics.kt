package com.sangita.grantha.backend.dal.repositories

import com.sangita.grantha.backend.dal.DatabaseFactory
import com.sangita.grantha.shared.domain.model.SangatiNode
import java.util.UUID

/** Project existing catalogue links separately from metadata emitted by the embedding formatter. */
suspend fun SangatiGraphRepository.semantics(): Map<String, List<SangatiNode>> = DatabaseFactory.dbQuery {
    val links = mutableMapOf<String, MutableMap<String, SangatiNode>>()
    fun attach(workId: String, node: SangatiNode) {
        links.getOrPut(workId) { linkedMapOf() }[node.id] = node
    }

    // Preserve all memberships, including those omitted from the word-limited search header.
    sangatiRows("""
        SELECT kt.krithi_id, t.id, t.display_name_en, t.slug, t.category, m.id membership
        FROM krithi_tags kt JOIN krithis k ON k.id=kt.krithi_id JOIN tags t ON t.id=kt.tag_id
        LEFT JOIN krithi_cycle_memberships m ON m.krithi_id=kt.krithi_id AND m.tag_id=kt.tag_id
        WHERE k.workflow_state='published' AND (
            (kt.source=? AND m.id IS NOT NULL) OR
            (m.id IS NULL AND coalesce(kt.source,'') NOT IN (?, 'canonical_cycle'))
        )
        ORDER BY t.display_name_en,t.id
    """, REVIEWED_CYCLE_SOURCE, REVIEWED_CYCLE_SOURCE) { rs ->
        val reviewed = rs.getString("membership") != null
        val node = SangatiNode(
            rs.getString("id"), if (reviewed) "cycle" else "tag", rs.getString("display_name_en"),
            if (reviewed) "Reviewed collection" else rs.getString("category"), slug = rs.getString("slug")
        )
        attach(rs.getString("krithi_id"), node)
    }

    // Only the overview's first line is structured metadata. Never parse lyrics as catalogue links.
    sangatiRows("""
        SELECT d.krithi_id, split_part(d.indexed_content, chr(10), 1) AS header
        FROM search_documents d JOIN krithis k ON k.id=d.krithi_id
        WHERE d.document_kind='COMPOSITION_OVERVIEW' AND d.is_published AND k.workflow_state='published'
        ORDER BY d.krithi_id,d.source_chunk_index,d.id
    """) { rs ->
        val id = rs.getString("krithi_id")
        val reviewed = links[id]?.values?.any { it.kind == "cycle" } == true
        indexedKeywords(rs.getString("header"), reviewed).forEach { attach(id,it) }
    }
    links.mapValues { it.value.values.toList() }
}

// Mirrors context_formatter._lakshana_headers. Identities and memberships come from live
// tables. Language, script and section describe a document, not the work.
private val keywordFields = setOf(
    "Mandalam", "Element", "Posture", "Grammar", "Structure", "Yati", "Occasion", "Theme",
    "Avarana", "Chakra", "Yogini", "Role", "Tune", "Lingam", "Graha", "Aradhana Order",
    "Laya", "Raga Character", "Raga Trait", "Bhava", "Mudra", "Ritual Function",
    "Dramatic Context", "Tala Witness"
)
private val clause = Regex("""\[([^\[\]]+)]""")
private val nestedField = Regex(""";\s+(?=[A-Za-z ]+: )""")

internal fun indexedKeywords(header: String, reviewedCycle: Boolean): List<SangatiNode> = buildList {
    for (match in clause.findAll(header.substringBefore('\n'))) {
        val group = match.groupValues[1]
        val fields = when {
            group.startsWith("Cycle: ") && reviewedCycle -> group.split(nestedField).drop(1)
            else -> listOf(group)
        }
        for (field in fields) {
            val label = field.substringBefore(": ")
            if (label !in keywordFields) continue
            val raw = field.substringAfter(": ", "")
            val values = when (label) {
                "Structure" -> raw.split(", ")
                "Theme", "Mudra", "Laya", "Bhava", "Raga Trait", "Ritual Function", "Dramatic Context" -> raw.split("; ")
                else -> listOf(raw)
            }
            for (value in values.map { it.trim() }.filter { it.isNotEmpty() }) {
                val key = "sangati:keyword:$label:${value.lowercase()}"
                add(SangatiNode(UUID.nameUUIDFromBytes(key.toByteArray()).toString(), "keyword", value, label))
            }
        }
    }
}.distinctBy { it.id }
