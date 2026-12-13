package com.sangita.grantha.backend.api.routes

import com.sangita.grantha.backend.api.config.*
import com.sangita.grantha.backend.api.plugins.*
import com.sangita.grantha.backend.api.services.SangatiService
import com.sangita.grantha.backend.api.support.Roles
import com.sangita.grantha.backend.dal.SangitaDalImpl
import com.sangita.grantha.backend.testsupport.IntegrationTestBase
import com.sangita.grantha.backend.testsupport.CatalogueTestFixtures
import com.sangita.grantha.backend.dal.support.toJavaUuid
import com.sangita.grantha.shared.domain.model.*
import io.ktor.client.statement.bodyAsText
import kotlinx.serialization.json.Json
import kotlin.uuid.Uuid
import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.auth.authenticate
import io.ktor.server.routing.routing
import io.ktor.server.testing.testApplication
import kotlin.test.assertEquals
import org.junit.jupiter.api.Test

class SangatiRoutesTest : IntegrationTestBase() {
    @Test fun `stored membership is required for read and write even with an unexpired admin token`() = testApplication {
        val env = ApiEnvironment(adminToken="test",jwtSecret="test-secret-for-sangati-admin",geminiApiKey="test")
        val dal = SangitaDalImpl()
        val actor = dal.users.create(fullName="Review User").id
        val token = JwtConfig.fromEnvironment(env).generateToken(actor,listOf(Roles.ADMIN))
        application {
            configureSecurity(env)
            configureSerialization()
            configureStatusPages()
            routing { authenticate("admin-auth") { requireRole(Roles.ADMIN) { sangatiRoutes(SangatiService(dal)) } } }
        }
        val base="/v1/admin/sangati"
        assertEquals(HttpStatusCode.Unauthorized,client.get("$base/queue").status)
        dal.users.assignRole(actor,Roles.ADMIN)
        assertEquals(HttpStatusCode.OK,client.get("$base/queue") { bearerAuth(token) }.status)
        val work = CatalogueTestFixtures.createKrithi(dal, "Route probe",
            dal.composers.create(name="Route composer").id.toJavaUuid(),
            listOf(dal.ragas.create(name="Route raga").id.toJavaUuid()))
        val path="$base/works/${work.id}"
        suspend fun detail() = Json.decodeFromString<SangatiDetail>(client.get(path) { bearerAuth(token) }.bodyAsText())
        suspend fun decide(command: SangatiCommand) = client.post("$path/decisions") {
            bearerAuth(token)
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(command))
        }.status
        val before = detail()
        assertEquals(HttpStatusCode.OK,client.get("$base/neighbourhood/${work.id}") { bearerAuth(token) }.status)
        val add = SangatiCommand(Uuid.random().toString(),before.version,"ADD","Curator test",before.deities.first().id)
        assertEquals(HttpStatusCode.OK,decide(add))
        assertEquals(HttpStatusCode.Conflict,decide(add.copy(reason="Changed payload")))
        val linked = detail()
        assertEquals(add.target,linked.work.deity?.id)
        assertEquals(HttpStatusCode.OK,decide(SangatiCommand(Uuid.random().toString(),linked.version,
            "REVERSE","Undo probe",reverses=linked.history.single().id)))
        assertEquals(null,detail().work.deity)
        dal.users.removeRole(actor,Roles.ADMIN)
        assertEquals(HttpStatusCode.Forbidden,client.get("$base/queue") { bearerAuth(token) }.status)
        assertEquals(HttpStatusCode.Forbidden,client.post("$base/works/$actor/decisions") { bearerAuth(token) }.status)
    }
}
