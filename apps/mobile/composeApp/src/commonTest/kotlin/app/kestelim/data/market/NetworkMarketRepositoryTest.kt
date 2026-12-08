package app.kestelim.data.market

import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.createHttpClient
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
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shape of the API's MarketScheduleDto (apps/api/src/markets/markets.dto.ts). Dec 8 2026 is a Tuesday. */
internal const val WEEK_JSON = """
{
  "from": "2026-12-08",
  "to": "2026-12-14",
  "configured": true,
  "days": [
    { "date": "2026-12-08", "weekday": 1, "markets": [
      { "market": { "id": "m1", "name": "[ÖRNEK] Salı Pazarı", "neighborhoodName": "[ÖRNEK] Mahalle",
                    "address": "[ÖRNEK] Pazar yeri", "lat": 40.2, "lng": 29.2, "description": null, "transportInfo": null },
        "date": "2026-12-08", "status": "SCHEDULED",
        "opensAt": "2026-12-08T05:00:00.000Z", "closesAt": "2026-12-08T15:00:00.000Z",
        "opensAtLocal": "08:00", "closesAtLocal": "18:00",
        "address": "[ÖRNEK] Pazar yeri", "lat": 40.2, "lng": 29.2, "note": null }
    ] },
    { "date": "2026-12-09", "weekday": 2, "markets": [
      { "market": { "id": "m2", "name": "[ÖRNEK] Çarşamba Pazarı", "neighborhoodName": null,
                    "address": "[ÖRNEK] Eski yer", "lat": null, "lng": null, "description": null, "transportInfo": null },
        "date": "2026-12-09", "status": "MOVED",
        "opensAt": "2026-12-09T05:00:00.000Z", "closesAt": "2026-12-09T15:00:00.000Z",
        "opensAtLocal": "08:00", "closesAtLocal": "18:00",
        "address": "[ÖRNEK] Yeni yer", "lat": null, "lng": null, "note": "[ÖRNEK] Yol çalışması" }
    ] },
    { "date": "2026-12-10", "weekday": 3, "markets": [] }
  ]
}
"""

class NetworkMarketRepositoryTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")

    @Test
    fun asksForTodayAndSixMoreIstanbulDays() = runTest {
        // 23:30 local on Dec 7 is still Dec 7 in Istanbul even though it is 20:30Z.
        val clock = FakeClock(instant("2026-12-07T20:30:00Z"))
        val urls = mutableListOf<Url>()
        val repo = NetworkMarketRepository(
            MarketApi(
                createHttpClient(
                    MockEngine { request ->
                        urls += request.url
                        respond(WEEK_JSON, HttpStatusCode.OK, jsonHeaders)
                    },
                    "https://api.test/",
                ),
            ),
            JsonCache(InMemoryKeyValueStore(), clock),
            clock,
        )

        val result = repo.week()

        val url = urls.single()
        assertEquals("/api/v1/markets/schedule", url.encodedPath)
        assertEquals("2026-12-07", url.parameters["from"])
        assertEquals("2026-12-13", url.parameters["to"])
        assertEquals(3, result.value?.days?.size)
    }

    @Test
    fun offlineFallsBackToSavedWeek() = runTest {
        val clock = FakeClock(instant("2026-12-08T06:00:00Z"))
        var online = true
        val repo = NetworkMarketRepository(
            MarketApi(
                createHttpClient(
                    MockEngine {
                        if (!online) throw IOException("offline")
                        respond(WEEK_JSON, HttpStatusCode.OK, jsonHeaders)
                    },
                    "https://api.test/",
                ),
            ),
            JsonCache(InMemoryKeyValueStore(), clock),
            clock,
        )
        repo.week()
        online = false

        val result = repo.week()

        assertTrue(result.isFromCache)
        assertEquals("2026-12-08", result.value?.from)
    }
}
