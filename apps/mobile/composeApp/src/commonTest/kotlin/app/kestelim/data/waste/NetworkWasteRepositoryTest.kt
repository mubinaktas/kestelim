package app.kestelim.data.waste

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
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shape of the API's WasteCalendarDto (apps/api/src/waste/waste.dto.ts on feat/faz4-waste-collection). */
internal fun wasteJson(
    neighborhoodId: String = "n1",
    configured: Boolean = true,
    days: String = """
      { "date": "2026-12-07", "items": [ { "type": "HOUSEHOLD", "timeNote": null, "note": null, "status": "SCHEDULED", "reason": null, "otherDate": null } ] },
      { "date": "2026-12-08", "items": [] },
      { "date": "2026-12-09", "items": [
          { "type": "HOUSEHOLD", "timeNote": "[ÖRNEK] 20:00'den sonra", "note": null, "status": "MOVED_AWAY", "reason": "[ÖRNEK] Bayram", "otherDate": "2026-12-10" },
          { "type": "COMPOST", "timeNote": null, "note": null, "status": "SCHEDULED", "reason": null, "otherDate": null } ] },
      { "date": "2026-12-10", "items": [ { "type": "HOUSEHOLD", "timeNote": null, "note": null, "status": "MOVED_HERE", "reason": "[ÖRNEK] Bayram", "otherDate": "2026-12-09", "extra": 1 } ] }
    """,
) = """{ "configured": $configured, "neighborhood": { "id": "$neighborhoodId", "name": "[ÖRNEK] Mahalle" }, "days": [ $days ] }"""

class NetworkWasteRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-08T21:30:00Z")) // 00:30 on 9 December in Istanbul
    private var online = true
    private val queries = mutableListOf<String>()

    private val repo by lazy {
        val http = createHttpClient(
            MockEngine { r ->
                queries += "${r.url.encodedPath}?${r.url.encodedQuery}"
                if (!online) throw IOException("offline")
                respond(wasteJson(r.url.parameters["neighborhoodId"]!!), HttpStatusCode.OK, json)
            },
            "https://api.test",
        )
        NetworkWasteRepository(WasteApi(http), JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun asksForTwoWeeksFromTheIstanbulDay() = runTest {
        repo.calendar("n1")
        assertEquals("/api/v1/waste-collection?neighborhoodId=n1&from=2026-12-09&to=2026-12-22", queries.single())
    }

    @Test
    fun savedCopyIsPerNeighbourhood() = runTest {
        repo.calendar("n1")
        online = false
        val offline = repo.calendar("n1")
        assertTrue(offline.isFromCache)
        assertEquals("n1", offline.value?.neighborhood?.id)
        assertNull(repo.calendar("n2").value)
    }
}
