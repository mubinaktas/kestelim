package app.kestelim.data.auth

import app.kestelim.core.PlatformInfo
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandleScope
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.client.request.HttpRequestData
import io.ktor.client.request.HttpResponseData
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

class NetworkAuthRepositoryTest {

    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val requests = mutableListOf<HttpRequestData>()
    private val tokenStore = SecureTokenStore(InMemoryKeyValueStore())

    private fun repository(
        handler: suspend MockRequestHandleScope.(HttpRequestData) -> HttpResponseData,
    ): NetworkAuthRepository {
        val engine = MockEngine { request ->
            requests += request
            handler(this, request)
        }
        return NetworkAuthRepository(
            api = AuthApi(createHttpClient(engine, "https://api.test/")),
            tokenStore = tokenStore,
            installationId = { "install-1" },
            platform = PlatformInfo(platform = "IOS", appVersion = "0.1.0", model = "iPhone"),
        )
    }

    @Test
    fun verifyOtpSendsDeviceInfoAndStoresTokens() = runTest {
        val repo = repository {
            respond(
                content = """
                    {"accessToken":"acc","accessTokenExpiresIn":900,"refreshToken":"ref",
                     "refreshTokenExpiresAt":"2027-01-06T00:00:00.000Z",
                     "user":{"id":"u1","isNewUser":true,"kvkkConsentRequired":true}}
                """.trimIndent(),
                status = HttpStatusCode.OK,
                headers = jsonHeaders,
            )
        }

        val result = repo.verifyOtp("+905321234567", "123456")

        assertEquals(AuthResult.Success(LoginOutcome(isNewUser = true, kvkkConsentRequired = true)), result)
        assertEquals(StoredTokens("acc", "ref"), tokenStore.read())
        assertTrue(tokenStore.isLoggedIn.value)

        val request = requests.single()
        assertEquals("https://api.test/api/v1/auth/otp/verify", request.url.toString())
        val device = Json.parseToJsonElement(request.body.toByteArray().decodeToString())
            .jsonObject.getValue("device").jsonObject
        assertEquals("install-1", device.getValue("installationId").jsonPrimitive.content)
        assertEquals("IOS", device.getValue("platform").jsonPrimitive.content)
    }

    @Test
    fun apiErrorCodeIsMapped() = runTest {
        val repo = repository {
            respond(
                content = """{"code":"OTP_EXPIRED","message":"Kodun süresi doldu.","requestId":"r1"}""",
                status = HttpStatusCode.BadRequest,
                headers = jsonHeaders,
            )
        }

        assertEquals(AuthResult.Failure(AuthError.OTP_EXPIRED), repo.verifyOtp("+905321234567", "000000"))
        assertNull(tokenStore.read())
    }

    @Test
    fun unknownOrUnreadableErrorBecomesUnknown() = runTest {
        val repo = repository { respond("<html>Bad Gateway</html>", HttpStatusCode.BadGateway) }

        assertEquals(AuthResult.Failure(AuthError.UNKNOWN), repo.requestOtp("+905321234567"))
    }

    @Test
    fun connectionFailureBecomesNetworkError() = runTest {
        val repo = repository { throw IOException("connection refused") }

        assertEquals(AuthResult.Failure(AuthError.NETWORK), repo.requestOtp("+905321234567"))
    }

    @Test
    fun logoutClearsTokensEvenWhenServerFails() = runTest {
        tokenStore.save(StoredTokens("acc", "ref"))
        val repo = repository { respond("", HttpStatusCode.InternalServerError) }

        repo.logout()

        assertNull(tokenStore.read())
        assertFalse(tokenStore.isLoggedIn.value)
        assertEquals("https://api.test/api/v1/auth/logout", requests.single().url.toString())
    }

    @Test
    fun failureResultCarriesNoTokens() = runTest {
        val repo = repository { respond("", HttpStatusCode.ServiceUnavailable) }

        val result = repo.verifyOtp("+905321234567", "123456")

        assertIs<AuthResult.Failure>(result)
        assertFalse(tokenStore.isLoggedIn.value)
    }
}
