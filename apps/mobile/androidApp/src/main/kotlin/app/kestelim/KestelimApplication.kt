package app.kestelim

import android.app.Application
import android.os.Build
import app.kestelim.core.PlatformInfo
import app.kestelim.data.storage.AndroidPrefsStore
import app.kestelim.data.storage.AndroidSecureStore
import app.kestelim.di.AppContainer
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
        )
    }
}
