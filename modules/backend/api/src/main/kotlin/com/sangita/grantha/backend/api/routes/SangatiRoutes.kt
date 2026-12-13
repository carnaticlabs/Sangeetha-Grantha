package com.sangita.grantha.backend.api.routes

import com.sangita.grantha.backend.api.services.SangatiService
import com.sangita.grantha.backend.api.support.currentUserId
import com.sangita.grantha.shared.domain.model.SangatiCommand
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.AuthenticationChecked
import io.ktor.server.application.*
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.*
import kotlin.uuid.Uuid

private fun ApplicationCall.sangatiPage() = (request.queryParameters["page"]?.toIntOrNull() ?: 0)
    .also { require(it in 0..100000) }

private fun ApplicationCall.workId() = Uuid.parse(requireNotNull(parameters["id"])).toString()

fun Route.sangatiRoutes(service: SangatiService) {
    route("/v1/admin/sangati") {
        install(createRouteScopedPlugin("SangatiMembership") {
            on(AuthenticationChecked) { call ->
                val actor = call.currentUserId() ?: return@on
                if (!call.response.isCommitted && !service.authorised(actor)) call.respond(HttpStatusCode.Forbidden)
            }
        })
        get("/queue") {
            val p = call.request.queryParameters
            call.respond(service.queue(call.sangatiPage(),p.names().associateWith { p[it].orEmpty() }))
        }
        get("/search") {
            val p = call.request.queryParameters
            call.respond(service.graph().search(p["q"].orEmpty(),p["kind"],call.sangatiPage()))
        }
        get("/neighbourhood/{id}") {
            call.respond(service.graph().neighbourhood(call.workId(),call.sangatiPage()))
        }
        get("/path") {
            val p = call.request.queryParameters
            call.respond(service.graph().path(requireNotNull(p["from"]),requireNotNull(p["to"])))
        }
        get("/works/{id}") { call.respond(service.detail(call.workId())) }
        post("/works/{id}/decisions") {
            val actor = call.currentUserId() ?: return@post call.respond(HttpStatusCode.Unauthorized)
            val id = service.decide(call.workId(),actor,call.receive<SangatiCommand>())
            call.respond(mapOf("id" to id))
        }
    }
}
