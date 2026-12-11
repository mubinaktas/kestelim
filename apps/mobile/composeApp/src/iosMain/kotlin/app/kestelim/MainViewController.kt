package app.kestelim

import androidx.compose.ui.window.ComposeUIViewController
import app.kestelim.core.PlatformInfo
import app.kestelim.core.photo.FileBlobStore
import app.kestelim.core.photo.complaintPhotoDirectory
import app.kestelim.data.storage.IosKeychainStore
import app.kestelim.data.storage.IosUserDefaultsStore
import app.kestelim.di.AppContainer
import io.ktor.client.engine.darwin.Darwin
import platform.Foundation.NSBundle
import platform.UIKit.UIDevice
import platform.UIKit.UIViewController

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
    return ComposeUIViewController { KestelimRoot(container) }
}
