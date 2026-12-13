package com.sangita.grantha.shared.domain.model

import kotlinx.serialization.Serializable

@Serializable
data class SangatiNode(val id: String, val kind: String, val name: String, val context: String = "", val form: String? = null,
    val slug: String? = null, val matchedBy: String? = null)

@Serializable
data class SangatiEdge(val node: SangatiNode, val relation: String, val position: Int? = null,
    val music: List<SangatiNode> = emptyList())

@Serializable
data class SangatiGraphDto(val focus: SangatiNode, val edges: List<SangatiEdge>, val total: Int, val limited: Boolean = false,
    val semantics: List<SangatiNode> = emptyList())

@Serializable
data class SangatiWork(
    val id: String, val title: String, val composer: SangatiNode, val ragas: List<SangatiNode>,
    val place: SangatiNode? = null, val deity: SangatiNode? = null, val status: String, val outcome: String? = null,
    val clues: List<String>, val form: String, val tala: SangatiNode? = null
)

@Serializable
data class SangatiPage(val items: List<SangatiWork>, val total: Int, val counts: Map<String, Int>)

@Serializable
data class SangatiAnchor(val anchor: String, val label: String, val content: String? = null, val url: String? = null, val fingerprint: String)

@Serializable
data class SangatiEvent(
    val id: String, val action: String, val actor: String, val date: String, val reason: String,
    val before: String? = null, val after: String? = null, val candidate: String? = null, val clue: String? = null,
    val anchor: String? = null, val locator: String? = null, val excerpt: String? = null, val reverses: String? = null
)

@Serializable
data class SangatiDetail(
    val work: SangatiWork, val version: String, val evidence: List<SangatiAnchor>,
    val history: List<SangatiEvent>, val deities: List<SangatiNode>
)

@Serializable
data class SangatiCommand(
    val requestId: String, val version: String, val action: String, val reason: String,
    val target: String? = null, val anchor: String? = null, val locator: String? = null,
    val excerpt: String? = null, val clue: String? = null, val reverses: String? = null
)
