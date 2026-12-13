package com.sangita.grantha.backend.dal.repositories

import kotlin.test.*

class SangatiSemanticsTest {
    @Test fun structuredKeywordsOnly() {
        val header = "[Composition: A] [Theme: Sun; Moon] [Element: Sun] [Theme: Sun] " +
            "[Cycle: A; Avarana: 3; Chakra: X]\n[Theme: lyric]"
        val terms = indexedKeywords(header, true)
        assertEquals(listOf("Sun","Moon","Sun","3","X"), terms.map { it.name })
        assertEquals(5, terms.map { it.id }.distinct().size)
        assertEquals(terms.take(3), indexedKeywords(header, false))
    }
}
