package app.kestelim.data.push

import app.kestelim.core.PlatformInfo
import app.kestelim.core.push.PushTokenSource
import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import app.kestelim.data.storage.KeyValueStore
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import io.ktor.http.ContentType
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlin.time.Instant
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.Serializable

@Serializable
data class RegisterDeviceBody(
    val installationId: String,
    val platform: String,
    /** Null tells the server this install gets no push (permission off or no Firebase on this build). */
    val fcmToken: String? = null,
    val appVersion: String? = null,
    val model: String? = null,
)

class DeviceApi(private val client: AuthorizedClient) {
    suspend fun register(body: RegisterDeviceBody) {
        client.request {
            method = HttpMethod.Post
            url("api/v1/devices")
            contentType(ContentType.Application.Json)
            setBody(body)
        }
    }
}

/**
 * Keeps the server's `devices` row for this install current (POST /devices): after login, when
 * the push token changes, when the user allows or refuses notifications, and once a week so the
 * server sees the install is alive. Nothing is sent while logged out (K-091).
 */
class DeviceRegistrar(
    private val api: DeviceApi,
    private val tokenStore: TokenStore,
    private val installationId: () -> String,
    private val platform: PlatformInfo,
    private val tokens: PushTokenSource,
    private val prefs: KeyValueStore,
    private val clock: Clock,
    private val scope: CoroutineScope,
) {
    private val mutex = Mutex()

    /** Follows login/logout for the life of the process. */
    fun start() {
        scope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                if (loggedIn) sync() else prefs.remove(LAST_SENT) // the next person to log in registers afresh
            }
        }
    }

    /** From the platform's "new token" callback (token rotation, reinstall of Play services …). */
    fun onNewToken(token: String) {
        scope.launch { sync(token) }
    }

    /** After the permission answer or a settings change. */
    fun refresh() {
        scope.launch { sync() }
    }

    /** True when the server already has (or now has) this install's current state. */
    suspend fun sync(knownToken: String? = null): Boolean = mutex.withLock {
        if (!tokenStore.isLoggedIn.value) return@withLock false
        val token = knownToken ?: tokens.currentToken()
        val signature = "${token.orEmpty()}|${platform.appVersion.orEmpty()}"
        val last = prefs.getString(LAST_SENT)?.let(::parse)
        val now = clock.now()
        if (last != null && last.first == signature && now - last.second < REFRESH_EVERY) return@withLock true
        val body = RegisterDeviceBody(installationId(), platform.platform, token, platform.appVersion, platform.model)
        when (apiCall { api.register(body) }) {
            is ApiResult.Success -> {
                prefs.putString(LAST_SENT, "${now.toEpochMilliseconds()}\n$signature")
                true
            }
            is ApiResult.Failure -> false // tried again at the next start, login or token change
        }
    }

    private fun parse(saved: String): Pair<String, Instant>? {
        val at = saved.substringBefore('\n').toLongOrNull() ?: return null
        return saved.substringAfter('\n') to Instant.fromEpochMilliseconds(at)
    }

    companion object {
        private const val LAST_SENT = "push.device.lastSent"
        val REFRESH_EVERY = 7.days
    }
}
