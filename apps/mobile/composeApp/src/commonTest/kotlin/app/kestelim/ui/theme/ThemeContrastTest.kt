package app.kestelim.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertTrue

/**
 * Guards readability for elderly and low-vision users (CLAUDE.md §9): every text colour the
 * theme pairs with a background must reach WCAG AA (4.5:1) in both light and dark themes.
 */
class ThemeContrastTest {

    @Test
    fun contrastRatioMatchesWcagReferenceValues() {
        assertClose(21.0, contrastRatio(Color.Black, Color.White))
        assertClose(1.0, contrastRatio(Color(0xFF2E6B3F), Color(0xFF2E6B3F)))
        // #767676 on white is the classic "just passes AA" grey (4.54:1).
        assertClose(4.54, contrastRatio(Color(0xFF767676), Color.White), tolerance = 0.01)
    }

    @Test
    fun lightSchemeTextRolesMeetWcagAa() = assertAllReadable("light", textPairs(LightColors))

    @Test
    fun darkSchemeTextRolesMeetWcagAa() = assertAllReadable("dark", textPairs(DarkColors))

    @Test
    fun statusTonesMeetWcagAa() {
        assertAllReadable("light status", statusPairs(LightStatusColors))
        assertAllReadable("dark status", statusPairs(DarkStatusColors))
    }

    @Test
    fun heroTextIsReadableOnBothGradientEnds() {
        assertAllReadable(
            "hero",
            mapOf("on hero / top" to (OnHero to HeroTop), "on hero / bottom" to (OnHero to HeroBottom)),
        )
    }

    private fun textPairs(c: ColorScheme): Map<String, Pair<Color, Color>> = mapOf(
        "onPrimary/primary" to (c.onPrimary to c.primary),
        "onPrimaryContainer/primaryContainer" to (c.onPrimaryContainer to c.primaryContainer),
        "onSecondary/secondary" to (c.onSecondary to c.secondary),
        "onSecondaryContainer/secondaryContainer" to (c.onSecondaryContainer to c.secondaryContainer),
        "onTertiary/tertiary" to (c.onTertiary to c.tertiary),
        "onTertiaryContainer/tertiaryContainer" to (c.onTertiaryContainer to c.tertiaryContainer),
        "onError/error" to (c.onError to c.error),
        "onErrorContainer/errorContainer" to (c.onErrorContainer to c.errorContainer),
        "error/surface" to (c.error to c.surface),
        "onBackground/background" to (c.onBackground to c.background),
        "onSurface/surface" to (c.onSurface to c.surface),
        "onSurfaceVariant/surface" to (c.onSurfaceVariant to c.surface),
        "onSurfaceVariant/surfaceVariant" to (c.onSurfaceVariant to c.surfaceVariant),
        "primary/surface (text buttons)" to (c.primary to c.surface),
        "inverseOnSurface/inverseSurface (snackbar)" to (c.inverseOnSurface to c.inverseSurface),
        "onSurface/surfaceContainerLowest" to (c.onSurface to c.surfaceContainerLowest),
        "onSurface/surfaceContainerLow" to (c.onSurface to c.surfaceContainerLow),
        "onSurface/surfaceContainer (navigation bar)" to (c.onSurface to c.surfaceContainer),
        "onSurfaceVariant/surfaceContainer (unselected tab)" to (c.onSurfaceVariant to c.surfaceContainer),
        "onSurface/surfaceContainerHigh" to (c.onSurface to c.surfaceContainerHigh),
        "onSurface/surfaceContainerHighest (cards)" to (c.onSurface to c.surfaceContainerHighest),
        "onSurfaceVariant/surfaceContainerHighest" to (c.onSurfaceVariant to c.surfaceContainerHighest),
    )

    private fun statusPairs(s: StatusColors): Map<String, Pair<Color, Color>> = mapOf(
        "info" to (s.info.onContainer to s.info.container),
        "success" to (s.success.onContainer to s.success.container),
        "warning" to (s.warning.onContainer to s.warning.container),
        "error" to (s.error.onContainer to s.error.container),
        "neutral" to (s.neutral.onContainer to s.neutral.container),
    )

    private fun assertAllReadable(scheme: String, pairs: Map<String, Pair<Color, Color>>) {
        val failures = pairs.mapNotNull { (name, pair) ->
            val ratio = contrastRatio(pair.first, pair.second)
            if (ratio < WCAG_AA_TEXT) "$name = ${(ratio * 100).toInt() / 100.0}:1" else null
        }
        assertTrue(failures.isEmpty(), "$scheme theme below WCAG AA (4.5:1): $failures")
    }

    private fun assertClose(expected: Double, actual: Double, tolerance: Double = 0.001) {
        assertTrue(abs(expected - actual) <= tolerance, "expected $expected but was $actual")
    }
}
