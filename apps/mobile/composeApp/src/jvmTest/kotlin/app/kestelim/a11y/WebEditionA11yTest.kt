package app.kestelim.a11y

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.cache.CachedResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import app.kestelim.web.request.InAppBrowserSubmitter
import app.kestelim.web.source.FaqItem
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.WebFixtures
import app.kestelim.screens.ShotPages
import app.kestelim.screens.webShots
import app.kestelim.web.ui.FaqScreen
import app.kestelim.web.ui.KestelWebTheme
import app.kestelim.web.ui.LocalInAppBrowser
import app.kestelim.web.ui.NewsList
import app.kestelim.web.ui.PhoneDirectoryScreen
import app.kestelim.web.ui.RequestScreen
import app.kestelim.web.ui.WebContactScreen
import app.kestelim.web.ui.WebContentViewModel
import app.kestelim.web.ui.WebServicesScreen
import kotlin.test.Test

/** Accessibility audit (K-095 method) for the website-derived screens, at 100 % and 200 % text (K-180). */
@OptIn(ExperimentalTestApi::class)
class WebEditionA11yTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val at = clock.now().toEpochMilliseconds()
    private val src = "https://www.kestel.bel.tr/x"

    private fun <T> vm(value: T) = WebContentViewModel(clock) { CachedResult(value, clock.now(), null) }

    private fun run(content: @androidx.compose.runtime.Composable () -> Unit) {
        for (scale in listOf(1f, 2f)) runComposeUiTest {
            setContent {
                A11yHost(scale) {
                    KestelWebTheme(darkTheme = false) {
                        CompositionLocalProvider(LocalInAppBrowser provides app.kestelim.web.ui.InAppBrowser { true }) { content() }
                    }
                }
            }
            waitForIdle()
            assertAccessible(density)
        }
    }

    @Test
    fun requestScreen() = run { RequestScreen(InAppBrowserSubmitter { true }) }

    @Test
    fun introduction() = shots("26")

    @Test
    fun servicesMenu() = run { WebServicesScreen(go = {}) }

    @Test
    fun contact() = run { WebContactScreen({}) }

    @Test
    fun newsList() = run {
        NewsList(vm(listOf(NewsItem("Örnek haber başlığı", "Kısa özet.", "https://www.kestel.bel.tr/haberler/ornek", null, "20 Aralık 2026", src, at))))
    }

    @Test
    fun phoneDirectory() = run {
        PhoneDirectoryScreen(vm(listOf(PhoneEntry("Bursa Valiliği", listOf("0224 225 19 00", "0224 222 60 00"), src, at))), "Telefon Rehberi")
    }

    @Test
    fun faq() = run { FaqScreen(vm(listOf(FaqItem("Nikah işlemleri?", "Belgeler: …", src, at))), "SSS") }

    private val pictures = (1..5).map { "https://www.kestel.bel.tr/upload/$it.webp" }

    @Test
    fun pictureViewer() = run { app.kestelim.web.ui.ImageViewer(pictures, start = 2, onClose = {}) }

    @Test
    fun galleryOfANewsItem() = run {
        val page = app.kestelim.web.source.SitePageParser.parse(WebFixtures.NEWS_DETAIL, src, at)!!.copy(images = pictures)
        app.kestelim.web.ui.SitePageScreen(vm(page), src, "Haber", article = true)
    }

    // Every screen of the screenshot set, inside the header and bottom tabs: about 30 checks, so one test per group.
    private fun shots(vararg numbers: String) = webShots(
        with(WebFixtures) { ShotPages(NEWS, ANN, PLANS, TENDERS, DIR, MUH, TEL, FAQ, AFAD, NEWS_DETAIL, ANN_DETAIL, PEOPLE, DECISIONS, PLACES, PLACE, DOCUMENTS, SEARCH, MAYOR, HALLS, ORG_CHART, VIDEOS, image = { null }) },
    ).filter { it.file.take(2) in numbers }.forEach { shot -> run { shot.content() } }

    @Test
    fun mayorAndHalls() = shots("27", "28")

    @Test
    fun orgChartAndVideos() = shots("29", "30")

    @Test
    fun menuSearchAndNewMarks() = shots("31", "32", "33")

    @Test
    fun libraryEventsAndAnimals() = shots("34", "35", "36", "37", "38", "39")

    @Test
    fun homeAndMenus() = shots("01", "02", "03", "12", "13", "24")

    @Test
    fun lists() = shots("04", "05", "06", "07", "08", "16")

    @Test
    fun readingAndForms() = shots("09", "10", "11", "14", "15")

    @Test
    fun sitePages() = shots("18", "19", "20", "21", "22", "23")

    @Test
    fun pharmaciesMartyrsAndGallery() = shots("40", "41", "42", "43", "44", "45")

    @Test
    fun weatherAndEmergencyLines() = shots("46", "47", "48", "49", "50")
}
