package com.sangita.grantha.backend.api.plugins

import com.sangita.grantha.backend.api.routes.sangatiRoutes
import com.sangita.grantha.backend.api.routes.catalogueRoutes
import com.sangita.grantha.backend.api.routes.previewSearchRoutes
import com.sangita.grantha.backend.api.routes.rasikaCatalogueRoutes
import com.sangita.grantha.backend.api.routes.adminDashboardRoutes
import com.sangita.grantha.backend.api.routes.adminKrithiRoutes
import com.sangita.grantha.backend.api.routes.adminNotationRoutes
import com.sangita.grantha.backend.api.routes.authRefreshRoutes
import com.sangita.grantha.backend.api.routes.authRoutes
import com.sangita.grantha.backend.api.routes.auditRoutes
import com.sangita.grantha.backend.api.routes.curatorRoutes
import com.sangita.grantha.backend.api.routes.bulkImportRoutes
import com.sangita.grantha.backend.api.routes.healthRoutes
import com.sangita.grantha.backend.api.routes.importRoutes
import com.sangita.grantha.backend.api.routes.metricsRoutes
import com.sangita.grantha.backend.api.routes.publicKrithiRoutes
import com.sangita.grantha.backend.api.routes.requireRole
import com.sangita.grantha.backend.api.routes.referenceDataRoutes
import com.sangita.grantha.backend.api.routes.remediationRoutes
import com.sangita.grantha.backend.api.routes.rasikaSearchRoutes
import com.sangita.grantha.backend.api.routes.semanticSearchRoutes
import com.sangita.grantha.backend.api.routes.sourcingRoutes
import com.sangita.grantha.backend.api.routes.userManagementRoutes
import com.sangita.grantha.backend.api.config.ApiEnvironment
import com.sangita.grantha.backend.api.config.JwtConfig
import com.sangita.grantha.backend.api.services.CatalogueService
import com.sangita.grantha.backend.api.services.HybridSearchService
import com.sangita.grantha.backend.api.services.RasikaSearchService
import com.sangita.grantha.backend.api.services.AdminDashboardService
import com.sangita.grantha.backend.api.services.AuditLogService
import com.sangita.grantha.backend.api.services.CuratorService
import com.sangita.grantha.backend.api.services.RagaResolutionService
import com.sangita.grantha.backend.api.services.BulkImportOrchestrationService
import com.sangita.grantha.backend.api.services.IImportService
import com.sangita.grantha.backend.api.services.IKrithiService
import com.sangita.grantha.backend.api.services.IReferenceDataService
import com.sangita.grantha.backend.api.services.ITransliterator
import com.sangita.grantha.backend.api.services.KrithiNotationService
import com.sangita.grantha.backend.api.services.AuditRunnerService
import com.sangita.grantha.backend.api.services.ExtractionResultProcessor
import com.sangita.grantha.backend.api.services.LyricVariantPersistenceService
import com.sangita.grantha.backend.api.services.RemediationService
import com.sangita.grantha.backend.api.services.SourcingService
import com.sangita.grantha.backend.api.services.VariantMatchingService
import com.sangita.grantha.backend.api.services.UserManagementService
import io.micrometer.prometheusmetrics.PrometheusMeterRegistry

import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.auth.authenticate
import io.ktor.server.routing.routing
import com.sangita.grantha.backend.api.support.Roles
import org.koin.ktor.ext.inject

fun Application.configureRouting() {
    val sangati by inject<com.sangita.grantha.backend.api.services.SangatiService>()
    val krithiService by inject<IKrithiService>()
    val catalogueService by inject<CatalogueService>()
    val notationService by inject<KrithiNotationService>()
    val referenceDataService by inject<IReferenceDataService>()
    val importService by inject<IImportService>()
    val auditLogService by inject<AuditLogService>()
    val dashboardService by inject<AdminDashboardService>()
    val transliterationService by inject<ITransliterator>()
    val lyricPersistence by inject<LyricVariantPersistenceService>()
    val dal by inject<com.sangita.grantha.backend.dal.SangitaDal>()
    val userManagementService by inject<UserManagementService>()
    val bulkImportService by inject<BulkImportOrchestrationService>()
    val sourcingService by inject<SourcingService>()
    val variantMatchingService by inject<VariantMatchingService>()
    val auditRunnerService by inject<AuditRunnerService>()
    val remediationService by inject<RemediationService>()
    val extractionProcessor by inject<ExtractionResultProcessor>()
    val curatorService by inject<CuratorService>()
    val ragaResolutionService by inject<RagaResolutionService>()
    val hybridSearchService by inject<HybridSearchService>()
    val rasikaSearchService by inject<RasikaSearchService>()
    val previewSearchService by inject<com.sangita.grantha.backend.api.services.PreviewSearchService>()
    val metricsRegistry by inject<PrometheusMeterRegistry>()
    val env by inject<ApiEnvironment>()
    val jwtConfig by inject<JwtConfig>()

    install(io.ktor.server.plugins.defaultheaders.DefaultHeaders)
    routing {
        healthRoutes()
        authRoutes(env, jwtConfig, userManagementService)
        catalogueRoutes(catalogueService)
        rasikaCatalogueRoutes(catalogueService)
        publicKrithiRoutes(krithiService, referenceDataService, notationService)
        semanticSearchRoutes(hybridSearchService)
        rasikaSearchRoutes(rasikaSearchService)

        authenticate("admin-auth") {
            // Refresh only needs a valid identity — it re-reads roles from storage and reissues,
            // so it must stay reachable by a caller whose roles have since been revoked.
            authRefreshRoutes(jwtConfig, userManagementService)

            // TRACK-112 (F3): authentication proves who; this proves what they may do. Until this
            // existed, any validly-signed token reached every route below. `grp_sangita_admin` is
            // the only role the reference seed defines (R__seed_01) and the one `bootstrap-admin`
            // assigns; finer tiers (viewer/curator) need a role taxonomy decision — TRACK-119.
            requireRole(Roles.ADMIN) {
                sangatiRoutes(sangati)
                adminKrithiRoutes(krithiService, transliterationService)
                adminNotationRoutes(notationService)
                importRoutes(importService, lyricPersistence, dal)
                bulkImportRoutes(bulkImportService, importService)
                auditRoutes(auditLogService)
                referenceDataRoutes(referenceDataService)
                userManagementRoutes(userManagementService)
                sourcingRoutes(sourcingService, variantMatchingService)
                remediationRoutes(auditRunnerService, remediationService, extractionProcessor)
                curatorRoutes(curatorService, ragaResolutionService)
                metricsRoutes(metricsRegistry)
                // TRACK-158: the V2 reads again, over the unpublished-visible repository, outside
                // /v2/catalogue so mobile usage logging and anonymous access never see them.
                rasikaCatalogueRoutes(catalogueService.previewing(), PREVIEW_CATALOGUE_ROOT)
                // The unchanged published-only reads, so a curator can check exactly what mobile gets without the usage log seeing it.
                rasikaCatalogueRoutes(catalogueService, PREVIEW_MOBILE_ROOT)
                previewSearchRoutes(previewSearchService)
            }
        }
        
        // Dashboard stats accessible with optional auth (for admin console)
        authenticate("admin-auth", optional = true) {
            adminDashboardRoutes(dashboardService)
        }
    }
}

/** Curator Mobile Preview mount of the V2 catalogue reads (TRACK-158). Admin only; never under `/v2/catalogue`. */
const val PREVIEW_CATALOGUE_ROOT = "/v1/admin/preview/catalogue"

/** Admin-gated mirror of the published-only V2 reads: byte-identical to `/v2/catalogue`, outside its usage logging. */
const val PREVIEW_MOBILE_ROOT = "/v1/admin/preview/mobile"
