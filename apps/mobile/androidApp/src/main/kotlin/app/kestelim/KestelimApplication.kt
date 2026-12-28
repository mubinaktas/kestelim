package app.kestelim

import android.app.Application
import android.os.Build
import app.kestelim.core.PlatformInfo
import app.kestelim.core.photo.FileBlobStore
import app.kestelim.data.storage.AndroidPrefsStore
import app.kestelim.data.storage.AndroidSecureStore
import app.kestelim.di.AppContainer
import app.kestelim.push.FirebasePush
import app.kestelim.push.FirebasePushTokenSource
import app.kestelim.push.WorkAlertScheduler
import app.kestelim.web.ui.clearOldReportFiles
import io.ktor.client.engine.okhttp.OkHttp
import java.io.File
import kotlin.concurrent.thread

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
            // noBackupFilesDir: never in cloud backups or device transfers (allowBackup=false too).
            complaintPhotoStore = FileBlobStore(File(noBackupFilesDir, "complaint_photos").path),
            pushTokens = FirebasePushTokenSource(this, pushConfigured),
            alertScheduler = WorkAlertScheduler(this),
        )
    }

    /** False until a Firebase project is configured for this build (K-091). */
    private val pushConfigured by lazy { FirebasePush.init(this) }

    override fun onCreate() {
        super.onCreate()
        FirebasePush.createChannels(this)
        thread(isDaemon = true) { runCatching { clearOldReportFiles(cacheDir) } }
        container // starts device registration for a logged-in user
    }
}
