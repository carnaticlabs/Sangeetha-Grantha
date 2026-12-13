package com.sangita.grantha.backend.dal.repositories

import com.sangita.grantha.backend.dal.DatabaseFactory
import com.sangita.grantha.shared.domain.model.*
import java.sql.ResultSet
import org.jetbrains.exposed.v1.core.TextColumnType
import org.jetbrains.exposed.v1.core.statements.StatementType
import org.jetbrains.exposed.v1.jdbc.JdbcTransaction

internal fun <T> JdbcTransaction.sangatiRows(sql: String, vararg args: String?, read: (ResultSet) -> T): List<T> =
    exec(sql, args.map { TextColumnType() to it }, StatementType.SELECT) { rs ->
        buildList { while (rs.next()) add(read(rs)) }
    }.orEmpty()

class SangatiGraphRepository {
    suspend fun works(id: String? = null): List<SangatiWork> = DatabaseFactory.dbQuery {
        val rows = sangatiRows("""
            SELECT k.id,k.title,k.musical_form,c.id cid,c.name composer,
              r.id rid,r.name raga,ta.id taid,ta.name tala,t.id tid,t.name place,t.city,d.id did,d.name deity,
              sr.status,sr.outcome,cl.words,
              CASE WHEN NOT EXISTS (
                SELECT FROM sangati_decisions x WHERE x.work_id=k.id AND x.action='REJECT'
                AND x.clue='Place · '||td.name AND x.decided_at>=t.updated_at
              ) THEN td.name END place_deity
            FROM krithis k JOIN composers c ON c.id=k.composer_id
            JOIN sangati_review sr ON sr.work_id=k.id
            LEFT JOIN krithi_ragas kr ON kr.krithi_id=k.id LEFT JOIN ragas r ON r.id=kr.raga_id
            LEFT JOIN talas ta ON ta.id=k.tala_id
            LEFT JOIN temples t ON t.id=k.temple_id LEFT JOIN deities td ON td.id=t.primary_deity_id
            LEFT JOIN deities d ON d.id=k.deity_id
            LEFT JOIN (
              SELECT v.krithi_id, string_agg(DISTINCT m[1],',' ORDER BY m[1]) words
              FROM krithi_lyric_variants v JOIN krithi_lyric_sections l ON l.lyric_variant_id=v.id
              JOIN krithi_sections s ON s.id=l.section_id AND s.krithi_id=v.krithi_id
              CROSS JOIN LATERAL regexp_matches(l.text,'\m(rAma|kRshNa|Siva|kAmAkshi|kAmAkshI|gaNapatau|gaNapatiM)\M','g') m
              WHERE v.script='latin' AND s.section_type='PALLAVI' AND (?::uuid IS NULL OR v.krithi_id=?::uuid)
              AND NOT EXISTS (
                SELECT FROM sangati_decisions x WHERE x.work_id=v.krithi_id AND x.action='REJECT'
                AND x.clue=m[1] AND x.decided_at>=l.updated_at
              )
              GROUP BY v.krithi_id
            ) cl ON cl.krithi_id=k.id
            WHERE k.workflow_state='published' AND (?::uuid IS NULL OR k.id=?::uuid)
            ORDER BY k.title,k.id,kr.order_index
        """, id,id,id,id) { rs ->
            fun node(key: String, type: String, context: String = "") =
                rs.getString(key)?.let { SangatiNode(it,type,rs.getString(type),context) }
            val clues = rs.getString("words")?.split(',').orEmpty() +
                listOfNotNull(rs.getString("place_deity")?.let { "Place · $it" })
            SangatiWork(rs.getString("id"),rs.getString("title"),node("cid","composer")!!,
                listOfNotNull(node("rid","raga")),node("tid","place",rs.getString("city").orEmpty()),
                node("did","deity"),rs.getString("status"),rs.getString("outcome"),clues,rs.getString("musical_form"),node("taid","tala"))
        }
        rows.groupBy { it.id }.values.map { group -> group.first().copy(ragas=group.flatMap { it.ragas }) }
    }

    suspend fun placeDeities() = DatabaseFactory.dbQuery {
        sangatiRows("""SELECT t.id,d.id,d.name FROM temples t JOIN deities d ON d.id=t.primary_deity_id
            WHERE EXISTS (SELECT FROM krithis k WHERE k.temple_id=t.id AND k.workflow_state='published')""") {
            it.getString(1) to SangatiNode(it.getString(2),"deity",it.getString(3))
        }
    }
}
