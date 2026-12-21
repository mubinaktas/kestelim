package app.kestelim

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import app.kestelim.feature.onboarding.OnboardingScreen
import app.kestelim.di.AppContainer
import app.kestelim.di.LocalAppContainer
import app.kestelim.ui.navigation.KestelimApp
import app.kestelim.ui.theme.KestelimTheme

/** Single UI entry point for both platforms (Android MainActivity, iOS MainViewController). */
@Composable
fun KestelimRoot(container: AppContainer) {
    CompositionLocalProvider(LocalAppContainer provides container) {
        KestelimTheme {
            var introSeen by remember { mutableStateOf(container.onboarding.isSeen) }
            if (introSeen) {
                KestelimApp()
            } else {
                OnboardingScreen(onFinish = {
                    container.onboarding.markSeen()
                    introSeen = true
                })
            }
        }
    }
}
