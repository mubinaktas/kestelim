package app.kestelim.a11y

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import app.kestelim.ui.theme.KestelimTheme

/** Theme + optional font scale (200 % = the largest size CLAUDE.md §14 asks to test). */
@Composable
fun A11yHost(fontScale: Float = 1f, content: @Composable () -> Unit) {
    val base = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(base.density, fontScale)) {
        KestelimTheme(darkTheme = false, content = content)
    }
}
