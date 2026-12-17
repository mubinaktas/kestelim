package app.kestelim.data.lostfound

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shapes of the API's lost & found DTOs (apps/api/src/lost-found/lost-found.dto.ts on feat/faz4-lost-found). */
internal fun lfSummaryJson(id: String, kind: String = "LOST") = """
{ "id": "$id", "kind": "$kind", "category": "WALLET", "title": "[ÖRNEK] Cüzdan $id", "placeText": "[ÖRNEK] Park yanı",
  "neighborhoodId": "n1", "neighborhoodName": "[ÖRNEK] Mahalle", "eventDate": "2026-12-08",
  "publishedAt": "2026-12-08T10:00:00.000Z", "hasContact": true, "cover": null }
"""

internal fun lfListJson(total: Int, vararg items: String) =
    """{ "items": [${items.joinToString(",")}], "total": $total, "page": 1, "limit": 20 }"""

internal fun lfDetailJson(id: String, status: String = "PUBLISHED", hasContact: Boolean = true) = """
{ "id": "$id", "kind": "FOUND", "category": "KEYS", "title": "[ÖRNEK] Anahtar", "placeText": null, "neighborhoodId": null,
  "neighborhoodName": null, "eventDate": "2026-12-08", "publishedAt": "2026-12-08T10:00:00.000Z", "hasContact": $hasContact,
  "description": "[ÖRNEK] Mavi anahtarlıklı", "status": "$status", "closeReason": null,
  "photos": [ { "id": "p1", "mime": "image/jpeg", "width": 800, "height": 600, "url": "https://files.test/p1", "thumbUrl": null } ] }
"""

internal fun lfMineJson(id: String, status: String = "PUBLISHED") = """
{ "id": "$id", "kind": "LOST", "category": "WALLET", "title": "[ÖRNEK] Cüzdan", "placeText": null, "neighborhoodId": null,
  "neighborhoodName": null, "eventDate": "2026-12-08", "publishedAt": null, "hasContact": false,
  "description": "[ÖRNEK] Kahverengi deri", "status": "$status", "closeReason": null, "photos": [], "contactPhone": null,
  "moderationReasons": [], "rejectionReason": null, "expiresAt": "2027-01-07T10:00:00.000Z", "createdAt": "2026-12-08T10:00:00.000Z" }
"""

class NetworkLostFoundRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private var online = true
    private val requests = mutableListOf<String>()
    private val keys = mutableListOf<String?>()

    private val repo by lazy {
        val http = createHttpClient(
            MockEngine { r ->
                requests += "${r.method.value} ${r.url.encodedPath}${r.url.encodedQuery.let { if (it.isEmpty()) "" else "?$it" }}"
                keys += r.headers["Idempotency-Key"]
                if (!online) throw IOException("offline")
                when {
                    r.url.encodedPath.endsWith("/contact") -> respond("""{"phone":"+905321234567"}""", HttpStatusCode.OK, json)
                    r.method.value == "POST" -> respond(lfMineJson("new"), HttpStatusCode.Created, json)
                    else -> respond(lfListJson(1, lfSummaryJson("a")), HttpStatusCode.OK, json)
                }
            },
            "https://api.test/",
        )
        NetworkLostFoundRepository(LostFoundApi(http, AuthorizedClient(http, AuthApi(http), tokens)), JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun firstPageIsSavedPerFilterLaterPagesAreNot() = runTest {
        repo.list("LOST", 1)
        assertEquals("GET /api/v1/lost-found?kind=LOST&page=1&limit=20", requests.single())
        online = false
        assertTrue(repo.list("LOST", 1).isFromCache)
        assertNull(repo.list(null, 1).value)
        assertNull(repo.list("LOST", 2).value)
    }

    @Test
    fun postingNeedsASessionAndSendsTheIdempotencyKey() = runTest {
        val body = CreateLostFoundBody("LOST", "WALLET", "[ÖRNEK] Cüzdan", "[ÖRNEK] Kahverengi deri", "2026-12-08")
        assertIs<ApiResult.Failure>(repo.create(body, "k1", emptyList()))
        assertTrue(requests.isEmpty())
        tokens.save(StoredTokens("a", "r"))
        assertIs<ApiResult.Success<MyLostFoundDto>>(repo.create(body, "k1", emptyList()))
        assertEquals("POST /api/v1/lost-found", requests.single())
        assertEquals("k1", keys.single())
    }

    @Test
    fun contactNeedsASession() = runTest {
        assertIs<ApiResult.Failure>(repo.contact("a"))
        tokens.save(StoredTokens("a", "r"))
        assertEquals("+905321234567", (repo.contact("a") as ApiResult.Success).value.phone)
    }
}
