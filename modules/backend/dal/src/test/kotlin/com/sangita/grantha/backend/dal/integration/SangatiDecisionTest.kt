package com.sangita.grantha.backend.dal.integration

import com.sangita.grantha.backend.dal.DatabaseFactory
import com.sangita.grantha.backend.dal.SangitaDalImpl
import com.sangita.grantha.backend.dal.enums.*
import com.sangita.grantha.backend.dal.repositories.*
import com.sangita.grantha.backend.dal.support.toJavaUuid
import com.sangita.grantha.backend.testsupport.IntegrationTestBase
import com.sangita.grantha.shared.domain.model.SangatiCommand
import com.sangita.grantha.backend.testsupport.CatalogueTestFixtures
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlin.test.*
import kotlin.uuid.Uuid
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Test

class SangatiDecisionTest : IntegrationTestBase() {
    private val dal = SangitaDalImpl()

    @Test fun `review writes replay once and rollback together`() = runTest {
        val actor = dal.users.create(fullName="Reviewer").id
        val deity = dal.deities.listAll().first().id.toString()
        val composer = dal.composers.create(name="Sangati Probe")
        val raga = dal.ragas.create(name="Sangati Test Raga")
        val work = dal.krithis.create(KrithiCreateParams(
            title="Review Probe",titleNormalized="review probe",composerId=composer.id.toJavaUuid(),
            primaryLanguage=LanguageCode.TE,musicalForm=MusicalForm.KRITHI,isRagamalika=false,
            primaryRagaId=raga.id.toJavaUuid(),ragaIds=listOf(raga.id.toJavaUuid()),workflowState=WorkflowState.PUBLISHED))
        val id = work.id.toString()
        val repo = dal.sangatiDecisions
        val original = repo.detail(id)!!
        assertEquals("MISSING",original.work.status)
        assertEquals(raga.id.toString(),original.work.ragas.single().id)
        val command = SangatiCommand(Uuid.random().toString(),original.version,"ADD","Reviewer probe",deity)
        suspend fun add() = repo.decide(id,actor,command) { _,c -> c.target }
        assertFailsWith<IllegalStateException> { DatabaseFactory.dbQuery { add(); error("abort") } }
        assertTrue(repo.detail(id)!!.history.isEmpty())
        val concurrent = List(2) { async(Dispatchers.IO) { add() } }.awaitAll()
        val first = concurrent.first()
        assertEquals(first, concurrent.last())
        assertNotNull(first)
        assertEquals(first,add())
        assertFailsWith<SangatiConflict> { repo.decide(id,actor,command.copy(requestId=Uuid.random().toString())) { _,_-> deity } }
        val updated = repo.detail(id)!!
        assertEquals("RECORDED",updated.work.status)
        assertEquals(first,updated.history.single().id)
        assertEquals(1,dal.auditLogs.listByEntity("krithis",work.id).size)
        repo.decide(id,actor,SangatiCommand(Uuid.random().toString(),updated.version,"CLEAR","Clear probe")) { _,_-> null }
        assertNull(repo.detail(id)!!.work.deity)
        assertFailsWith<SangatiConflict> {
            dal.krithis.update(KrithiUpdateParams(work.id, deityId=java.util.UUID.fromString(deity)))
        }

        val line = "rAma ramA Siva"
        dal.krithis.saveSections(work.id, listOf(Triple("PALLAVI",1,null)))
        val section = dal.krithis.getSections(work.id).single().id.toJavaUuid()
        val variant = CatalogueTestFixtures.createVariant(dal,work.id,line)
        dal.krithiLyrics.saveLyricVariantSections(variant.id,listOf(section to line))
        val preReview = repo.detail(id)!!
        val reject = SangatiCommand(Uuid.random().toString(),preReview.version,"REJECT","Context only",clue="Siva")
        repo.decide(id,actor,reject) { _,_ -> null }
        assertEquals(listOf("rAma"),repo.detail(id)!!.work.clues)
        dal.krithiLyrics.saveLyricVariantSections(variant.id,listOf(section to "$line changed"))
        val detail = repo.detail(id)!!
        assertEquals(setOf("rAma","Siva"),detail.work.clues.toSet())
        val proposal = command.copy(requestId=Uuid.random().toString(),version=detail.version,
            action="PROPOSE",anchor=detail.evidence.single().anchor,locator="Pallavi",excerpt=line)
        repo.decide(id,actor,proposal) { _,_ -> null }
        val proposed = repo.detail(id)!!
        assertEquals("MISSING",proposed.work.status)
        assertNull(proposed.work.deity)
        assertEquals(line,proposed.history.first().excerpt)
        assertEquals(deity,proposed.history.first().candidate)
        val verify = command.copy(requestId=Uuid.random().toString(),version=proposed.version,
            anchor=detail.evidence.single().anchor,locator="Pallavi line 1",excerpt=line)
        repo.decide(id,actor,verify) { _,c -> c.target }
        assertEquals("VERIFIED",repo.detail(id)!!.work.status)
        dal.krithiLyrics.saveLyricVariantSections(variant.id,listOf(section to "changed"))
        assertEquals("STALE",repo.detail(id)!!.work.status)
        dal.krithiLyrics.deleteAllVariants(work.id)
        val stale = repo.detail(id)!!
        assertEquals("STALE",stale.work.status)
        assertEquals(line,stale.history.first().excerpt)
    }
}
