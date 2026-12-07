package app.kestelim.di

import androidx.compose.runtime.staticCompositionLocalOf
import app.kestelim.core.PlatformInfo
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.InstallationIdProvider
import app.kestelim.data.auth.NetworkAuthRepository
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.storage.KeyValueStore
import io.ktor.client.engine.HttpClientEngine

/**
 * Manual dependency wiring shared by Android and iOS (docs/KARARLAR.md K-021).
 * Created once per process by the platform entry point.
 */
class AppContainer(
    apiBaseUrl: String,
    httpEngine: HttpClientEngine,
    secureStore: KeyValueStore,
    prefsStore: KeyValueStore,
    platformInfo: PlatformInfo,
) {
    private val installation = InstallationIdProvider(prefsStore)

    val tokenStore: TokenStore = SecureTokenStore(secureStore, startFresh = installation.isFreshInstall)

    init {
        installation.get() // mark this install as seen
    }

    private val httpClient = createHttpClient(httpEngine, apiBaseUrl)

    val authRepository: AuthRepository = NetworkAuthRepository(
        api = AuthApi(httpClient),
        tokenStore = tokenStore,
        installationId = installation::get,
        platform = platformInfo,
    )
}

val LocalAppContainer = staticCompositionLocalOf<AppContainer> { error("AppContainer is not provided") }
