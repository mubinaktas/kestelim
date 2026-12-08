package app.kestelim.data.library

import app.kestelim.data.appointment.AppointmentApi
import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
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
import kotlinx.coroutines.test.runTest

class NetworkLibraryRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")

    @Test
    fun librariesAreFoundByOccupancyAndRememberedForADay() = runTest {
        val paths = mutableListOf<String>()
        val engine = MockEngine { req ->
            paths += req.url.encodedPath
            when (req.url.encodedPath) {
                "/api/v1/units" -> respond(
                    """[{"id":"u1","name":"[ÖRNEK] Zabıta"},{"id":"u2","name":"[ÖRNEK] Kütüphane","address":"[ÖRNEK] Adres"}]""",
                    HttpStatusCode.OK, json,
                )
                "/api/v1/library/units/u2/occupancy" -> respond("""{"totalDesks":60,"occupiedDesks":3,"at":"2026-12-08T07:00:00.000Z"}""", HttpStatusCode.OK, json)
                else -> respond("""{"code":"NOT_FOUND"}""", HttpStatusCode.NotFound, json)
            }
        }
        val http = createHttpClient(engine, "https://api.test/")
        val authorized = AuthorizedClient(http, AuthApi(http), SecureTokenStore(InMemoryKeyValueStore()))
        val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
        val repo = NetworkLibraryRepository(LibraryApi(http, authorized), AppointmentApi(http, authorized), JsonCache(InMemoryKeyValueStore(), clock), clock)

        val first = assertIs<ApiResult.Success<List<LibraryUnit>>>(repo.libraries())
        val second = assertIs<ApiResult.Success<List<LibraryUnit>>>(repo.libraries())

        assertEquals(listOf(LibraryUnit("u2", "[ÖRNEK] Kütüphane", "[ÖRNEK] Adres")), first.value)
        assertEquals(first.value, second.value)
        assertEquals(3, paths.size, "the second call uses the saved answer")
    }
}
