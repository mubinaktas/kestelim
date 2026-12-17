package app.kestelim.data.poi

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
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shape of the API's MapItemDto (apps/api/src/poi/poi.dto.ts on feat/faz4-poi). */
internal fun mapItemJson(
    id: String,
    kind: String = "POI",
    category: String = "HOSPITAL",
    name: String = "[ÖRNEK] Yer $id",
    lat: Double = 40.2,
    lng: Double = 29.2,
) = """
{ "id": "$id", "kind": "$kind", "category": "$category", "name": "$name", "address": "[ÖRNEK] Adres",
  "lat": $lat, "lng": $lng, "phone": null, "openingHours": null, "description": null,
  "neighborhood": { "id": "n1", "name": "[ÖRNEK] Mahalle" }, "sourceCheckedOn": "2026-12-01", "futureField": true }
"""

internal fun mapPageJson(configured: Boolean, vararg items: String) =
    """{ "configured": $configured, "items": [${items.joinToString(",")}] }"""

class NetworkPoiRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
    private var online = true
    private val requests = mutableListOf<String>()

    private val repo by lazy {
        val http = createHttpClient(
            MockEngine { r ->
                requests += r.url.encodedPath
                if (!online) throw IOException("offline")
                when (r.url.encodedPath) {
                    "/api/v1/poi" -> respond(
                        mapPageJson(true, mapItemJson("p1"), mapItemJson("ph1", kind = "PHARMACY", category = "PHARMACY")),
                        HttpStatusCode.OK,
                        json,
                    )
                    "/api/v1/poi/p1" -> respond(mapItemJson("p1", name = "[ÖRNEK] Güncel ad"), HttpStatusCode.OK, json)
                    else -> respond("""{"code":"NOT_FOUND","message":"x","requestId":"r"}""", HttpStatusCode.NotFound, json)
                }
            },
            "https://api.test",
        )
        NetworkPoiRepository(PoiApi(http), JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun mapIsSavedAndServedOfflineWithItsDate() = runTest {
        assertEquals(2, repo.map().value?.items?.size)
        online = false
        val offline = repo.map()
        assertTrue(offline.isFromCache)
        assertEquals(clock.now(), offline.savedAt)
        assertEquals(ApiError.Kind.NETWORK, offline.error?.kind)
    }

    @Test
    fun importantPlaceDetailIsFetchedFresh() = runTest {
        repo.map()
        val r = repo.place("p1")
        assertEquals("[ÖRNEK] Güncel ad", r.value?.name)
        assertNull(r.error)
    }

    @Test
    fun pharmacyDetailComesFromTheListWithoutCallingPoiById() = runTest {
        repo.map()
        requests.clear()
        val r = repo.place("ph1")
        assertEquals("PHARMACY", r.value?.kind)
        assertTrue(requests.isEmpty())
    }

    @Test
    fun detailFallsBackToSavedListOffline() = runTest {
        repo.map()
        online = false
        val r = repo.place("p1")
        assertEquals("[ÖRNEK] Yer p1", r.value?.name)
        assertTrue(r.isFromCache)
    }

    @Test
    fun unknownDetailOfflineIsAnError() = runTest {
        online = false
        val r = repo.place("nope")
        assertNull(r.value)
        assertEquals(ApiError.Kind.NETWORK, r.error?.kind)
    }
}
