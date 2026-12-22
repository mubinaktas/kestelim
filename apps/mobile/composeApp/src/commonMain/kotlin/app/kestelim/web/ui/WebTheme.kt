package app.kestelim.web.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.kestelim.resources.Res
import app.kestelim.resources.pt_sans_bold
import app.kestelim.resources.pt_sans_regular
import org.jetbrains.compose.resources.Font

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

    /** The green line under the site's section titles, darkened from its #1abc9c so small text passes WCAG AA. */
    val Teal = Color(0xFF0B7A66)

    /** Page background: a cooler tint of the site's #f5f5f5 so white cards stand out. */
    val Page = Color(0xFFF4F7FA)

    /** Pale navy behind menu icons and chips. */
    val Tint = Color(0xFFE8EFF7)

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

/**
 * PT Sans, the typeface the site itself uses (K-189): SIL Open Font License, shipped unmodified
 * (docs/lisanslar/PT-Sans-OFL.txt). Sizes are in sp, so the system font size and "Büyük yazı" (K-092) still apply.
 */
@Composable
private fun webTypography(): Typography {
    val pt = FontFamily(
        Font(Res.font.pt_sans_regular, FontWeight.Normal),
        Font(Res.font.pt_sans_bold, FontWeight.Bold),
    )
    fun style(size: Int, line: Int, bold: Boolean = false) = TextStyle(
        fontFamily = pt,
        fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal,
        fontSize = size.sp,
        lineHeight = line.sp,
    )
    return Typography(
        displayLarge = style(44, 52, bold = true),
        displayMedium = style(38, 46, bold = true),
        displaySmall = style(34, 42, bold = true),
        headlineLarge = style(30, 38, bold = true),
        headlineMedium = style(26, 33, bold = true),
        headlineSmall = style(23, 30, bold = true),
        titleLarge = style(21, 27, bold = true),
        titleMedium = style(18, 24, bold = true),
        titleSmall = style(16, 22, bold = true),
        bodyLarge = style(17, 26),
        bodyMedium = style(16, 23),
        bodySmall = style(14, 20),
        labelLarge = style(16, 21, bold = true),
        labelMedium = style(14, 19),
        labelSmall = style(13, 17),
    )
}

@Composable
fun KestelWebTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (darkTheme) WebDarkColors else WebLightColors,
        typography = webTypography(),
        shapes = WebShapes,
        content = content,
    )
}
