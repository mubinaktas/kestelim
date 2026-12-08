package app.kestelim

import android.app.Application
import android.os.Build
import app.kestelim.core.PlatformInfo
import app.kestelim.data.storage.AndroidPrefsStore
import app.kestelim.data.storage.AndroidSecureStore
import app.kestelim.di.AppContainer
import app.kestelim.push.FirebasePush
import app.kestelim.push.FirebasePushTokenSource
import io.ktor.client.engine.okhttp.OkHttp

class KestelimApplication : Application() {

    val container: AppContainer by lazy {
        AppContainer(
            apiBaseUrl = BuildConfig.API_BASE_URL,
            httpEngine = OkHttp.create(),
            secureStore = AndroidSecureStore(this),
            prefsStore = AndroidPrefsStore(this),
            platformInfo = PlatformInfo(
                platform = "ANDROID",
                appVersion = BuildConfig.VERSION_NAME,
                model = Build.MODEL,
            ),
            pushTokens = FirebasePushTokenSource(this, pushConfigured),
        )
    }

    /** False until a Firebase project is configured for this build (K-091). */
    private val pushConfigured by lazy { FirebasePush.init(this) }

    override fun onCreate() {
        super.onCreate()
        FirebasePush.createChannels(this)
        container // starts device registration for a logged-in user
    }
}
