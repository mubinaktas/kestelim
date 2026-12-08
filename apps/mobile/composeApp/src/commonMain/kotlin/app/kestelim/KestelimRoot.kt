package app.kestelim

import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import app.kestelim.di.AppContainer
import app.kestelim.di.LocalAppContainer
import app.kestelim.ui.navigation.KestelimApp
import app.kestelim.ui.theme.KestelimTheme

/** Single UI entry point for both platforms (Android MainActivity, iOS MainViewController). */
@Composable
fun KestelimRoot(container: AppContainer) {
    CompositionLocalProvider(LocalAppContainer provides container) {
        val display by container.displaySettings.state.collectAsState()
        KestelimTheme(largeText = display.largeText) {
            KestelimApp()
        }
    }
}
