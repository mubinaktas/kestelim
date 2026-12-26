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
            ExternalSites.APPRAISAL, ExternalSites.INSPECTOR_VISIT, ExternalSites.COMPLETION_VISIT, ExternalSites.HOUSE_NUMBER, ExternalSites.BUSINESS_LICENCE,
            ExternalSites.PHARMACIES_STATE, ExternalSites.PHARMACIES_SOURCE, app.kestelim.web.source.SportsPages.REGISTER,
            app.kestelim.web.source.SportsPages.BUY, app.kestelim.web.source.SportsPages.MEMBER, ExternalSites.PUBLIC_EDUCATION, ExternalSites.SOCIAL_SUPPORT, ExternalSites.BUS_PASS,
            ExternalSites.JOB_SEEK, ExternalSites.JOB_INTERN, ExternalSites.JOB_HIRE,
            ExternalSites.PHARMACIES, ExternalSites.GUARD, ExternalSites.ABOUT, ExternalSites.KVKK, ExternalSites.INFO_ACCESS,
            ExternalSites.EVENTS, ExternalSites.HALL, ExternalSites.ADOPT, ExternalSites.ZONING_STATUS, ExternalSites.JOBS,
            ExternalSites.LIBRARY, ExternalSites.EVENTS_CALENDAR, ExternalSites.PROJECTS, ExternalSites.CITY_GUIDE,
            ExternalSites.HALL_BOOKING, ExternalSites.REPORTS, ExternalSites.BUILDING_PERMIT, ExternalSites.DRILLING, ExternalSites.SOIL_REPORT, ExternalSites.BANK_ACCOUNTS, ExternalSites.FACEBOOK, ExternalSites.INSTAGRAM,
            ExternalSites.X, ExternalSites.YOUTUBE, "https://canli.belediye.gov.tr/vpos/debt-inquiry/ornek",
        ).forEach { assertTrue(ExternalSites.isAllowed(it), it) }
    }

    @Test
    fun onlyTheMunicipalitysOwnSocialAccountsOpen() {
        assertFalse(ExternalSites.isAllowed("https://www.facebook.com/baska-bir-hesap/"))
        assertFalse(ExternalSites.isAllowed("https://www.youtube.com/watch?v=x"))
    }

    @Test
    fun greenSubtitlesAndGreyNotesMeetWcagAa() {
        listOf(Color.White, KestelWebColors.Page).forEach { background ->
            listOf(KestelWebColors.Teal, KestelWebColors.Main, Color(0xFF56616C), Color(0xFF4A5560)).forEach {
                assertTrue(contrastRatio(it, background) >= 4.5, "$it on $background")
            }
        }
    }

    // ---- search, assembly areas ----

    @Test
    fun searchWorksWithoutTurkishLetters() {
        assertTrue(SearchText.matches("İhale İlanları", "ihale ilan"))
        assertTrue(SearchText.matches("Muhtarlıklar", "MUHTARLIK"))
        assertTrue(SearchText.matches("Şehitlerimiz", "sehit"))
        assertTrue(SearchText.matches("Kestel Müftülüğü", "müftülük"))
        assertTrue(SearchText.matches("Kestel Kaymakamlığı", "kaymakamlık"))
        assertFalse(SearchText.matches("Müdürlükler", "muhtar"))
        assertFalse(SearchText.matches("Müdürlükler", "  "))
    }

    @Test
    fun assemblyCoordinatesAreReadOnlyWhenTheyLieAroundKestel() {
        val head = listOf("S.NU", "ADI", "İLÇE", "MAHALLE", "ENLEM", "BOYLAM", "SU")
        val ok = AssemblyPoint.of(head, listOf("1", "ŞEHİTLER PARKI", "KESTEL", "AHMETVEFİKPAŞA", "40.193.357", "29.208.584", "VAR"))
        assertEquals(40.193357, ok.lat)
        assertEquals(29.208584, ok.lng)
        assertEquals("ŞEHİTLER PARKI", ok.name)
        assertEquals(listOf("SU" to "VAR"), ok.details)
        val bad = AssemblyPoint.of(head, listOf("1", "PARK", "KESTEL", "KALE", "29.208.584", "40.193.357", "VAR"))
        assertEquals(null, bad.lat)
        assertEquals("29.208.584", bad.details.first().second, "an unreadable value is shown as published")
    }

    @Test
    fun sitePagesOpenInTheAppAndFormsAndDocumentsDoNot() {
        val site = "https://www.kestel.bel.tr"
        assertEquals(Routes.DIRECTORATES, Routes.forUrl("$site/mudurlukler"))
        assertEquals(Routes.AFAD, Routes.forUrl("$site/sayfa/afad"))
        assertEquals(Routes.PHARMACIES, Routes.forUrl(ExternalSites.PHARMACIES))
        assertEquals(Routes.TOURISM_MAP, Routes.forUrl(ExternalSites.TOURISM_MAP))
        assertEquals(Routes.CITY_MAP, Routes.forUrl(ExternalSites.CITY_GUIDE))
        assertEquals(Routes.news(NewsTab.TENDERS), Routes.forUrl("$site/ihale-kategorileri"))
        for (route in listOf(Routes.LIBRARY, Routes.EVENTS, Routes.ANIMALS)) assertEquals(WebTab.SERVICES, Routes.tabOf(route))
        assertEquals(WebTab.SERVICES, Routes.tabOf(Routes.PAGE, "https://sahiplen.kestel.bel.tr/tr/bilgilendirmeler/ornek"))
        assertEquals(listOf(Routes.LIBRARY, Routes.EVENTS, Routes.PROJECTS, Routes.ANIMALS), listOf(ExternalSites.LIBRARY, ExternalSites.EVENTS, ExternalSites.PROJECTS, ExternalSites.ADOPT).map { Routes.forUrl(it) })
        listOf(ExternalSites.LIBRARY_RULES, "https://kesteledeger.com/tr/etkinlik/x", "https://kesteledeger.com/tr/proje/x", "https://sahiplen.kestel.bel.tr/tr/urun-detay/x").forEach { assertTrue(Routes.forUrl(it)!!.startsWith("w/page?"), it) }
        assertTrue(Routes.forUrl("$site/meclisuyeleri", "Meclis Üyeleri")!!.startsWith("w/page?url=https%3A%2F%2Fwww.kestel.bel.tr%2Fmeclisuyeleri&title=Meclis"))
        listOf("$site/", "$site/iletisim", "$site/bilgiedinme", "$site/upload/x.pdf", ExternalSites.LIBRARY_BOOKING, ExternalSites.LIBRARY_ACCOUNT, ExternalSites.ADOPT_CONTACT, "https://kesteledeger.com/tr/iletisim")
            .forEach { assertEquals(null, Routes.forUrl(it), it) }
    }

    @Test
    fun noOfficialLogoIsUsedWithoutPermission() {
        // K-183: flips to true only after the municipality's written permission; the placeholder monogram is used.
        assertFalse(BrandAssets.OFFICIAL_LOGO_ALLOWED)
    }

    /** "aksu" shows the village before its headman and its sights (K-234). */
    @Test
    fun theNameAskedForComesFirst() = assertEquals(
        listOf("Aksu", "Aksu Köprüsü", "Köprü, Aksu"),
        listOf("Köprü, Aksu", "Aksu Köprüsü", "Aksu").sortedBy { SearchText.rank(it, " AKSU ") },
    )
}
