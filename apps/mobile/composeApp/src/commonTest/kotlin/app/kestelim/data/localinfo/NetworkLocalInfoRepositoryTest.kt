package app.kestelim.data.localinfo

import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiError
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.Url
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

internal fun announcementJson(id: String, type: String = "ANNOUNCEMENT", end: String? = null) = """
  { "id": "$id", "title": "[ÖRNEK] Başlık $id", "body": "[ÖRNEK] Metin", "type": "$type",
    "publishStartAt": "2026-12-08T06:00:00.000Z", "publishEndAt": ${end?.let { "\"$it\"" } ?: "null"},
    "targetNeighborhoodIds": [], "districtWide": true, "active": true }
"""

internal fun pageJson(total: Int, vararg items: String) =
    """{ "at": "2026-12-08T09:00:00.000Z", "total": $total, "items": [${items.joinToString(",")}] }"""

class NetworkLocalInfoRepositoryTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
    private val urls = mutableListOf<Url>()
    private var online = true

    private val repo = NetworkLocalInfoRepository(
        LocalInfoApi(
            createHttpClient(
                MockEngine { request ->
                    urls += request.url
                    if (!online) throw IOException("offline")
                    val body = when (request.url.encodedPath) {
                        "/api/v1/emergency-contacts" ->
                            """[{"id":"c1","name":"Acil Çağrı Merkezi","number":"112","category":"ACIL","sortOrder":1,"source":"AFAD","sourceCheckedAt":"2026-12-07T00:00:00.000Z"}]"""
                        "/api/v1/neighborhoods" ->
                            """[{"id":"n1","name":"[ÖRNEK] Mahalle","muhtar":null,"lat":null,"lng":null,"source":null,"sourceCheckedAt":null}]"""
                        "/api/v1/announcements" -> pageJson(1, announcementJson("a1"))
                        "/api/v1/announcements/a1" -> announcementJson("a1")
                        else -> error("unexpected ${request.url}")
                    }
                    respond(body, HttpStatusCode.OK, jsonHeaders)
                },
                "https://api.test/",
            ),
        ),
        JsonCache(InMemoryKeyValueStore(), clock),
        clock,
    )

    @Test
    fun listsAreParsedAndKeptForOfflineUse() = runTest {
        assertEquals("112", repo.emergencyContacts().value?.single()?.number)
        assertNull(repo.neighborhoods().value?.single()?.muhtar)
        online = false

        val contacts = repo.emergencyContacts()
        val neighborhoods = repo.neighborhoods()

        assertTrue(contacts.isFromCache)
        assertEquals("Acil Çağrı Merkezi", contacts.value?.single()?.name)
        assertTrue(neighborhoods.isFromCache)
    }

    @Test
    fun announcementPagingSendsLimitOffsetAndNeighborhood() = runTest {
        repo.announcements("n1", offset = 0)
        repo.announcements("n1", offset = 20)

        assertEquals(listOf("0", "20"), urls.map { it.parameters["offset"] })
        assertTrue(urls.all { it.parameters["limit"] == "20" && it.parameters["neighborhoodId"] == "n1" })
    }

    @Test
    fun laterPagesAreNotCachedAndFailCleanlyOffline() = runTest {
        online = false
        val result = repo.announcements(null, offset = 20)
        assertNull(result.value)
        assertEquals(ApiError.Kind.NETWORK, result.error?.kind)
    }

    @Test
    fun detailFallsBackToTheSavedFirstPage() = runTest {
        repo.announcements(null)
        online = false

        val detail = repo.announcement("a1")
        val missing = repo.announcement("unknown")

        assertTrue(detail.isFromCache)
        assertEquals("[ÖRNEK] Başlık a1", detail.value?.title)
        assertNull(missing.value)
        assertNull(missing.savedAt)
    }
}
