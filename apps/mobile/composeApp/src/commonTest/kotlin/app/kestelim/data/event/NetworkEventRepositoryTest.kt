package app.kestelim.data.event

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shape of the API's EventDto (apps/api/src/events/events.dto.ts on feat/faz4-events). */
internal fun eventJson(
    id: String = "e1",
    status: String = "UPCOMING",
    startsAt: String = "2026-12-12T17:00:00.000Z",
    endsAt: String? = "2026-12-12T19:00:00.000Z",
) = """
{ "id": "$id", "title": "[ÖRNEK] Konser", "description": "[ÖRNEK] Açıklama", "category": "CONCERT",
  "venueName": "[ÖRNEK] Kültür Merkezi", "address": null, "lat": 40.2, "lng": 29.2,
  "neighborhood": { "id": "n1", "name": "[ÖRNEK] Mahalle" },
  "startsAt": "$startsAt", "endsAt": ${endsAt?.let { "\"$it\"" } ?: "null"}, "organizer": "[ÖRNEK] Düzenleyen",
  "isFree": true, "priceNote": null, "contactPhone": null, "externalUrl": null,
  "status": "$status", "cancelReason": null, "futureField": 1 }
"""

internal fun eventPageJson(vararg items: String) =
    """{ "at": "2026-12-08T18:00:00.000Z", "total": ${items.size}, "items": [${items.joinToString(",")}] }"""

class NetworkEventRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private var online = true
    private val requests = mutableListOf<String>()

    private val repo by lazy {
        val http = createHttpClient(
            MockEngine { r ->
                val body = r.body.toByteArray().decodeToString()
                requests += "${r.method.value} ${r.url.encodedPath}${r.url.encodedQuery.let { if (it.isEmpty()) "" else "?$it" }} $body".trim()
                if (!online) throw IOException("offline")
                when {
                    r.url.encodedPath.endsWith("/reminder") ->
                        respond("""{"eventId":"e1","minutesBefore":60,"remindAt":"2026-12-12T16:00:00.000Z","sentAt":null,"event":${eventJson()}}""", HttpStatusCode.OK, json)
                    r.url.encodedPath == "/api/v1/events" -> respond(eventPageJson(eventJson()), HttpStatusCode.OK, json)
                    else -> respond("""{"code":"NOT_FOUND"}""", HttpStatusCode.NotFound, json)
                }
            },
            "https://api.test/",
        )
        NetworkEventRepository(EventApi(http, AuthorizedClient(http, AuthApi(http), tokens)), JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun listAsksForTheApiMaximumAndDetailFallsBackToTheSavedList() = runTest {
        repo.events()
        assertEquals("GET /api/v1/events?limit=50", requests.single())

        online = false
        val offline = repo.event("e1")
        assertTrue(offline.isFromCache)
        assertEquals("[ÖRNEK] Konser", offline.value?.title)
        assertEquals(ApiError.Kind.NETWORK, offline.error?.kind)
    }

    @Test
    fun reminderIsAPutWithMinutesAndNeedsASession() = runTest {
        assertIs<ApiResult.Failure>(repo.setReminder("e1", 60))
        assertTrue(requests.isEmpty(), "no request without a session")

        tokens.save(StoredTokens("a", "r"))
        val r = assertIs<ApiResult.Success<EventReminderDto>>(repo.setReminder("e1", 60))
        assertEquals(60, r.value.minutesBefore)
        assertEquals("PUT /api/v1/events/e1/reminder {\"minutesBefore\":60}", requests.single())
    }
}
