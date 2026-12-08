package app.kestelim.data.appointment

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.client.request.HttpRequestData
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest

/** Shape of the API's AppointmentDto (feat/faz2-appointments-core, appointments.dto.ts). */
private const val APPOINTMENT_JSON = """
{ "id": "a1", "status": "BOOKED", "code": "ACD347", "qrPayload": "KST1.a1.sig", "startsAt": "2026-12-09T07:00:00.000Z",
  "endsAt": "2026-12-09T07:15:00.000Z",
  "service": { "id": "s1", "name": "[ÖRNEK] Hizmet", "requiredDocuments": ["[ÖRNEK] Belge"] },
  "unit": { "id": "u1", "name": "[ÖRNEK] Birim", "address": null, "phone": null, "lat": null, "lng": null },
  "note": null, "channel": "APP", "changeable": true, "changeableUntil": "2026-12-09T05:00:00.000Z",
  "cancelledAt": null, "createdAt": "2026-12-08T07:00:00.000Z" }
"""

class AppointmentApiTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val requests = mutableListOf<Pair<HttpRequestData, String>>()
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())

    private val api: AppointmentApi = run {
        val engine = MockEngine { request ->
            requests += request to request.body.toByteArray().decodeToString()
            val body = when {
                request.url.encodedPath.endsWith("/slots") ->
                    """[{"id":"t1","startsAt":"2026-12-09T07:00:00.000Z","endsAt":"2026-12-09T07:15:00.000Z","capacity":2,"available":1,"state":"AVAILABLE"}]"""
                request.url.encodedPath == "/api/v1/appointments/mine" -> "[$APPOINTMENT_JSON]"
                else -> APPOINTMENT_JSON
            }
            respond(body, HttpStatusCode.OK, jsonHeaders)
        }
        val http = createHttpClient(engine, "https://api.test/")
        AppointmentApi(http, AuthorizedClient(http, AuthApi(http), tokens))
    }

    @Test
    fun slotsArePublicAndUseTheDateRange() = runTest {
        val slots = api.slots("s1", "2026-12-08", "2026-12-21")

        val (request, _) = requests.single()
        assertEquals("/api/v1/services/s1/slots", request.url.encodedPath)
        assertEquals("2026-12-08", request.url.parameters["from"])
        assertNull(request.headers[HttpHeaders.Authorization])
        assertEquals(1, slots.single().available)
    }

    @Test
    fun bookingSendsIdempotencyKeyAndToken() = runTest {
        tokens.save(StoredTokens("access", "refresh"))

        val booked = api.book("t1", note = " ", idempotencyKey = "key-1")

        val (request, body) = requests.single()
        assertEquals(HttpMethod.Post, request.method)
        assertEquals("/api/v1/appointments", request.url.encodedPath)
        assertEquals("key-1", request.headers["Idempotency-Key"])
        assertEquals("Bearer access", request.headers[HttpHeaders.Authorization])
        assertTrue(body.contains("\"slotId\":\"t1\"") && !body.contains("note"), "blank note is not sent: $body")
        assertEquals("ACD347", booked.code)
    }

    @Test
    fun mineAsksForTheScope() = runTest {
        tokens.save(StoredTokens("access", "refresh"))
        api.mine("past")
        assertEquals("past", requests.single().first.url.parameters["scope"])
    }
}
