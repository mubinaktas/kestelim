package app.kestelim.a11y

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.cache.CachedResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import app.kestelim.web.request.InAppBrowserSubmitter
import app.kestelim.web.source.Article
import app.kestelim.web.source.Attachment
import app.kestelim.web.ui.ArticleScreen
import app.kestelim.web.source.FaqItem
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.PhoneEntry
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
    fun servicesMenu() = run { WebServicesScreen(go = {}) }

    @Test
    fun contact() = run { WebContactScreen(go = {}) }

    @Test
    fun newsList() = run {
        NewsList(vm(listOf(NewsItem("Örnek haber başlığı", "Kısa özet.", "https://www.kestel.bel.tr/haberler/ornek", null, "20 Aralık 2026", src, at))))
    }

    @Test
    fun phoneDirectory() = run {
        PhoneDirectoryScreen(vm(listOf(PhoneEntry("Bursa Valiliği", listOf("0224 225 19 00", "0224 222 60 00"), src, at))))
    }

    @Test
    fun articlePage() = run {
        ArticleScreen(
            vm(Article("Örnek başlık", listOf("Örnek paragraf."), null, emptyList(), listOf(Attachment("Ek belge", src)), src, at)),
            src,
        )
    }

    @Test
    fun faq() = run { FaqScreen(vm(listOf(FaqItem("Nikah işlemleri?", "Belgeler: …", src, at)))) }
}
