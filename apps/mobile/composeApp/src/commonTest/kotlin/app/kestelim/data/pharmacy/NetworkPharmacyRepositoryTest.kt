package app.kestelim.data.pharmacy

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

/** A response in the shape of the API's DutyListingDto (apps/api/src/pharmacy/pharmacy.dto.ts). */
internal const val DUTY_JSON = """
{
  "mode": "now",
  "at": "2026-12-08T18:00:00.000Z",
  "date": "2026-12-08",
  "source": { "name": "Bursa Eczacı Odası", "url": "https://example.invalid/nobetci" },
  "dataUpdatedAt": "2026-12-08T05:30:00.000Z",
  "stale": false,
  "pharmacies": [
    {
      "id": "6f1c3c38-0000-4000-8000-000000000001",
      "name": "[ÖRNEK] ECZANESİ",
      "address": "[ÖRNEK] Adres",
      "addressNote": null,
      "phones": ["0224 000 00 00"],
      "lat": 40.2,
      "lng": 29.2,
      "startsAt": "2026-12-08T16:00:00.000Z",
      "endsAt": "2026-12-09T06:00:00.000Z",
      "onDutyNow": true,
      "futureField": "ignored"
    }
  ]
}
"""

class NetworkPharmacyRepositoryTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
    private val store = InMemoryKeyValueStore()
    private var online = true
    private val paths = mutableListOf<String>()

    private val repository = NetworkPharmacyRepository(
        api = PharmacyApi(
            createHttpClient(
                MockEngine { request ->
                    paths += request.url.encodedPath
                    if (!online) throw IOException("offline")
                    respond(DUTY_JSON, HttpStatusCode.OK, jsonHeaders)
                },
                "https://api.test/",
            ),
        ),
        cache = JsonCache(store, clock),
        clock = clock,
    )

    @Test
    fun parsesTheApiListingAndCallsTheDutyEndpoint() = runTest {
        val result = repository.dutyNow()

        assertEquals("/api/v1/pharmacies/duty", paths.single())
        assertNull(result.error)
        val listing = result.value!!
        assertEquals("Bursa Eczacı Odası", listing.source.name)
        assertEquals(listOf("0224 000 00 00"), listing.pharmacies.single().phones)
    }

    @Test
    fun offlineReturnsTheLastSavedListing() = runTest {
        repository.dutyNow()
        online = false

        val result = repository.dutyNow()

        assertEquals(ApiError.Kind.NETWORK, result.error?.kind)
        assertTrue(result.isFromCache)
        assertEquals("[ÖRNEK] ECZANESİ", result.value?.pharmacies?.single()?.name)
        assertEquals(instant("2026-12-08T18:00:00Z"), result.savedAt)
    }

    @Test
    fun serverErrorCodeAndRequestIdAreKept() = runTest {
        val failing = NetworkPharmacyRepository(
            PharmacyApi(
                createHttpClient(
                    MockEngine {
                        respond(
                            """{"code":"INTERNAL","message":"x","requestId":"req-1"}""",
                            HttpStatusCode.InternalServerError,
                            jsonHeaders,
                        )
                    },
                    "https://api.test/",
                ),
            ),
            JsonCache(InMemoryKeyValueStore(), clock),
            clock,
        )

        val error = failing.dutyNow().error!!

        assertEquals(ApiError(ApiError.Kind.SERVER, "INTERNAL", "req-1"), error)
    }
}
