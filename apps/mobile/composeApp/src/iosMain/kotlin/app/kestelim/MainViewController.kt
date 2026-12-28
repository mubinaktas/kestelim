package app.kestelim

import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.core.deeplink.PendingDeepLink

import androidx.compose.ui.window.ComposeUIViewController
import app.kestelim.core.PlatformInfo
import app.kestelim.core.photo.FileBlobStore
import app.kestelim.core.photo.complaintPhotoDirectory
import app.kestelim.data.storage.IosKeychainStore
import app.kestelim.web.ui.clearOldReportFiles
import app.kestelim.data.storage.IosUserDefaultsStore
import app.kestelim.di.AppContainer
import app.kestelim.ui.security.SensitiveScreens
import io.ktor.client.engine.darwin.Darwin
import kotlinx.cinterop.ExperimentalForeignApi
import kotlin.time.Duration.Companion.seconds
import kotlin.time.TimeMark
import kotlin.time.TimeSource
import platform.Foundation.NSBundle
import platform.Foundation.NSNotificationCenter
import platform.Foundation.NSOperationQueue
import platform.UIKit.UIApplicationDidBecomeActiveNotification
import platform.UIKit.UIApplicationWillResignActiveNotification
import platform.UIKit.UIColor
import platform.UIKit.UIDevice
import platform.UIKit.UIView
import platform.UIKit.UIViewAutoresizingFlexibleHeight
import platform.UIKit.UIViewAutoresizingFlexibleWidth
import platform.UIKit.UIViewController
import platform.UIKit.systemBackgroundColor

/**
 * Links from Swift (K-152): `IosDeepLinks.shared.openUrl(url:)` from `.onOpenURL`, and `openPush(data:)` from the
 * notification-tap delegate once iOS push is wired (K-091). Process-wide, so a link that arrives before the
 * Compose UI exists (cold start) is kept until the navigation host takes it.
 */
object IosDeepLinks {
    internal val pending = PendingDeepLink()

    private var last: Pair<String, TimeMark>? = null

    /** At a cold start iOS may tell of one address twice, by two ways: the second is not a new wish. */
    fun openUrl(url: String) {
        val again = last?.let { (before, at) -> before == url && at.elapsedNow() < 3.seconds } == true
        last = url to TimeSource.Monotonic.markNow()
        if (!again) pending.offer(DeepLinks.fromUri(url))
    }

    fun openPush(data: Map<String, String>) = pending.offer(DeepLinks.fromPush(data))
}

/**
 * iOS entry point, called from Swift (iosApp/iosApp/ContentView.swift) as
 * `MainViewControllerKt.MainViewController(apiBaseUrl:)`.
 */
fun MainViewController(apiBaseUrl: String): UIViewController {
    val container = iosContainer(apiBaseUrl)
    clearOldReportFiles()
    val controller = ComposeUIViewController { KestelimRoot(container) }
    AppSwitcherPrivacy.install(controller)
    return controller
}

private var shared: AppContainer? = null

/** One for the process: the background check (K-203) can run before, or without, any screen. */
internal fun iosContainer(apiBaseUrl: String): AppContainer = shared ?: createContainer(apiBaseUrl).also { shared = it }

private fun createContainer(apiBaseUrl: String) = AppContainer(
    apiBaseUrl = apiBaseUrl,
    httpEngine = Darwin.create(),
    secureStore = IosKeychainStore(),
    prefsStore = IosUserDefaultsStore(),
    platformInfo = PlatformInfo(
        platform = "IOS",
        appVersion = NSBundle.mainBundle.objectForInfoDictionaryKey("CFBundleShortVersionString") as? String,
        model = UIDevice.currentDevice.let { "${it.model} iOS ${it.systemVersion}" },
    ),
    complaintPhotoStore = FileBlobStore(complaintPhotoDirectory()),
    deepLinks = IosDeepLinks.pending,
    alertScheduler = IosNewsAlerts,
)

/**
 * CLAUDE.md §10.2 / K-094: while a sensitive screen is shown, the iOS app-switcher snapshot must not
 * show personal data. iOS takes the snapshot after `willResignActive`, so a plain cover view is put
 * over the UI then and removed on `didBecomeActive`. (iOS has no FLAG_SECURE; screenshots cannot be
 * blocked, only the switcher preview.)
 */
@OptIn(ExperimentalForeignApi::class)
private object AppSwitcherPrivacy {
    private var cover: UIView? = null

    fun install(controller: UIViewController) {
        val center = NSNotificationCenter.defaultCenter
        center.addObserverForName(UIApplicationWillResignActiveNotification, null, NSOperationQueue.mainQueue) { _ ->
            if (SensitiveScreens.isActive && cover == null) {
                val root = controller.view
                val view = UIView(frame = root.bounds)
                view.backgroundColor = UIColor.systemBackgroundColor
                view.autoresizingMask = UIViewAutoresizingFlexibleWidth or UIViewAutoresizingFlexibleHeight
                root.addSubview(view)
                cover = view
            }
        }
        center.addObserverForName(UIApplicationDidBecomeActiveNotification, null, NSOperationQueue.mainQueue) { _ ->
            cover?.removeFromSuperview()
            cover = null
        }
    }
}
