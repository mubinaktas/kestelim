package app.kestelim.screens

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.unit.Density
import app.kestelim.a11y.A11yHost
import app.kestelim.data.cache.CachedResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import app.kestelim.web.request.InAppBrowserSubmitter
import app.kestelim.web.source.Article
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
import app.kestelim.web.ui.NewsTab
import app.kestelim.web.ui.PhoneDirectoryScreen
import app.kestelim.web.ui.RequestScreen
import app.kestelim.web.ui.WebContactScreen
import app.kestelim.web.ui.WebContentViewModel
import app.kestelim.web.ui.WebDrawer
import app.kestelim.web.ui.WebFrame
import app.kestelim.web.ui.WebHomeScreen
import app.kestelim.web.ui.WebMunicipalityScreen
import app.kestelim.web.ui.WebSearchScreen
import app.kestelim.web.ui.WebServicesScreen
import app.kestelim.web.ui.WebSplash
import app.kestelim.web.ui.WebTab
import java.io.File
import kotlin.test.Test
import org.jetbrains.skia.EncodedImageFormat

/** The page sources a set of screenshots is drawn from. */
internal class ShotPages(
    val news: String, val announcements: String, val plans: String, val tenders: String, val directorates: String,
    val mukhtars: String, val phones: String, val faq: String, val assembly: String,
    val newsDetail: String, val announcementDetail: String,
    /** Where a picture address is read from; null draws the placeholder. */
    val image: (String?) -> String?,
)

internal class Shot(val file: String, val title: String, val sitePage: String, val content: @Composable () -> Unit)

private const val SITE = "https://www.kestel.bel.tr"

internal fun webShots(p: ShotPages): List<Shot> {
    val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    val at = clock.now().toEpochMilliseconds()
    fun <T> vm(value: T) = WebContentViewModel(clock) { CachedResult(value, clock.now(), null) }
    fun article(html: String, url: String): Article = WebParsers.article(html, url, at)!!.let { it.copy(imageUrl = p.image(it.imageUrl)) }
    val news = vm(WebParsers.news(p.news, "$SITE/haberler", at).map { it.copy(imageUrl = p.image(it.imageUrl)) })
    val ann = vm(WebParsers.titledCards(p.announcements, "$SITE/duyurular", at))
    val plans = vm(WebParsers.titledCards(p.plans, "$SITE/imarplanlari", at))
    val tenders = vm(WebParsers.linkList(p.tenders, "$SITE/ihale-kategorileri", at))
    val dirs = vm(WebParsers.linkList(p.directorates, "$SITE/mudurlukler", at))
    val muh = vm(WebParsers.mukhtars(p.mukhtars, "$SITE/muhtarliklar", at).map { it.copy(photoUrl = p.image(it.photoUrl)) })
    val tel = vm(WebParsers.phoneDirectory(p.phones, "$SITE/sayfa/telefon-rehberi", at))
    val faq = vm(WebParsers.faq(p.faq, "$SITE/sss", at))
    val afad = vm(WebParsers.table(p.assembly, "$SITE/sayfa/afad", at)!!)
    val newsDetail = vm(article(p.newsDetail, "$SITE/haberler/ornek"))
    val annDetail = vm(article(p.announcementDetail, "$SITE/duyurular/ornek"))
    fun shot(file: String, title: String, page: String, tab: WebTab?, body: @Composable (androidx.compose.ui.Modifier) -> Unit) =
        Shot(file, title, page) { WebFrame(tab, body = body) }
    return listOf(
        Shot("00-acilis", "Açılış (splash)", "$SITE/ (renk ve marka alanı)") { WebSplash() },
        shot("01-ana-sayfa", "Ana Sayfa", "$SITE/", WebTab.HOME) { WebHomeScreen(news, ann, onOpen = {}, modifier = it) },
        shot("02-hizmetler-menu", "Hizmetler (menü)", "$SITE/ (alt menü)", WebTab.SERVICES) { WebServicesScreen({}, it) },
        shot("03-belediyemiz-menu", "Belediyemiz (menü)", "$SITE/sayfa/kurumsal-yapi", WebTab.MUNICIPALITY) { WebMunicipalityScreen({}, it) },
        shot("04-haberler", "Haberler listesi", "$SITE/haberler", WebTab.NEWS) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it) },
        shot("05-duyurular", "Duyurular listesi", "$SITE/duyurular", WebTab.NEWS) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, initial = NewsTab.ANNOUNCEMENTS) },
        shot("06-mudurlukler", "Müdürlükler", "$SITE/mudurlukler", WebTab.MUNICIPALITY) { LinkList(dirs, "$SITE/mudurlukler", it, title = "Müdürlükler") },
        shot("07-muhtarliklar", "Muhtarlıklar", "$SITE/muhtarliklar", WebTab.MUNICIPALITY) { MukhtarsScreen(muh, "Muhtarlıklar", it) },
        shot("08-telefon-rehberi", "Telefon Rehberi", "$SITE/sayfa/telefon-rehberi", WebTab.SERVICES) { PhoneDirectoryScreen(tel, "Telefon Rehberi", it) },
        shot("09-istek-oneri", "İstek ve Öneri", "$SITE/istekveoneri", WebTab.SERVICES) { RequestScreen(InAppBrowserSubmitter { true }, it) },
        shot("10-sss", "Sıkça Sorulan Sorular", "$SITE/sss", WebTab.SERVICES) { FaqScreen(faq, "Sıkça Sorulan Sorular", it) },
        shot("11-afad-toplanma-alanlari", "AFAD Toplanma Alanları", "$SITE/sayfa/afad", WebTab.SERVICES) { AssemblyAreasScreen(afad, "AFAD Acil Toplanma Alanları", it) },
        shot("12-iletisim", "İletişim", "$SITE/iletisim", WebTab.CONTACT) { WebContactScreen(it) },
        shot("13-arama", "Arama", "$SITE/ (site içi arama)", null) { WebSearchScreen(news, ann, onOpenRoute = {}, modifier = it, initialQuery = "imar") },
        shot("14-haber-ayrinti", "Haber ayrıntısı", "$SITE/haberler/…", WebTab.NEWS) { ArticleScreen(newsDetail, "$SITE/haberler/ornek", "Haber", "20 Aralık 2026", it) },
        shot("15-duyuru-ayrinti", "Duyuru ayrıntısı", "$SITE/duyurular/…", WebTab.NEWS) { ArticleScreen(annDetail, "$SITE/duyurular/ornek", "Duyuru", "24 Kasım 2026", it) },
        shot("16-imar-planlari", "İmar planları", "$SITE/imarplanlari", WebTab.NEWS) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, initial = NewsTab.PLANS) },
        Shot("17-yan-menu", "Yan menü", "$SITE/ (ana menü)") { WebDrawer(onOpen = {}) },
    )
}

@OptIn(ExperimentalComposeUiApi::class)
internal fun drawShot(shot: Shot, file: File, height: Int = 2340, fontScale: Float = 1f, waitMs: Long = 0) {
    val scene = ImageComposeScene(width = 1080, height = height, density = Density(2.75f)) {
        A11yHost(fontScale) {
            KestelWebTheme(darkTheme = false) {
                CompositionLocalProvider(LocalInAppBrowser provides InAppBrowser { true }) { shot.content() }
            }
        }
    }
    try {
        repeat(4) {
            scene.render(it * 100_000_000L)
            if (waitMs > 0) Thread.sleep(waitMs / 4)
        }
        file.writeBytes(scene.render(900_000_000L).encodeToData(EncodedImageFormat.PNG)!!.bytes)
    } finally {
        scene.close()
    }
}

/**
 * Draws the website-derived screens headlessly to 1080x2340 PNG files (no emulator needed), fed by the saved sample
 * HTML of the real pages. Runs only via `scripts/ekranlari-uret.sh` (sets KESTELIM_SCREENSHOTS=1); a normal test
 * run skips it. The index file lists the kestel.bel.tr page each screen corresponds to.
 */
class ScreenshotsTest {
    @Test
    fun render() {
        if (System.getenv("KESTELIM_SCREENSHOTS") != "1") return
        // The municipality's photos are not ours to commit (K-183): pictures are the app's own drawn placeholder.
        val shots = webShots(
            with(WebFixtures) { ShotPages(NEWS, ANN, PLANS, DIR, DIR, MUH, TEL, FAQ, AFAD, NEWS_DETAIL, ANN_DETAIL, image = { null }) },
        )
        val out = File("../docs/ekran-goruntuleri").also { it.mkdirs() }
        val index = StringBuilder(
            "# Ekran görüntüleri (başsız çizim)\n\n" +
                "Bu PNG'ler Android emülatörü olmadan, Compose'un JVM'de Skia ile çizdiği 1080x2340 görüntülerdir (`scripts/ekranlari-uret.sh`). " +
                "Veri, gerçek sayfalardan kısaltılmış örnek HTML'den okunur; muhtar adları ve telefonları yer tutucudur. " +
                "Belediyenin fotoğrafları depoya konmaz (K-183): görüntülerde uygulamanın kendi çizimi görünür, cihazda sitenin görseli yüklenir.\n\n" +
                "| Görüntü | Ekran | Karşılık gelen kestel.bel.tr sayfası |\n|---|---|---|\n",
        )
        for (s in shots) {
            drawShot(s, File(out, s.file + ".png"))
            index.append("| ${s.file}.png | ${s.title} | ${s.sitePage} |\n")
        }
        index.append("\nNöbetçi eczaneler, nöbetçi zabıta ve müdürlük/ihale ayrıntıları uygulama içi tarayıcıda belediyenin kendi sayfasını açar (K-181), bu yüzden görüntüsü yoktur.\n")
        File(out, "INDEX.md").writeText(index.toString())
    }
}
