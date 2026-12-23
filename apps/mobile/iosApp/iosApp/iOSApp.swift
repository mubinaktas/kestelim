import ComposeApp
import SwiftUI
import UIKit

@main
struct iOSApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    var body: some Scene {
        WindowGroup {
            ContentView()
                // kestelim://<type>[/<id>] opens a screen (K-152); parsing and checks are in shared Kotlin code.
                .onOpenURL { url in IosDeepLinks.shared.openUrl(url: url.absoluteString) }
        }
    }
}

/// Long press on the app's icon (K-200): each entry of UIApplicationShortcutItems in Info.plist has a kestelim:// address as its type.
final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        // News and announcement alerts (K-203): the background task and the tap on a notification.
        IosNewsAlerts.shared.launch(apiBaseUrl: ApiConfig.baseUrl)
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        // The app was not running: the entry comes with the connection.
        if let item = options.shortcutItem { IosDeepLinks.shared.openUrl(url: item.type) }
        // The same for an address: with a scene delegate of our own, SwiftUI's onOpenURL may not hear of this one.
        if let link = options.urlContexts.first { IosDeepLinks.shared.openUrl(url: link.url.absoluteString) }
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }
}

final class SceneDelegate: NSObject, UIWindowSceneDelegate {
    func windowScene(
        _ windowScene: UIWindowScene,
        performActionFor shortcutItem: UIApplicationShortcutItem,
        completionHandler: @escaping (Bool) -> Void
    ) {
        IosDeepLinks.shared.openUrl(url: shortcutItem.type)
        completionHandler(true)
    }
}
