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
                .onOpenURL { url in openLink(url.absoluteString, from: "onOpenURL") }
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
        if let url = launchOptions?[.url] as? URL { openLink(url.absoluteString, from: "launch") }
        #if DEBUG
        NSLog("kestelim-link start %@", String(describing: launchOptions))
        #endif
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        if let item = options.shortcutItem { openLink(item.type, from: "configure-shortcut") }
        if let context = options.urlContexts.first { openLink(context.url.absoluteString, from: "configure-url") }
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }
}

/// iOS tells the scene's delegate about addresses and icon entries. SwiftUI's onOpenURL does not hear of all of them once
/// the scene has a delegate of its own; one told of twice counts once (IosDeepLinks).
final class SceneDelegate: NSObject, UIWindowSceneDelegate {
    /// The app was not running.
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        if let item = connectionOptions.shortcutItem { openLink(item.type, from: "connect-shortcut") }
        if let context = connectionOptions.urlContexts.first { openLink(context.url.absoluteString, from: "connect-url") }
    }

    /// The app was running.
    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let context = URLContexts.first { openLink(context.url.absoluteString, from: "open-url") }
    }

    func windowScene(
        _ windowScene: UIWindowScene,
        performActionFor shortcutItem: UIApplicationShortcutItem,
        completionHandler: @escaping (Bool) -> Void
    ) {
        openLink(shortcutItem.type, from: "shortcut")
        completionHandler(true)
    }
}

private func openLink(_ address: String, from source: String) {
    #if DEBUG
    NSLog("kestelim-link %@ %@", source, address) // read by the walk-through in CI
    #endif
    IosDeepLinks.shared.openUrl(url: address)
}
