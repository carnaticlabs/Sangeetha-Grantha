package com.sangita.grantha.backend.dal.repositories

import com.sangita.grantha.backend.dal.DatabaseFactory
import com.sangita.grantha.shared.domain.model.*
import java.security.MessageDigest
import java.util.UUID
import kotlin.uuid.Uuid
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.core.TextColumnType
import org.jetbrains.exposed.v1.jdbc.JdbcTransaction

class SangatiConflict : RuntimeException("Record changed or request ID reused. Reload and review again.")

private fun digest(text: String) = MessageDigest.getInstance("SHA-256").digest(text.toByteArray()).toHexString()

class SangatiDecisionRepository(private val graph: SangatiGraphRepository, private val audit: AuditLogRepository, private val revisions: RevisionRepository) {
    suspend fun detail(id: String): SangatiDetail? = DatabaseFactory.dbQuery {
        val revision = sangatiRows("""SELECT concat_ws('/',k.updated_at,k.deity_revision,r.seq)
            FROM krithis k JOIN sangati_review r ON r.work_id=k.id
            WHERE k.id=?::uuid AND k.workflow_state='published' FOR SHARE OF k""",id) { it.getString(1) }
            .singleOrNull() ?: return@dbQuery null
        val evidence = sangatiRows("SELECT * FROM sangati_anchors WHERE work_id=?::uuid ORDER BY position, label, anchor",id) {
            SangatiAnchor(it.getString("anchor"),it.getString("label"),it.getString("content"),
                it.getString("url"),it.getString("fingerprint"))
        }
        val history = sangatiRows("""SELECT d.*,coalesce(u.display_name,u.full_name,u.email,d.actor::text) curator,
            e.anchor,e.locator,e.excerpt FROM sangati_decisions d JOIN users u ON u.id=d.actor
            LEFT JOIN sangati_evidence e ON e.decision_id=d.id WHERE work_id=?::uuid ORDER BY seq DESC""",id) {
            SangatiEvent(it.getString("id"),it.getString("action"),it.getString("curator"),it.getString("decided_at"),
                it.getString("reason"),it.getString("before_id"),it.getString("after_id"),it.getString("candidate"),
                it.getString("clue"),it.getString("anchor"),it.getString("locator"),it.getString("excerpt"),it.getString("reverses"))
        }
        val deities = sangatiRows("SELECT id,name FROM deities ORDER BY name,id") {
            SangatiNode(it.getString(1),"deity",it.getString(2))
        }
        val work = graph.works(id).single()
        SangatiDetail(work,digest(revision + Json.encodeToString(evidence) + Json.encodeToString(work)),evidence,history,deities)
    }

    suspend fun decide(id: String, actor: Uuid, cmd: SangatiCommand,
                       validate: (SangatiDetail, SangatiCommand) -> String?): String? = DatabaseFactory.dbQuery {
        val who = actor.toString()
        val hash = digest(id + Json.encodeToString(cmd))
        // Serialize retries even if the caller reused a key for a different work.
        sangatiRows("SELECT pg_advisory_xact_lock(hashtextextended(?,0))",who+cmd.requestId) { Unit }
        val replay = sangatiRows("SELECT id,payload_hash FROM sangati_decisions WHERE actor=?::uuid AND request_id=?::uuid",who,cmd.requestId) {
            if (it.getString(2)!=hash) throw SangatiConflict()
            it.getString(1)
        }.singleOrNull()
        if (replay!=null) return@dbQuery replay
        if (sangatiRows("SELECT id FROM krithis WHERE id=?::uuid AND workflow_state='published' FOR UPDATE",id) { Unit }.isEmpty())
            return@dbQuery null
        sangatiRows("""SELECT l.id FROM krithi_lyric_sections l JOIN krithi_lyric_variants v ON v.id=l.lyric_variant_id
            JOIN krithi_sections s ON s.id=l.section_id WHERE v.krithi_id=?::uuid ORDER BY l.id FOR SHARE OF l,v,s""",id) { Unit }
        sangatiRows("SELECT id FROM krithi_source_evidence WHERE krithi_id=?::uuid ORDER BY id FOR SHARE",id) { Unit }
        val current = detail(id)!!
        if (current.version!=cmd.version) throw SangatiConflict()
        val before = current.work.deity?.id
        val after = validate(current,cmd)
        fun write(sql: String, vararg args: String?) {
            exec(sql,args.map { TextColumnType() to it })
        }
        if (after!=before) write("""UPDATE krithis SET deity_id=?::uuid,updated_at=now(),updated_by_user_id=?::uuid WHERE id=?::uuid""",after,who,id)
        val decision = UUID.randomUUID().toString()
        if (after!=before) revisions.snapshotCurrentState(UUID.fromString(id),"CURATOR_EDIT",
            "Sangati decision $decision",createdByUserId=UUID.fromString(who))
        write("""INSERT INTO sangati_decisions(id,work_id,seq,actor,request_id,payload_hash,action,reason,
            before_id,after_id,candidate,revision,clue,reverses)
            SELECT ?::uuid,k.id,r.seq+1,?::uuid,?::uuid,?,?,?,?::uuid,?::uuid,?::uuid,k.deity_revision,?,?::uuid
            FROM krithis k JOIN sangati_review r ON r.work_id=k.id WHERE k.id=?::uuid""",
            decision,who,cmd.requestId,hash,cmd.action,cmd.reason,before,after,cmd.target,cmd.clue,cmd.reverses,id)
        if (cmd.anchor!=null) {
            val anchor = current.evidence.single { it.anchor==cmd.anchor }
            write("INSERT INTO sangati_evidence(decision_id,anchor,fingerprint,locator,excerpt) VALUES (?::uuid,?,?,?,?)",
                decision,anchor.anchor,anchor.fingerprint,cmd.locator,cmd.excerpt)
        }
        audit.append(action="UPDATE",entityTable="krithis",entityId=Uuid.parse(id),actorUserId=actor,
            diff=Json.encodeToString(mapOf("before" to before,"after" to after)),
            metadata=Json.encodeToString(mapOf("sangatiDecision" to decision,"action" to cmd.action)))
        decision
    }
}
