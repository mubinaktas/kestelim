package app.kestelim

import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.key
import androidx.navigation.compose.rememberNavController
import app.kestelim.core.image.createImageLoader
import app.kestelim.core.locale.LocalAppLocale
import coil3.compose.setSingletonImageLoaderFactory
import app.kestelim.di.AppContainer
import app.kestelim.di.LocalAppContainer
import app.kestelim.ui.navigation.KestelimApp
import app.kestelim.ui.theme.KestelimTheme
import app.kestelim.web.ui.WebApp

/**
 * Which app the entry point shows (K-180). [WEB]: screens derived from the official kestel.bel.tr site (default).
 * [LEGACY]: the earlier API-backed Phase 1–4 screens, kept in the code base and not deleted.
 */
enum class AppEdition { WEB, LEGACY }

/** Single UI entry point for both platforms (Android MainActivity, iOS MainViewController). */
@Composable
fun KestelimRoot(container: AppContainer, edition: AppEdition = AppEdition.WEB) {
    setSingletonImageLoaderFactory { context -> createImageLoader(context, container.imageHttpClient) }
    CompositionLocalProvider(LocalAppContainer provides container) {
        val display by container.displaySettings.state.collectAsState()
        val language by container.languageSettings.state.collectAsState()
        // Outside key(): changing the language keeps the user on the Profile screen.
        val navController = rememberNavController()
        // key(): recompose everything so every stringResource is read again in the new language (K-135).
        CompositionLocalProvider(LocalAppLocale provides language.tag) {
            key(language) {
                KestelimTheme(largeText = display.largeText) {
                    when (edition) {
                        AppEdition.WEB -> WebApp(container.webContent, container.clock, intro = container.webIntro, links = container.deepLinks, version = container.appVersion, alerts = container.newsAlerts, sender = container.reportSender)
                        AppEdition.LEGACY -> KestelimApp(navController)
                    }
                }
            }
        }
    }
}
