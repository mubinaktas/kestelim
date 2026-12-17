package app.kestelim.a11y

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import app.kestelim.core.locale.LocalAppLocale
import app.kestelim.ui.theme.KestelimTheme

/**
 * Theme + optional font scale (200 % = the largest size CLAUDE.md §14 asks to test). Always Turkish, the
 * app's default (K-135): the JVM's own locale (often English on build machines) must not change the texts.
 */
@Composable
fun A11yHost(fontScale: Float = 1f, language: String = "tr", content: @Composable () -> Unit) {
    val base = LocalDensity.current
    CompositionLocalProvider(
        LocalAppLocale provides language,
        LocalDensity provides Density(base.density, fontScale),
    ) {
        KestelimTheme(darkTheme = false, content = content)
    }
}
