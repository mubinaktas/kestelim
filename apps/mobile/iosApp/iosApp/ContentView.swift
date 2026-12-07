import ComposeApp
import SwiftUI
import UIKit

/// Hosts the shared Compose Multiplatform UI (composeApp/src/commonMain).
struct ComposeView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> UIViewController {
        MainViewControllerKt.MainViewController(apiBaseUrl: ApiConfig.baseUrl)
    }

    func updateUIViewController(_ uiViewController: UIViewController, context: Context) {}
}

struct ContentView: View {
    var body: some View {
        // Compose draws edge to edge and applies safe-area insets itself (Scaffold), like Android.
        ComposeView().ignoresSafeArea()
    }
}

enum ApiConfig {
    #if DEBUG
    /// The iOS Simulator reaches the Mac's localhost directly (API: npm run dev in apps/api).
    static let baseUrl = "http://localhost:3000/"
    #else
    // TODO(KARAR): production host is chosen with the hosting provider (docs/KARARLAR.md K-009).
    static let baseUrl = "https://api.kestelim.invalid/"
    #endif
}
