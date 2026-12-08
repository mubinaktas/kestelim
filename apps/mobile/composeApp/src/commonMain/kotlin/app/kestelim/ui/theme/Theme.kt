package app.kestelim.ui.theme

import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import app.kestelim.data.settings.DisplaySettings
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.unit.dp

// Every role is set explicitly so no Material default colour leaks in. Text/background pairs
// are checked against WCAG AA by ThemeContrastTest (docs/TASARIM-SISTEMI.md).
internal val LightColors = lightColorScheme(
    primary = Forest40,
    onPrimary = Neutral99,
    primaryContainer = Forest90,
    onPrimaryContainer = Forest10,
    inversePrimary = Forest80,
    secondary = Earth40,
    onSecondary = Neutral99,
    secondaryContainer = Earth90,
    onSecondaryContainer = Earth10,
    tertiary = Sky40,
    onTertiary = Neutral99,
    tertiaryContainer = Sky90,
    onTertiaryContainer = Sky10,
    error = Error40,
    onError = NeutralLowest,
    errorContainer = Error90,
    onErrorContainer = Error10,
    background = Neutral99,
    onBackground = Neutral10,
    surface = Neutral99,
    onSurface = Neutral10,
    surfaceVariant = NeutralVariant90,
    onSurfaceVariant = NeutralVariant30,
    surfaceTint = Forest40,
    inverseSurface = Neutral20,
    inverseOnSurface = Neutral95,
    outline = NeutralVariant50,
    outlineVariant = NeutralVariant80,
    surfaceBright = Neutral99,
    surfaceDim = Neutral87,
    surfaceContainerLowest = NeutralLowest,
    surfaceContainerLow = Neutral96,
    surfaceContainer = Neutral94,
    surfaceContainerHigh = Neutral92,
    surfaceContainerHighest = Neutral90,
)

internal val DarkColors = darkColorScheme(
    primary = Forest80,
    onPrimary = Forest20,
    primaryContainer = Forest30,
    onPrimaryContainer = Forest90,
    inversePrimary = Forest40,
    secondary = Earth80,
    onSecondary = Earth20,
    secondaryContainer = Earth30,
    onSecondaryContainer = Earth90,
    tertiary = Sky80,
    onTertiary = Sky20,
    tertiaryContainer = Sky30,
    onTertiaryContainer = Sky90,
    error = Error80,
    onError = Error20,
    errorContainer = Error30,
    onErrorContainer = Error90,
    background = Neutral6,
    onBackground = Neutral90,
    surface = Neutral6,
    onSurface = Neutral90,
    surfaceVariant = NeutralVariant30,
    onSurfaceVariant = NeutralVariant80,
    surfaceTint = Forest80,
    inverseSurface = Neutral90,
    inverseOnSurface = Neutral20,
    outline = NeutralVariant60,
    outlineVariant = NeutralVariant30,
    surfaceBright = Neutral24,
    surfaceDim = Neutral6,
    surfaceContainerLowest = Neutral4,
    surfaceContainerLow = Neutral10,
    surfaceContainer = Neutral12,
    surfaceContainerHigh = Neutral17,
    surfaceContainerHighest = Neutral22,
)

// Rounded, warm shapes (CLAUDE.md §7).
private val KestelimShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp),
)

/**
 * App theme. Dynamic (wallpaper) colour is intentionally off so the identity stays consistent
 * and contrast is predictable for elderly users. Text uses sp, so system font scaling applies.
 */
@Composable
fun KestelimTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    largeText: Boolean = false,
    content: @Composable () -> Unit,
) {
    // System font size (Android font scale / iOS Dynamic Type) is always honoured; "Büyük yazı" adds to it (K-092).
    val density = LocalDensity.current
    val scaled = Density(density.density, DisplaySettings.fontScale(density.fontScale, largeText))
    CompositionLocalProvider(
        LocalStatusColors provides if (darkTheme) DarkStatusColors else LightStatusColors,
        LocalDensity provides scaled,
    ) {
        MaterialTheme(
            colorScheme = if (darkTheme) DarkColors else LightColors,
            typography = KestelimTypography,
            shapes = KestelimShapes,
            content = content,
        )
    }
}

/** KESTELİM-specific theme values on top of [MaterialTheme]. */
object KestelimTheme {
    val statusColors: StatusColors
        @Composable
        @ReadOnlyComposable
        get() = LocalStatusColors.current
}
