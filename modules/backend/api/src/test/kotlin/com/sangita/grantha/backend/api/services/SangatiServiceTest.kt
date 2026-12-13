package com.sangita.grantha.backend.api.services

import com.sangita.grantha.shared.domain.model.*
import kotlin.test.*
import org.junit.jupiter.api.Test

class SangatiServiceTest {
    private val deity = SangatiNode("d","deity","Deity")
    private val composer = SangatiNode("c","composer","Composer")
    private val raga = SangatiNode("r","raga","Rāga")
    private val work = SangatiWork("w","Title",composer,listOf(raga,raga),null,null,"MISSING",null,listOf("Siva"),"KRITHI")
    private val detail = SangatiDetail(work,"v",listOf(SangatiAnchor("l","Pallavi","Siva kumArAya",null,"rev")),emptyList(),listOf(deity))
    private val add = SangatiCommand("id","v","ADD","Reason","d")

    @Test fun `verification needs an owned exact citation and a matching target`() {
        val cited = add.copy(anchor="l",locator="line 1",excerpt="Siva kumArAya")
        assertEquals("d",validateSangati(detail,cited))
        assertNull(validateSangati(detail,cited.copy(action="PROPOSE")))
        assertFailsWith<IllegalArgumentException> { validateSangati(detail,cited.copy(action="PROPOSE",anchor="foreign")) }
        listOf(cited.copy(anchor="foreign"),cited.copy(excerpt="siva"),cited.copy(target="other"),
            cited.copy(locator=" "),add.copy(reason=""),add.copy(action="REPLACE")).forEach {
            assertFailsWith<IllegalArgumentException> { validateSangati(detail,it) }
        }
        val linked = detail.copy(work=work.copy(deity=deity))
        assertFailsWith<IllegalArgumentException> { validateSangati(linked,add.copy(action="VERIFY",target=null)) }
        assertNull(validateSangati(linked,add.copy(action="CLEAR",target=null)))
        assertEquals("d",validateSangati(linked,add.copy(action="DISPUTE",target=null)))
        assertNull(validateSangati(detail,add.copy(action="REJECT",target=null,clue="Siva")))
        assertNull(validateSangati(detail,add.copy(action="PROPOSE")))
    }

    @Test fun `composer neighbourhood includes ordered music without inventing composer to tala links`() {
        val tala = SangatiNode("t","tala","Ādi")
        val graph = SangatiGraph(listOf(work.copy(tala=tala,form="SWARAJATHI")),emptyList())
        val branch = graph.neighbourhood("c",0).edges.single()
        assertEquals(listOf(tala,raga,raga),branch.music)
        assertEquals("SWARAJATHI",branch.node.form)
        assertEquals("w",graph.search("Swarajathi",null,0).single().id)
        assertEquals(tala,graph.search("Adi","tala",0).single())
        assertEquals(listOf("w","t"),graph.path("c","t").edges.map { it.node.id })
        assertEquals(listOf(raga,raga),graph.neighbourhood("t",0).edges.single().music)
    }

    @Test fun `ordered occurrences survive graph projection and clues do not create paths`() {
        val second = work.copy(id="second",composer=composer.copy(id="other"))
        val graph = SangatiGraph(listOf(work,second),emptyList())
        assertEquals(listOf(1,2),graph.neighbourhood("w",0).edges.mapNotNull { it.position })
        assertEquals(listOf("r","second","other"),graph.path("w","other").edges.map { it.node.id })
        assertTrue(graph.search("Siva",null,0).isEmpty())
    }

    @Test fun semanticSearchAndReverseLinks() {
        val cycle = SangatiNode("group","cycle","Pancha Bhuta Sthala Krithis","Reviewed collection")
        val keyword = SangatiNode("water","keyword","Appu","Element")
        val works = (1..5).map { work.copy(id=it.toString()) }
        val graph = SangatiGraph(works,emptyList(),works.associate { it.id to
            if (it.id=="1") listOf(cycle,keyword) else listOf(cycle) })
        for (query in listOf("PanchaBhuta krithis","Pañcabhūta","pancha bhuta")) {
            assertEquals(cycle,graph.search(query,null,0).first())
            assertEquals(5,graph.search(query,"work",0).size)
        }
        assertEquals("Element · Appu",graph.search("Appu","work",0).single().matchedBy)
        assertEquals(5,graph.neighbourhood("group",0).total)
        assertEquals(listOf(cycle,keyword),graph.neighbourhood("1",0).semantics)
        assertEquals(listOf("1","water"),graph.path("group","water").edges.map { it.node.id })
    }
}
