package app.kestelim.data.outage

import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.createHttpClient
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
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shape of the API's OutageDto (apps/api/src/outages/outages.dto.ts on feat/faz4-outages). */
internal fun outageJson(
    id: String,
    utility: String = "WATER",
    startsAt: String = "2026-12-09T06:00:00.000Z",
    endsAt: String? = "2026-12-09T14:00:00.000Z",
    resolvedAt: String? = null,
    status: String = "ACTIVE",
    districtWide: Boolean = false,
) = """
{ "id": "$id", "utility": "$utility", "title": "[ÖRNEK] Kesinti $id", "description": "[ÖRNEK] Boru arızası",
  "provider": "[ÖRNEK] Kurum", "providerPhone": "185", "neighborhoodIds": ${if (districtWide) "[]" else "[\"n1\"]"},
  "districtWide": $districtWide, "affectedArea": null, "startsAt": "$startsAt",
  "endsAt": ${endsAt?.let { "\"$it\"" } ?: "null"}, "resolvedAt": ${resolvedAt?.let { "\"$it\"" } ?: "null"},
  "status": "$status", "urgent": true, "newField": 1 }
"""

internal fun outagePageJson(vararg items: String) = """{ "at": "2026-12-09T08:00:00.000Z", "items": [${items.joinToString(",")}] }"""

class NetworkOutageRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
    private var online = true
    private val urls = mutableListOf<String>()

    private val repo by lazy {
        val http = createHttpClient(
            MockEngine { r ->
                urls += r.url.encodedPath + (r.url.encodedQuery.takeIf { it.isNotEmpty() }?.let { "?$it" } ?: "")
                if (!online) throw IOException("offline")
                if (r.url.encodedPath.endsWith("/outages")) respond(outagePageJson(outageJson("o1")), HttpStatusCode.OK, json)
                else respond(outageJson("o1"), HttpStatusCode.OK, json)
            },
            "https://api.test",
        )
        NetworkOutageRepository(OutageApi(http), JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun neighbourhoodFilterIsSentOnlyWhenSet() = runTest {
        repo.outages("n1")
        repo.outages(null)
        assertEquals(listOf("/api/v1/outages?neighborhoodId=n1", "/api/v1/outages"), urls)
    }

    @Test
    fun detailOfflineComesFromTheLastShownList() = runTest {
        repo.outages("n1")
        online = false
        val r = repo.outage("o1")
        assertEquals("o1", r.value?.id)
        assertTrue(r.isFromCache)
        assertTrue(repo.outages("n1").isFromCache)
    }
}
