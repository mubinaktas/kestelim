import ComposeApp
import SwiftUI

@main
struct iOSApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                // kestelim://<type>[/<id>] opens a screen (K-152); parsing and checks are in shared Kotlin code.
                .onOpenURL { url in IosDeepLinks.shared.openUrl(url: url.absoluteString) }
        }
    }
}
