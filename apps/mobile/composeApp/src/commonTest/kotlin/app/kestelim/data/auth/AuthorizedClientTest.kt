package app.kestelim.data.auth

import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.client.plugins.ClientRequestException
import io.ktor.client.request.url
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.delay
import kotlinx.coroutines.test.runTest

class AuthorizedClientTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val tokenStore = SecureTokenStore(InMemoryKeyValueStore())
    private val refreshBodies = mutableListOf<String>()
    private val authHeaders = mutableListOf<String?>()
    private var refreshStatus = HttpStatusCode.OK
    private val paths = mutableListOf<String>()

    private fun client(): AuthorizedClient {
        val engine = MockEngine { request ->
            when (request.url.encodedPath) {
                "/api/v1/auth/refresh" -> {
                    refreshBodies += request.body.toByteArray().decodeToString()
                    delay(50) // let concurrent 401s pile up behind the mutex
                    if (refreshStatus != HttpStatusCode.OK) {
                        respond("""{"code":"REFRESH_REUSED"}""", refreshStatus, jsonHeaders)
                    } else {
                        respond(
                            """{"accessToken":"access-2","accessTokenExpiresIn":900,"refreshToken":"refresh-2","refreshTokenExpiresAt":"2027-01-06T08:00:00.000Z"}""",
                            HttpStatusCode.OK,
                            jsonHeaders,
                        )
                    }
                }
                else -> {
                    paths += request.url.encodedPath
                    val auth = request.headers[HttpHeaders.Authorization]
                    authHeaders += auth
                    when (auth) {
                        "Bearer access-2" -> respond("{}", HttpStatusCode.OK, jsonHeaders)
                        "Bearer access-1" -> respond("""{"code":"UNAUTHENTICATED"}""", HttpStatusCode.Unauthorized, jsonHeaders)
                        else -> respond("""{"code":"FORBIDDEN"}""", HttpStatusCode.Forbidden, jsonHeaders)
                    }
                }
            }
        }
        val http = createHttpClient(engine, "https://api.test/")
        return AuthorizedClient(http, AuthApi(http), tokenStore)
    }

    @Test
    fun concurrent401sTriggerExactlyOneRefresh() = runTest {
        tokenStore.save(StoredTokens("access-1", "refresh-1"))
        val c = client()

        val responses = List(3) { async { c.request { url("api/v1/me") } } }.awaitAll()

        assertTrue(responses.all { it.status == HttpStatusCode.OK })
        assertTrue(paths.all { it == "/api/v1/me" }, "the caller's request settings are applied: $paths")
        assertEquals(1, refreshBodies.size, "the refresh token must be sent once (reuse ends the session)")
        assertTrue(refreshBodies.single().contains("refresh-1"))
        assertEquals(StoredTokens("access-2", "refresh-2"), tokenStore.read())
    }

    @Test
    fun rejectedRefreshEndsTheSessionOnThisDevice() = runTest {
        tokenStore.save(StoredTokens("access-1", "refresh-1"))
        refreshStatus = HttpStatusCode.Unauthorized

        assertFailsWith<NotLoggedInException> { client().request { url("api/v1/me") } }
        assertFalse(tokenStore.isLoggedIn.value)
    }

    @Test
    fun otherErrorsAreNotRefreshed() = runTest {
        tokenStore.save(StoredTokens("access-x", "refresh-x"))

        val e = assertFailsWith<ClientRequestException> { client().request { url("api/v1/me") } }

        assertEquals(HttpStatusCode.Forbidden, e.response.status)
        assertTrue(refreshBodies.isEmpty())
    }

    @Test
    fun noSessionMeansNoRequest() = runTest {
        assertFailsWith<NotLoggedInException> { client().request { url("api/v1/me") } }
        assertTrue(authHeaders.isEmpty())
    }
}
