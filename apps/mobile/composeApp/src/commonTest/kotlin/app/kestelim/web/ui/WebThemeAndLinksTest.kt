package app.kestelim.web.ui

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import app.kestelim.ui.theme.contrastRatio
import app.kestelim.web.brand.BrandAssets
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.test.fail

class WebThemeAndLinksTest {
    @Test
    fun themeUsesTheColoursFoundInTheSitesCss() {
        // docs/KESTEL-WEB-ANALIZ.md §5: --maincolor, dark navy, accent, primary-button red.
        assertEquals(Color(0xFF1A3F6A), KestelWebColors.Main)
        assertEquals(Color(0xFF10304A), KestelWebColors.Navy)
        assertEquals(Color(0xFF189DC0), KestelWebColors.Accent)
        assertEquals(Color(0xFFE41D2D), KestelWebColors.Red)
        assertEquals(KestelWebColors.Main, WebLightColors.primary)
    }

    @Test
    fun lightSchemeTextMeetsWcagAa() = assertReadable("light", pairs(WebLightColors))

    @Test
    fun darkSchemeTextMeetsWcagAa() = assertReadable("dark", pairs(WebDarkColors))

    @Test
    fun accentBlueIsNotUsedForTextBecauseItFailsAa() {
        // Documented in WebTheme: #189dc0 on white is below 4.5:1, so it must stay decorative.
        assertTrue(contrastRatio(KestelWebColors.Accent, Color.White) < 4.5)
    }

    private fun pairs(c: ColorScheme): Map<String, Pair<Color, Color>> = mapOf(
        "onPrimary/primary" to (c.onPrimary to c.primary),
        "onPrimaryContainer/primaryContainer" to (c.onPrimaryContainer to c.primaryContainer),
        "onSecondary/secondary" to (c.onSecondary to c.secondary),
        "onSecondaryContainer/secondaryContainer" to (c.onSecondaryContainer to c.secondaryContainer),
        "onTertiary/tertiary" to (c.onTertiary to c.tertiary),
        "onTertiaryContainer/tertiaryContainer" to (c.onTertiaryContainer to c.tertiaryContainer),
        "onError/error" to (c.onError to c.error),
        "onErrorContainer/errorContainer" to (c.onErrorContainer to c.errorContainer),
        "onSurface/surface" to (c.onSurface to c.surface),
        "onBackground/background" to (c.onBackground to c.background),
        "onSurfaceVariant/surfaceVariant" to (c.onSurfaceVariant to c.surfaceVariant),
        "onSurface/card" to (c.onSurface to c.surfaceContainerLow),
        "onSurfaceVariant/card" to (c.onSurfaceVariant to c.surfaceContainerLow),
        // Card titles are drawn in the main colour on the card surface.
        "primary/card" to (c.primary to c.surfaceContainerLow),
        "primary/surface" to (c.primary to c.surface),
    )

    private fun assertReadable(name: String, pairs: Map<String, Pair<Color, Color>>) {
        val low = pairs.filter { (_, p) -> contrastRatio(p.first, p.second) < 4.5 }
            .map { (k, p) -> "$k ${contrastRatio(p.first, p.second)}" }
        if (low.isNotEmpty()) fail("$name scheme below AA: $low")
    }

    // ---- links ----

    @Test
    fun onlyKnownMunicipalHostsOverHttpsOpen() {
        assertTrue(ExternalSites.isAllowed(ExternalSites.REQUEST_AND_SUGGESTION))
        assertTrue(ExternalSites.isAllowed(ExternalSites.HALL))
        assertTrue(ExternalSites.isAllowed(ExternalSites.PHARMACIES))
        assertTrue(ExternalSites.isAllowed("https://www.kestel.bel.tr/haberler/ornek-haber"))
        assertFalse(ExternalSites.isAllowed("http://www.kestel.bel.tr/haberler"))
        assertFalse(ExternalSites.isAllowed("https://kestel.bel.tr.evil.example/"))
        assertFalse(ExternalSites.isAllowed("https://evil.example/https://www.kestel.bel.tr/"))
        assertFalse(ExternalSites.isAllowed("javascript:alert(1)"))
        assertFalse(ExternalSites.isAllowed("tel:02243721001"))
    }

    @Test
    fun everyKnownSiteAddressIsOnTheAllowList() {
        listOf(
            ExternalSites.PHARMACIES, ExternalSites.GUARD, ExternalSites.ABOUT, ExternalSites.KVKK, ExternalSites.INFO_ACCESS,
            ExternalSites.EVENTS, ExternalSites.HALL, ExternalSites.ADOPT, ExternalSites.ZONING_STATUS, ExternalSites.JOBS,
            ExternalSites.LIBRARY,
        ).forEach { assertTrue(ExternalSites.isAllowed(it), it) }
    }

    @Test
    fun noOfficialLogoIsUsedWithoutPermission() {
        // K-183: flips to true only after the municipality's written permission; the placeholder monogram is used.
        assertFalse(BrandAssets.OFFICIAL_LOGO_ALLOWED)
    }
}
