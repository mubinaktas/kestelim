package app.kestelim.screens

import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.unit.Density
import app.kestelim.a11y.A11yHost
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import androidx.compose.material3.Scaffold
import app.kestelim.web.ui.WebBottomBar
import app.kestelim.web.ui.WebScaffold
import app.kestelim.web.ui.WebSearchScreen
import app.kestelim.web.ui.WebSplash
import app.kestelim.web.ui.WebTab
import app.kestelim.web.ui.WebTopBar
import app.kestelim.web.request.InAppBrowserSubmitter
import app.kestelim.web.source.WebFixtures
import app.kestelim.web.source.WebParsers
import app.kestelim.web.ui.ArticleScreen
import app.kestelim.web.ui.AssemblyAreasScreen
import app.kestelim.web.ui.FaqScreen
import app.kestelim.web.ui.InAppBrowser
import app.kestelim.web.ui.KestelWebTheme
import app.kestelim.web.ui.LinkList
import app.kestelim.web.ui.LocalInAppBrowser
import app.kestelim.web.ui.MukhtarsScreen
import app.kestelim.web.ui.NewsAndAnnouncementsScreen
import app.kestelim.web.ui.NewsList
import app.kestelim.web.ui.PhoneDirectoryScreen
import app.kestelim.web.ui.RequestScreen
import app.kestelim.web.ui.WebContactScreen
import app.kestelim.web.ui.WebContentViewModel
import app.kestelim.web.ui.WebHomeScreen
import app.kestelim.web.ui.WebMunicipalityScreen
import app.kestelim.web.ui.WebServicesScreen
import java.io.File
import kotlin.test.Test
import kotlinx.coroutines.runBlocking
import org.jetbrains.skia.EncodedImageFormat

/**
 * Draws the website-derived screens headlessly to 1080x2340 PNG files (no emulator needed), fed by the saved sample
 * HTML of the real pages. Runs only via `scripts/ekranlari-uret.sh` (sets KESTELIM_SCREENSHOTS=1); a normal test
 * run skips it. The index file lists the kestel.bel.tr page each screen corresponds to.
 */
@OptIn(ExperimentalComposeUiApi::class)
class ScreenshotsTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val at = clock.now().toEpochMilliseconds()
    private val site = "https://www.kestel.bel.tr"

    private fun <T> vm(value: T) = WebContentViewModel(clock) { CachedResult(value, clock.now(), null) }

    private class Shot(val file: String, val title: String, val sitePage: String, val content: @Composable () -> Unit)

    @Test
    fun render() {
        if (System.getenv("KESTELIM_SCREENSHOTS") != "1") return
        // No network in the headless render: news pictures are drawn placeholders (K-185).
        val news = vm(WebParsers.news(WebFixtures.NEWS, "$site/haberler", at).map { it.copy(imageUrl = null) })
        val ann = vm(WebParsers.titledCards(WebFixtures.ANN, "$site/duyurular", at))
        val plans = vm(WebParsers.titledCards(WebFixtures.PLANS, "$site/imarplanlari", at))
        val tenders = vm(WebParsers.linkList(WebFixtures.DIR, "$site/ihale-kategorileri", at))
        val dirs = vm(WebParsers.linkList(WebFixtures.DIR, "$site/mudurlukler", at))
        val muh = vm(WebParsers.mukhtars(WebFixtures.MUH, "$site/muhtarliklar", at))
        val tel = vm(WebParsers.phoneDirectory(WebFixtures.TEL, "$site/sayfa/telefon-rehberi", at))
        val faq = vm(WebParsers.faq(WebFixtures.FAQ, "$site/sss", at))
        val afad = vm(WebParsers.table(WebFixtures.AFAD, "$site/sayfa/afad", at)!!)
        val submitter = InAppBrowserSubmitter(InAppBrowser { true })
        val m = androidx.compose.ui.Modifier
        @Composable fun Tab(tab: WebTab, body: @Composable (androidx.compose.foundation.layout.PaddingValues) -> Unit) = Scaffold(
            topBar = { WebTopBar(onMenu = {}, onSearch = {}) },
            bottomBar = { WebBottomBar(tab.route) {} },
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0),
            content = body,
        )
        val shots = listOf(
            Shot("00-acilis", "Açılış (splash)", "$site/ (renk ve marka alanı)", { WebSplash() }),
            Shot("01-ana-sayfa", "Ana Sayfa", "$site/", { Tab(WebTab.HOME) { WebHomeScreen(news, ann, onOpen = {}, modifier = m.padding(it)) } }),
            Shot("02-hizmetler-menu", "Hizmetler (menü)", "$site/ (Hızlı Menü, alt menü)", { Tab(WebTab.SERVICES) { WebServicesScreen({}, m.padding(it)) } }),
            Shot("03-belediyemiz-menu", "Belediyemiz (menü)", "$site/sayfa/kurumsal-yapi", { Tab(WebTab.MUNICIPALITY) { WebMunicipalityScreen({}, m.padding(it)) } }),
            Shot("04-haberler", "Haberler listesi", "$site/haberler", { Tab(WebTab.NEWS) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, m.padding(it)) } }),
            Shot("05-duyurular", "Duyurular listesi", "$site/duyurular", { WebScaffold("Duyurular", {}) { LinkList(ann, m.padding(it), announcementStyle = true) } }),
            Shot("06-mudurlukler", "Müdürlükler", "$site/mudurlukler", { WebScaffold("Müdürlükler", {}) { LinkList(dirs, m.padding(it)) } }),
            Shot("07-muhtarliklar", "Muhtarlıklar", "$site/muhtarliklar", { WebScaffold("Muhtarlıklar", {}) { MukhtarsScreen(muh, m.padding(it)) } }),
            Shot("08-telefon-rehberi", "Telefon Rehberi", "$site/sayfa/telefon-rehberi", { WebScaffold("Telefon Rehberi", {}) { PhoneDirectoryScreen(tel, m.padding(it)) } }),
            Shot("09-istek-oneri", "İstek ve Öneri", "$site/istekveoneri", { WebScaffold("İstek ve Öneri", {}) { RequestScreen(submitter, m.padding(it)) } }),
            Shot("10-sss", "Sıkça Sorulan Sorular", "$site/sss", { WebScaffold("Sıkça Sorulan Sorular", {}) { FaqScreen(faq, m.padding(it)) } }),
            Shot("11-afad-toplanma-alanlari", "AFAD Toplanma Alanları", "$site/sayfa/afad", { WebScaffold("AFAD Acil Toplanma Alanları", {}) { AssemblyAreasScreen(afad, m.padding(it)) } }),
            Shot("12-iletisim", "İletişim", "$site/iletisim", { Tab(WebTab.CONTACT) { WebContactScreen({}, m.padding(it)) } }),
            Shot("14-haber-ayrinti", "Haber ayrıntısı", "$site/haberler/<haber>", { WebScaffold("Haberler", {}) { ArticleScreen(vm(WebParsers.article(WebFixtures.NEWS_PAGE, site, at)!!.copy(imageUrl = null, gallery = emptyList())), site, m.padding(it)) } }),
            Shot("15-duyuru-ayrinti", "Duyuru ayrıntısı", "$site/duyurular/<duyuru>", { WebScaffold("Duyurular", {}) { ArticleScreen(vm(WebParsers.article(WebFixtures.ANN_PAGE, site, at)!!.copy(imageUrl = null)), site, m.padding(it)) } }),
            Shot("13-arama", "Arama (sitenin kendi araması)", "$site/arama?keyword=… (üst çubuktaki arama)", { WebSearchScreen({ ApiResult.Success(WebParsers.searchHits(WebFixtures.SEARCH, "$site/arama", at)) }, onBack = {}, initialQuery = "kestel", debounceMs = 0) }),
        )
        val out = File("../docs/ekran-goruntuleri").also { it.mkdirs() }
        val index = StringBuilder(
            "# Ekran görüntüleri (başsız çizim)\n\n" +
                "Bu PNG'ler Android emülatörü olmadan, Compose'un JVM'de Skia ile çizdiği 1080x2340 görüntülerdir (`scripts/ekranlari-uret.sh`). " +
                "Yazı tipi cihazdakinden farklı olabilir; asıl amaç düzeni siteyle karşılaştırmaktır. Veri, gerçek sayfalardan kısaltılmış örnek HTML'den okunur " +
                "(kişi/telefon sitede nasılsa öyle). Haber görselleri çevrimdışı çizimde yüklenemediği için çizilmiş yer tutucu görünür (cihazda site görseli yüklenir).\n\n" +
                "| Görüntü | Ekran | Karşılık gelen kestel.bel.tr sayfası |\n|---|---|---|\n",
        )
        for (s in shots) {
            val scene = ImageComposeScene(width = 1080, height = 2340, density = Density(2.75f)) {
                A11yHost(1f) {
                    KestelWebTheme(darkTheme = false) {
                        CompositionLocalProvider(LocalInAppBrowser provides InAppBrowser { true }) { s.content() }
                    }
                }
            }
            try {
                runBlocking { repeat(3) { scene.render(it * 100_000_000L) } }
                val bytes = scene.render(400_000_000L).encodeToData(EncodedImageFormat.PNG)!!.bytes
                File(out, s.file + ".png").writeBytes(bytes)
            } finally {
                scene.close()
            }
            index.append("| ${s.file}.png | ${s.title} | ${s.sitePage} |\n")
        }
        index.append("\nNöbetçi eczaneler, nöbetçi zabıta ve imar planı ayrıntıları uygulamada kendi ekranı olmayan sayfalardır; uygulama içi tarayıcıda sitenin kendi sayfasını açar (K-181), bu yüzden görüntüsü yoktur.\n")
        File(out, "INDEX.md").writeText(index.toString())
    }
}

