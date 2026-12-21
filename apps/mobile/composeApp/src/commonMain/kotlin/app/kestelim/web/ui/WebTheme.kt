package app.kestelim.web.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Theme tokens taken from the official site's own CSS (docs/KESTEL-WEB-ANALIZ.md §5, K-185):
 * `--maincolor #1a3f6a`, dark navy `#10304a`, accent `#189dc0`, primary-button red `#e41d2d`,
 * light surfaces `#f5f5f5`/`#eee`, text `#333`. Cards use the site's 15 px corner radius.
 * The accent blue is only 3.3:1 on white, so it is used for decoration and icons, never for small text.
 */
object KestelWebColors {
    val Main = Color(0xFF1A3F6A)
    val Navy = Color(0xFF10304A)
    val Accent = Color(0xFF189DC0)
    val Red = Color(0xFFE41D2D)
    val Surface = Color(0xFFF5F5F5)
    val Line = Color(0xFFDDDDDD)
    val Text = Color(0xFF333333)
    val White = Color(0xFFFFFFFF)

    // Dark counterparts (the site has no dark mode; these keep the same hues readable at night).
    val MainLight = Color(0xFF9CC3F0)
    val DarkSurface = Color(0xFF111A24)
    val DarkCard = Color(0xFF1B2733)
}

internal val WebLightColors = lightColorScheme(
    primary = KestelWebColors.Main,
    onPrimary = KestelWebColors.White,
    primaryContainer = Color(0xFFD6E4F7),
    onPrimaryContainer = KestelWebColors.Navy,
    secondary = KestelWebColors.Navy,
    onSecondary = KestelWebColors.White,
    secondaryContainer = Color(0xFFD0ECF4),
    onSecondaryContainer = Color(0xFF003746),
    tertiary = KestelWebColors.Red,
    onTertiary = KestelWebColors.White,
    tertiaryContainer = Color(0xFFFFDAD8),
    onTertiaryContainer = Color(0xFF410006),
    error = Color(0xFFBA1A1A),
    onError = KestelWebColors.White,
    errorContainer = Color(0xFFFFDAD6),
    onErrorContainer = Color(0xFF410002),
    background = KestelWebColors.White,
    onBackground = KestelWebColors.Text,
    surface = KestelWebColors.White,
    onSurface = KestelWebColors.Text,
    surfaceVariant = KestelWebColors.Surface,
    onSurfaceVariant = Color(0xFF49525B),
    outline = Color(0xFF6B7480),
    outlineVariant = KestelWebColors.Line,
    surfaceContainerLowest = KestelWebColors.White,
    surfaceContainerLow = KestelWebColors.Surface,
    surfaceContainer = KestelWebColors.Surface,
    surfaceContainerHigh = Color(0xFFEEEEEE),
    surfaceContainerHighest = Color(0xFFE5E5E5),
)

internal val WebDarkColors = darkColorScheme(
    primary = KestelWebColors.MainLight,
    onPrimary = Color(0xFF0B2542),
    primaryContainer = KestelWebColors.Main,
    onPrimaryContainer = Color(0xFFD6E4F7),
    secondary = Color(0xFF8ED3E8),
    onSecondary = Color(0xFF003746),
    secondaryContainer = Color(0xFF0B4D6F),
    onSecondaryContainer = Color(0xFFD0ECF4),
    tertiary = Color(0xFFFFB3AE),
    onTertiary = Color(0xFF68000F),
    tertiaryContainer = Color(0xFF93000F),
    onTertiaryContainer = Color(0xFFFFDAD8),
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A),
    onErrorContainer = Color(0xFFFFDAD6),
    background = KestelWebColors.DarkSurface,
    onBackground = Color(0xFFE3E8EE),
    surface = KestelWebColors.DarkSurface,
    onSurface = Color(0xFFE3E8EE),
    surfaceVariant = KestelWebColors.DarkCard,
    onSurfaceVariant = Color(0xFFC0C8D2),
    outline = Color(0xFF8B94A0),
    outlineVariant = Color(0xFF3A4654),
    surfaceContainerLowest = Color(0xFF0C131B),
    surfaceContainerLow = KestelWebColors.DarkCard,
    surfaceContainer = KestelWebColors.DarkCard,
    surfaceContainerHigh = Color(0xFF243140),
    surfaceContainerHighest = Color(0xFF2D3B4B),
)

/** The site's cards: 15 px corners. */
internal val WebShapes = Shapes(
    extraSmall = RoundedCornerShape(4.dp),
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(15.dp),
    large = RoundedCornerShape(15.dp),
    extraLarge = RoundedCornerShape(24.dp),
)

@Composable
fun KestelWebTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (darkTheme) WebDarkColors else WebLightColors,
        // Keep the app-wide typography (and the large-text scaling applied by the outer theme, K-092).
        typography = MaterialTheme.typography,
        shapes = WebShapes,
        content = content,
    )
}
