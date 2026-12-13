package com.sangita.grantha.backend.dal

import com.sangita.grantha.backend.dal.repositories.AuditLogRepository
import com.sangita.grantha.backend.dal.repositories.BulkImportEventRepository
import com.sangita.grantha.backend.dal.repositories.BulkImportRepository
import com.sangita.grantha.backend.dal.repositories.BulkImportTaskRepository
import com.sangita.grantha.backend.dal.repositories.CatalogueRepository
import com.sangita.grantha.backend.dal.repositories.ComposerAliasRepository
import com.sangita.grantha.backend.dal.repositories.ComposerRepository
import com.sangita.grantha.backend.dal.repositories.DeityRepository
import com.sangita.grantha.backend.dal.repositories.EntityResolutionCacheRepository
import com.sangita.grantha.backend.dal.repositories.ExtractionQueueRepository
import com.sangita.grantha.backend.dal.repositories.ImportRepository
import com.sangita.grantha.backend.dal.repositories.KrithiNotationRepository
import com.sangita.grantha.backend.dal.repositories.KrithiLyricRepository
import com.sangita.grantha.backend.dal.repositories.KrithiRepository
import com.sangita.grantha.backend.dal.repositories.KrithiSearchRepository
import com.sangita.grantha.backend.dal.repositories.MacroSearchRepository
import com.sangita.grantha.backend.dal.repositories.PreviewIndexRepository
//import com.sangita.grantha.backend.dal.repositories.NotationRepository
import com.sangita.grantha.backend.dal.repositories.QualityDashboardRepository
import com.sangita.grantha.backend.dal.repositories.RevisionRepository
import com.sangita.grantha.backend.dal.repositories.RagaRepository
//import com.sangita.grantha.backend.dal.repositories.RoleRepository
import com.sangita.grantha.backend.dal.repositories.SampradayaRepository
import com.sangita.grantha.backend.dal.repositories.SourceEvidenceRepository
import com.sangita.grantha.backend.dal.repositories.SourceRegistryRepository
import com.sangita.grantha.backend.dal.repositories.StructuralVotingRepository
import com.sangita.grantha.backend.dal.repositories.TagRepository
import com.sangita.grantha.backend.dal.repositories.VariantMatchRepository
import com.sangita.grantha.backend.dal.repositories.TalaRepository
import com.sangita.grantha.backend.dal.repositories.TempleRepository
import com.sangita.grantha.backend.dal.repositories.TempleSourceCacheRepository
import com.sangita.grantha.backend.dal.repositories.UserRepository
//import com.sangita.grantha.backend.dal.repositories.UserRoleRepository

interface SangitaDal {
    val sangatiGraph: com.sangita.grantha.backend.dal.repositories.SangatiGraphRepository
    val sangatiDecisions: com.sangita.grantha.backend.dal.repositories.SangatiDecisionRepository
    val users: UserRepository
//    val roles: RoleRepository
//    val userRoles: UserRoleRepository
    val krithis: KrithiRepository
    val krithiSearch: KrithiSearchRepository
    val macroSearch: MacroSearchRepository
    val previewIndex: PreviewIndexRepository
    val catalogue: CatalogueRepository
    val krithiLyrics: KrithiLyricRepository
    val composerAliases: ComposerAliasRepository
    val composers: ComposerRepository
    val ragas: RagaRepository
    val talas: TalaRepository
    val deities: DeityRepository
    val temples: TempleRepository
    val imports: ImportRepository
    val auditLogs: AuditLogRepository
    val bulkImport: BulkImportRepository
    val bulkImportTasks: BulkImportTaskRepository
    val bulkImportEvents: BulkImportEventRepository
//    val notations: NotationRepository
    val entityResolutionCache: EntityResolutionCacheRepository
    val templeSourceCache: TempleSourceCacheRepository
    val sampradayas: SampradayaRepository
    val tags: TagRepository
    val krithiNotation: KrithiNotationRepository
    // TRACK-045: Sourcing repositories
    val sourceRegistry: SourceRegistryRepository
    val extractionQueue: ExtractionQueueRepository
    val sourceEvidence: SourceEvidenceRepository
    val structuralVoting: StructuralVotingRepository
    val qualityDashboard: QualityDashboardRepository
    // TRACK-056: Variant matching
    val variantMatch: VariantMatchRepository
    // TRACK-117 / ADR-014: versioned canon + provenance
    val revisions: RevisionRepository
}

class SangitaDalImpl : SangitaDal {
    override val users = UserRepository()
//    override val roles = RoleRepository()
//    override val userRoles = UserRoleRepository()
    override val krithis = KrithiRepository()
    override val krithiSearch = KrithiSearchRepository()
    override val macroSearch = MacroSearchRepository()
    override val previewIndex = PreviewIndexRepository()
    override val catalogue = CatalogueRepository()
    override val krithiLyrics = KrithiLyricRepository()
    override val composerAliases = ComposerAliasRepository()
    override val composers = ComposerRepository(composerAliases)
    override val ragas = RagaRepository()
    override val talas = TalaRepository()
    override val deities = DeityRepository()
    override val temples = TempleRepository()
    override val imports = ImportRepository()
    override val auditLogs = AuditLogRepository()
    override val sangatiGraph = com.sangita.grantha.backend.dal.repositories.SangatiGraphRepository()
    override val bulkImport = BulkImportRepository()
    override val bulkImportTasks = BulkImportTaskRepository()
    override val bulkImportEvents = BulkImportEventRepository()
//    override val notations = NotationRepository()
    override val entityResolutionCache = EntityResolutionCacheRepository()
    override val templeSourceCache = TempleSourceCacheRepository()
    override val sampradayas = SampradayaRepository()
    override val tags = TagRepository()
    override val krithiNotation = KrithiNotationRepository()
    // TRACK-045: Sourcing repositories
    override val sourceRegistry = SourceRegistryRepository()
    override val extractionQueue = ExtractionQueueRepository()
    override val sourceEvidence = SourceEvidenceRepository()
    override val structuralVoting = StructuralVotingRepository()
    override val qualityDashboard = QualityDashboardRepository()
    // TRACK-056: Variant matching
    override val variantMatch = VariantMatchRepository()
    // TRACK-117 / ADR-014: versioned canon + provenance
    override val revisions = RevisionRepository(sourceEvidence)
    override val sangatiDecisions = com.sangita.grantha.backend.dal.repositories.SangatiDecisionRepository(sangatiGraph, auditLogs, revisions)
}
