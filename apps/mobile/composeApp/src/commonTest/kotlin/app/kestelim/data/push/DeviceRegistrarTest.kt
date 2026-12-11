package app.kestelim.data.push

import app.kestelim.core.PlatformInfo
import app.kestelim.core.push.PushTokenSource
import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.network.ApiJson
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.days
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest

@OptIn(ExperimentalCoroutinesApi::class)
class DeviceRegistrarTest {
    private val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private val prefs = InMemoryKeyValueStore()
    private val sent = mutableListOf<RegisterDeviceBody>()
    private var serverUp = true
    private val push = object : PushTokenSource {
        var token: String? = "fcm-1"
        override val isConfigured = true
        override suspend fun currentToken() = token
    }

    /** The registrar sends from its own scope; the mock engine completes off the test dispatcher. */
    private suspend fun eventually(what: String, condition: () -> Boolean) {
        withContext(Dispatchers.Default) {
            withTimeoutOrNull(5_000) { while (!condition()) delay(5) } ?: throw AssertionError(what)
        }
    }

    private fun registrar(scope: TestScope): DeviceRegistrar {
        val http = createHttpClient(
            MockEngine { request ->
                assertEquals("/api/v1/devices", request.url.encodedPath)
                if (!serverUp) return@MockEngine respond("""{"code":"X","message":"x","requestId":"r"}""", HttpStatusCode.ServiceUnavailable, headersOf(HttpHeaders.ContentType, "application/json"))
                sent += ApiJson.decodeFromString(RegisterDeviceBody.serializer(), request.body.toByteArray().decodeToString())
                respond("""{"id":"d1"}""", HttpStatusCode.OK, headersOf(HttpHeaders.ContentType, "application/json"))
            },
            "https://api.test/",
        )
        return DeviceRegistrar(
            api = DeviceApi(AuthorizedClient(http, AuthApi(http), tokens)),
            tokenStore = tokens,
            installationId = { "install-0001" },
            platform = PlatformInfo("ANDROID", "0.1.0", "[ÖRNEK] Telefon"),
            tokens = push,
            prefs = prefs,
            clock = clock,
            scope = scope.backgroundScope,
        )
    }

    @Test
    fun loginRegistersTheInstallWithItsPushToken() = runTest(UnconfinedTestDispatcher()) {
        registrar(this).start()
        assertTrue(sent.isEmpty(), "nothing while logged out")

        tokens.save(StoredTokens("a", "r"))
        eventually("registered after login") { sent.isNotEmpty() }

        assertEquals(listOf(RegisterDeviceBody("install-0001", "ANDROID", "fcm-1", "0.1.0", "[ÖRNEK] Telefon")), sent)
    }

    @Test
    fun unchangedStateIsNotResentUntilAWeekPasses() = runTest(UnconfinedTestDispatcher()) {
        tokens.save(StoredTokens("a", "r"))
        val r = registrar(this)
        assertTrue(r.sync())
        assertTrue(r.sync())
        assertEquals(1, sent.size)

        clock.advance(8.days)
        r.sync()
        assertEquals(2, sent.size)
    }

    @Test
    fun aNewTokenOrPermissionOffIsSentAtOnce() = runTest(UnconfinedTestDispatcher()) {
        tokens.save(StoredTokens("a", "r"))
        val r = registrar(this)
        r.sync()

        r.onNewToken("fcm-2")
        eventually("new token sent") { sent.size == 2 }
        assertEquals("fcm-2", sent.last().fcmToken)

        push.token = null // the user turned notifications off
        r.refresh()
        eventually("permission change sent") { sent.size == 3 }
        assertNull(sent.last().fcmToken, "server learns this install gets no push")
    }

    @Test
    fun aFailedCallIsRetriedNextTimeAndLogoutForgetsTheLastSend() = runTest(UnconfinedTestDispatcher()) {
        tokens.save(StoredTokens("a", "r"))
        val r = registrar(this)
        r.start()
        eventually("first registration") { sent.size == 1 }
        serverUp = false
        clock.advance(8.days)
        assertFalse(r.sync())
        serverUp = true
        assertTrue(r.sync())
        assertEquals(2, sent.size)

        tokens.clear()
        assertFalse(r.sync(), "nothing is sent while logged out")
        // In the app an OTP login sits between the two; StateFlow would merge an instant false -> true.
        eventually("logout observed") { prefs.getString("push.device.lastSent") == null }
        tokens.save(StoredTokens("b", "r2")) // someone else logs in on this phone
        eventually("registered again for the new session") { sent.size == 3 }
    }
}
