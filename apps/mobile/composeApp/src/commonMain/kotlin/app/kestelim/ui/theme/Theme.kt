package app.kestelim.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val LightColors = lightColorScheme(
    primary = Forest40,
    onPrimary = Neutral99,
    primaryContainer = Forest90,
    onPrimaryContainer = Forest10,
    secondary = Earth40,
    onSecondary = Neutral99,
    secondaryContainer = Earth90,
    onSecondaryContainer = Earth10,
    tertiary = Sky40,
    onTertiary = Neutral99,
    tertiaryContainer = Sky90,
    onTertiaryContainer = Sky10,
    error = Error40,
    errorContainer = Error90,
    background = Neutral99,
    onBackground = Neutral10,
    surface = Neutral99,
    onSurface = Neutral10,
    surfaceVariant = NeutralVariant90,
    onSurfaceVariant = NeutralVariant30,
    outline = NeutralVariant50,
)

private val DarkColors = darkColorScheme(
    primary = Forest80,
    onPrimary = Forest20,
    primaryContainer = Forest30,
    onPrimaryContainer = Forest90,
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
    background = Neutral6,
    onBackground = Neutral90,
    surface = Neutral6,
    onSurface = Neutral90,
    surfaceVariant = NeutralVariant30,
    onSurfaceVariant = NeutralVariant80,
    outline = NeutralVariant60,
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
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = KestelimTypography,
        shapes = KestelimShapes,
        content = content,
    )
}
