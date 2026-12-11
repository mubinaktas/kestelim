package app.kestelim

import androidx.compose.ui.window.ComposeUIViewController
import app.kestelim.core.PlatformInfo
import app.kestelim.core.photo.FileBlobStore
import app.kestelim.core.photo.complaintPhotoDirectory
import app.kestelim.data.storage.IosKeychainStore
import app.kestelim.data.storage.IosUserDefaultsStore
import app.kestelim.di.AppContainer
import app.kestelim.ui.security.SensitiveScreens
import io.ktor.client.engine.darwin.Darwin
import kotlinx.cinterop.ExperimentalForeignApi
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
 * iOS entry point, called from Swift (iosApp/iosApp/ContentView.swift) as
 * `MainViewControllerKt.MainViewController(apiBaseUrl:)`.
 */
fun MainViewController(apiBaseUrl: String): UIViewController {
    val container = AppContainer(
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
    )
    val controller = ComposeUIViewController { KestelimRoot(container) }
    AppSwitcherPrivacy.install(controller)
    return controller
}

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
