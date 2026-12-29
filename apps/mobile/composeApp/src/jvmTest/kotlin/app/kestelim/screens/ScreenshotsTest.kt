package app.kestelim.screens

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.unit.Density
import app.kestelim.a11y.A11yHost
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.ui.ReportScreen
import app.kestelim.web.ui.ReportViewModel
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.NewsAlerts
import app.kestelim.web.source.NoAlertScheduler
import app.kestelim.web.source.ServicePages
import app.kestelim.web.source.SitePage
import app.kestelim.web.source.SitePageParser
import app.kestelim.web.source.SpecialPages
import app.kestelim.web.source.WebFixtures
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.source.WebParsers
import app.kestelim.web.ui.AboutScreen
import app.kestelim.web.ui.AnimalsScreen
import app.kestelim.web.ui.ProjectsScreen
import app.kestelim.web.ui.AssemblyAreasScreen
import app.kestelim.web.ui.BookCard
import app.kestelim.web.ui.EventsScreen
import app.kestelim.web.ui.FaqScreen
import app.kestelim.web.ui.HallCalendarScreen
import app.kestelim.web.ui.ImageViewer
import app.kestelim.web.ui.InAppBrowser
import app.kestelim.web.ui.KestelWebTheme
import app.kestelim.web.ui.LibraryScreen
import app.kestelim.web.ui.LinkList
import app.kestelim.web.ui.LocalInAppBrowser
import app.kestelim.web.ui.LocalNewItems
import app.kestelim.web.ui.MayorScreen
import app.kestelim.web.ui.MukhtarsScreen
import app.kestelim.web.ui.NewsAndAnnouncementsScreen
import app.kestelim.web.ui.NewsTab
import app.kestelim.web.ui.OrgChartScreen
import app.kestelim.web.ui.PhoneDirectoryScreen
import app.kestelim.web.ui.SearchQuickMenu
import app.kestelim.web.ui.SearchState
import app.kestelim.web.ui.SitePageScreen
import app.kestelim.web.ui.VideosScreen
import app.kestelim.web.ui.WebContactScreen
import app.kestelim.web.ui.WebContentViewModel
import app.kestelim.web.ui.WebDrawer
import app.kestelim.web.ui.WebFrame
import app.kestelim.web.ui.WebHomeScreen
import app.kestelim.web.ui.WebMunicipalityScreen
import app.kestelim.web.ui.WebSearchScreen
import app.kestelim.web.ui.WebSearchViewModel
import app.kestelim.web.ui.WebServicesScreen
import app.kestelim.web.ui.OPENING_MS
import app.kestelim.web.ui.OpeningScene
import app.kestelim.web.ui.WebTab
import app.kestelim.web.ui.menuEntries
import java.io.File
import javax.swing.SwingUtilities
import kotlin.test.Test
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.datetime.LocalDate
import org.jetbrains.skia.EncodedImageFormat

/** The page sources a set of screenshots is drawn from. */
internal class ShotPages(
    val news: String, val announcements: String, val plans: String, val tenders: String, val directorates: String,
    val mukhtars: String, val phones: String, val faq: String, val assembly: String,
    val newsDetail: String, val announcementDetail: String,
    val people: String, val decisions: String, val places: String, val place: String, val documents: String, val search: String,
    val mayor: String, val halls: String, val orgChart: String, val videos: String,
    val events: String = WebFixtures.EVENTS, val animals: String = WebFixtures.ANIMALS, val books: String = WebFixtures.BOOKS, val book: String = WebFixtures.BOOK_PAGE,
    /** Where a picture address is read from; null draws the placeholder. */
    val image: (String?) -> String?,
)

internal class Shot(val file: String, val title: String, val sitePage: String, val content: @Composable () -> Unit)

private const val SITE = "https://www.kestel.bel.tr"

internal fun webShots(p: ShotPages): List<Shot> {
    val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    val at = clock.now().toEpochMilliseconds()
    fun <T> vm(value: T) = WebContentViewModel(clock) { CachedResult(value, clock.now(), null) }
    fun page(html: String, url: String): SitePage = SitePageParser.parse(html, url, at)!!.let { s ->
        s.copy(
            images = s.images.mapNotNull(p.image),
            people = s.people.map { it.copy(photoUrl = p.image(it.photoUrl)) },
            places = s.places.map { it.copy(imageUrl = p.image(it.imageUrl)) },
        )
    }
    val news = vm(WebParsers.news(p.news, "$SITE/haberler", at).map { it.copy(imageUrl = p.image(it.imageUrl)) })
    val ann = vm(WebParsers.titledCards(p.announcements, "$SITE/duyurular", at))
    val plans = vm(WebParsers.titledCards(p.plans, "$SITE/imarplanlari", at))
    val tenders = vm(page(p.tenders, "$SITE/ihale-kategorileri"))
    val dirs = vm(WebParsers.linkList(p.directorates, "$SITE/mudurlukler", at))
    val muh = vm(WebParsers.mukhtars(p.mukhtars, "$SITE/muhtarliklar", at).map { it.copy(photoUrl = p.image(it.photoUrl)) })
    val tel = vm(WebParsers.phoneDirectory(p.phones, "$SITE/sayfa/telefon-rehberi", at))
    val faq = vm(WebParsers.faq(p.faq, "$SITE/sss", at))
    val afad = vm(WebParsers.table(p.assembly, "$SITE/sayfa/afad", at)!!)
    val newsDetail = vm(page(p.newsDetail, "$SITE/haberler/ornek"))
    val pictures = page(p.newsDetail, "$SITE/haberler/ornek").images
    val annDetail = vm(page(p.announcementDetail, "$SITE/duyurular/ornek"))
    val hits = WebParsers.searchHits(p.search).map { it.copy(imageUrl = p.image(it.imageUrl)) }
    val search = WebSearchViewModel(SearchState("park", hits = hits)) { ApiResult.Success(hits) }
    val searchMenu = WebSearchViewModel(SearchState("ihale", hits = hits)) { ApiResult.Success(hits) }
    val searchStart = WebSearchViewModel { ApiResult.Success(hits) }
    val people = vm(page(p.people, SITE))
    val decisions = vm(page(p.decisions, SITE))
    val places = vm(page(p.places, SITE))
    val place = vm(page(p.place, SITE))
    val documents = vm(page(p.documents, SITE))
    val mayor = vm(SpecialPages.mayor(p.mayor)!!.let { m -> m.copy(photoUrl = p.image(m.photoUrl), photos = m.photos.map { it.copy(thumbUrl = p.image(it.thumbUrl) ?: "") }) })
    val halls = vm(SpecialPages.halls(p.halls, LocalDate(2026, 12, 22))!!)
    val orgChart = vm(SpecialPages.orgChart(p.orgChart)!!)
    val videos = vm(SpecialPages.videos(p.videos))
    val events = vm(ServicePages.events(p.events).map { it.copy(imageUrl = p.image(it.imageUrl)) })
    val projects = vm(ServicePages.projects(WebFixtures.PROJECTS).map { it.copy(imageUrl = p.image(it.imageUrl)) })
    val care = vm(ServicePages.care(WebFixtures.CARE).map { it.copy(imageUrl = p.image(it.imageUrl)) })
    val animals = vm(ServicePages.animals(p.animals).map { it.copy(imageUrl = p.image(it.imageUrl)) })
    val books = ServicePages.books(p.books)!!
    val bookSearch = WebSearchViewModel(SearchState("örnek", hits = books)) { ApiResult.Success(books) }
    val evening = FakeClock(instant("2026-12-21T19:00:00Z"))
    // Every kind of sky, to see each drawn.
    val skies = listOf("partlycloudy_night", "clearsky_night", "cloudy", "fog", "rain", "snow", "sleet", "rainandthunder", "partlycloudy_day", "clearsky_day")
    val weather = app.kestelim.web.source.Weather((0..90).map { h -> app.kestelim.web.source.WeatherHour(instant("2026-12-21T19:00:00Z").toEpochMilliseconds() + h * 3_600_000L, 6.0 + (h * 7 % 9), skies[(h + h / 24) % skies.size], 0.0, 3.0) })
    fun shot(file: String, title: String, page: String, tab: WebTab?, body: @Composable (androidx.compose.ui.Modifier) -> Unit) =
        Shot(file, title, page) { WebFrame(tab, body = body) }
    return listOf(
        Shot("00-acilis", "Açılış (splash)", "$SITE/ (renk ve marka alanı)") { OpeningScene({ OPENING_MS }) },
        shot("01-ana-sayfa", "Ana Sayfa", "$SITE/", WebTab.HOME) { WebHomeScreen(news, ann, events, kotlinx.datetime.LocalDate(2026, 12, 21), onOpen = {}, modifier = it) { app.kestelim.web.ui.TodayStrip(vm(weather), vm(app.kestelim.web.source.DutyPharmacies.parse(WebFixtures.DUTY)!!), events, vm(app.kestelim.web.source.PrayerPage.parse(WebFixtures.PRAYERS, kotlinx.datetime.LocalDate(2026, 12, 21))!!), vm(app.kestelim.web.source.QuakeSource.parse(WebFixtures.QUAKES)!!), evening, {}) } },
        shot("02-hizmetler-menu", "Hizmetler (menü)", "$SITE/ (alt menü)", WebTab.SERVICES) { WebServicesScreen({}, it) },
        shot("03-belediyemiz-menu", "Belediyemiz (menü)", "$SITE/sayfa/kurumsal-yapi", WebTab.MUNICIPALITY) { WebMunicipalityScreen({}, it, app.kestelim.web.source.MayorProfile("Örnek Başkan", "Kestel Belediye Başkanı", null, emptyList(), emptyList(), emptyList())) },
        shot("04-haberler", "Haberler listesi", "$SITE/haberler", WebTab.HOME) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, events, kotlinx.datetime.LocalDate(2026, 12, 21)) },
        shot("05-duyurular", "Duyurular listesi", "$SITE/duyurular", WebTab.HOME) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, events, kotlinx.datetime.LocalDate(2026, 12, 21), initial = NewsTab.ANNOUNCEMENTS) },
        shot("06-mudurlukler", "Müdürlükler", "$SITE/mudurlukler", WebTab.MUNICIPALITY) { LinkList(dirs, "$SITE/mudurlukler", it, title = "Müdürlükler") },
        shot("07-muhtarliklar", "Muhtarlıklar", "$SITE/muhtarliklar", WebTab.MUNICIPALITY) { MukhtarsScreen(muh, "Muhtarlıklar", it) },
        shot("08-telefon-rehberi", "Telefon Rehberi", "$SITE/sayfa/telefon-rehberi", WebTab.SERVICES) { PhoneDirectoryScreen(tel, "Telefon Rehberi", it) },
        shot("09-istek-oneri", "İstek ve Şikâyet", "$SITE/istekveoneri", WebTab.SERVICES) { ReportScreen(ReportViewModel(), it, myPlace = "Vanimehmet") },
        shot("10-sss", "Sıkça Sorulan Sorular", "$SITE/sss", WebTab.SERVICES) { FaqScreen(faq, "Sıkça Sorulan Sorular", it) },
        shot("11-afad-toplanma-alanlari", "AFAD Toplanma Alanları", "$SITE/sayfa/afad", WebTab.SERVICES) { AssemblyAreasScreen(afad, "AFAD Acil Toplanma Alanları", it) },
        shot("12-iletisim", "İletişim", "$SITE/iletisim", WebTab.MUNICIPALITY) { WebContactScreen({}, it) },
        shot("13-arama", "Arama", "$SITE/arama?keyword=park", null) { WebSearchScreen(search, it) },
        shot("24-arama-hizli-menu", "Arama paneli", "$SITE/ (arama)", null) { WebSearchScreen(searchStart, it) { SearchQuickMenu() } },
        shot("14-haber-ayrinti", "Haber ayrıntısı", "$SITE/haberler/…", WebTab.HOME) { SitePageScreen(newsDetail, "$SITE/haberler/ornek", "Haber", it, article = true, dateText = "20 Aralık 2026") },
        shot("15-duyuru-ayrinti", "Duyuru ayrıntısı", "$SITE/duyurular/…", WebTab.HOME) { SitePageScreen(annDetail, "$SITE/duyurular/ornek", "Duyuru", it, article = true, dateText = "24 Kasım 2026") },
        shot("16-imar-planlari", "İmar planları", "$SITE/imarplanlari", WebTab.HOME) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, events, kotlinx.datetime.LocalDate(2026, 12, 21), initial = NewsTab.PLANS) },
        shot("18-meclis-uyeleri", "Meclis Üyeleri", "$SITE/meclisuyeleri", WebTab.MUNICIPALITY) { SitePageScreen(people, SITE, "Meclis Üyeleri", it) },
        shot("19-meclis-kararlari", "Meclis Kararları", "$SITE/mecliskararlari", WebTab.MUNICIPALITY) { SitePageScreen(decisions, SITE, "Meclis Kararları", it) },
        shot("20-kestel-rehberi", "Kestel Rehberi", "$SITE/tarihi-merkezler/…", WebTab.MUNICIPALITY) { SitePageScreen(places, SITE, "Kestel Rehberi", it) },
        shot("21-gezilecek-yer", "Gezilecek yer", "$SITE/tarihi-merkez/…", WebTab.MUNICIPALITY) { SitePageScreen(place, SITE, "Kestel Kalesi", it) },
        shot("22-stratejik-planlar", "Stratejik Planlar", "$SITE/sayfa/stratejik-planlar", WebTab.MUNICIPALITY) { SitePageScreen(documents, SITE, "Stratejik Planlar", it) },
        shot("23-ihaleler", "İhaleler", "$SITE/ihale-kategorileri", WebTab.HOME) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, events, kotlinx.datetime.LocalDate(2026, 12, 21), initial = NewsTab.TENDERS) },
        Shot("26-tanitim", "İlk açılış tanıtımı", "$SITE/ (hizmet başlıkları)") { app.kestelim.web.ui.IntroScreen(onDone = {}) },
        shot("27-baskan", "Başkan", "$SITE/ (Başkan)", WebTab.MUNICIPALITY) { MayorScreen(mayor, it) },
        shot("28-salon-takvimi", "Salon Rezervasyon", "$SITE/rezervasyon", WebTab.SERVICES) { HallCalendarScreen(halls, LocalDate(2026, 12, 22), "Salon Rezervasyon", it) },
        shot("29-organizasyon-semasi", "Organizasyon Şeması", "$SITE/organizasyonsemasi", WebTab.MUNICIPALITY) { OrgChartScreen(orgChart, "Organizasyon Şeması", it) },
        shot("30-kamu-spotu", "Kamu Spotu", "$SITE/videolar/kamu-spotu/1", WebTab.MUNICIPALITY) { VideosScreen(videos, SITE, "Kamu Spotu", it) },
        shot("31-arama-menude", "Menüde arama", "$SITE/ (arama)", null) { WebSearchScreen(searchMenu, it, menu = menuEntries {}) },
        shot("34-kutuphane", "Kütüphane", "kutuphane.kestel.bel.tr", WebTab.SERVICES) { LibraryScreen(bookSearch, { ApiResult.Success(ServicePages.copies(p.book)!!) }, it, use = { 73 }) },
        shot("35-kitap-rafta", "Kitap rafta mı?", "kutuphane.kestel.bel.tr", WebTab.SERVICES) { m -> androidx.compose.foundation.layout.Column(m) { BookCard(books.first(), { ApiResult.Success(ServicePages.copies(p.book)!!) }, startOpen = true) } },
        shot("36-etkinlikler", "Etkinlikler", "kesteledeger.com/tr/etkinlikler", WebTab.SERVICES) { EventsScreen(events, kotlinx.datetime.LocalDate(2026, 12, 21), it) },
        shot("37-sahiplen", "Sahiplen", "sahiplen.kestel.bel.tr", WebTab.SERVICES) { AnimalsScreen(animals, animals, care, it) },
        shot("38-bakim-yazilari", "Sahiplen", "sahiplen.kestel.bel.tr", WebTab.SERVICES) { AnimalsScreen(animals, animals, care, it, firstTab = 2) },
        shot("39-projeler", "Projeler", "kesteledeger.com/tr/projelerimiz", WebTab.SERVICES) { ProjectsScreen(projects, it) },
        shot("40-nobetci-eczane", "Nöbetçi Eczaneler", "$SITE/sayfa/nobetci-eczaneler (veri: Eczane Adresi)", WebTab.SERVICES) { app.kestelim.web.ui.PharmaciesScreen(vm(app.kestelim.web.source.DutyPharmacies.parse(WebFixtures.DUTY)!!), vm(emptyList<app.kestelim.web.source.DutyPharmacy>()), FakeClock(instant("2026-12-21T19:00:00Z")), it) },
        shot("41-randevu", "Randevu ve Rezervasyon", "$SITE/ (E-Portal)", WebTab.SERVICES) { app.kestelim.web.ui.BookingsScreen({}, {}, it) },
        shot("42-spor-tesisleri", "Spor Tesisleri", "www.kestelbelediyespor.com", WebTab.SERVICES) { app.kestelim.web.ui.SportsScreen(vm(app.kestelim.web.source.SportsPages.centres(WebFixtures.SPORTS)), it) },
        shot("43-turizm-haritasi", "Tarih ve Turizm Haritası", "$SITE/sayfa/kestel-tarih-ve-turizm-haritasi", WebTab.MUNICIPALITY) { app.kestelim.web.ui.TourismMapScreen(it) },
        shot("51-koy-sayfasi", "Köy sayfası (Aksu)", "K-221 kaynakları", WebTab.MUNICIPALITY) { app.kestelim.web.ui.PlaceScreen(app.kestelim.web.source.TourismMap.ALL.first { p -> p.name == "Aksu" }, muh, it) },
        shot("44-sehitlerimiz", "Şehitlerimiz", "$SITE/sehitlerimiz", WebTab.MUNICIPALITY) { app.kestelim.web.ui.MartyrsScreen(vm(WebFixtures.MARTYRS), it) },
        shot("45-galeri", "Galeri", "$SITE/fotograflar/kestel/58", WebTab.MUNICIPALITY) { app.kestelim.web.ui.GalleryScreen(vm(WebFixtures.PHOTOS), it) },
        shot("46-hava-durumu", "Hava Durumu", "api.met.no (MET Norway)", WebTab.HOME) { app.kestelim.web.ui.WeatherScreen(vm(weather), evening, it) },
        shot("47-acil-hatlar", "Acil ve Arıza Hatları", "uygulamanın kendi ekranı", WebTab.SERVICES) { app.kestelim.web.ui.EmergencyScreen(it) },
        shot("48-namaz-vakitleri", "Namaz Vakitleri", "namazvakitleri.diyanet.gov.tr", WebTab.HOME) { app.kestelim.web.ui.PrayerScreen(vm(app.kestelim.web.source.PrayerPage.parse(WebFixtures.PRAYERS, kotlinx.datetime.LocalDate(2026, 12, 21))!!), clock, it) },
        shot("49-son-depremler", "Son Depremler", "AFAD", WebTab.HOME) { app.kestelim.web.ui.QuakesScreen(vm(app.kestelim.web.source.QuakeSource.parse(WebFixtures.QUAKES)!!), clock, {}, it) },
        shot("50-hizli-islemleri-duzenle", "Hızlı İşlemleri Düzenle", "uygulamanın kendi ekranı", WebTab.HOME) { app.kestelim.web.ui.QuickEditScreen(app.kestelim.web.source.QuickChoice(JsonCache(InMemoryKeyValueStore(), clock)), it) },
        shot("55-kurslar", "Ücretsiz Kurslar", "$SITE/haberler", WebTab.SERVICES) { app.kestelim.web.ui.CoursesScreen(it) },
        shot("58-onemli-gunler", "Önemli Günler", "Diyanet 2027 listeleri", WebTab.SERVICES) { app.kestelim.web.ui.ImportantDaysScreen(kotlinx.datetime.LocalDate(2026, 12, 26), it) },
        shot("56-destek", "Destek ve Yardım", "$SITE/haberler", WebTab.SERVICES) { app.kestelim.web.ui.SupportScreen(it) },
        shot("57-istihdam", "İstihdam Merkezi", "istihdam.kestel.bel.tr", WebTab.SERVICES) { app.kestelim.web.ui.JobsScreen(it) },
        shot("52-ulasim", "Ulaşım ve Otobüsler", "$SITE/sayfa/toplu-tasima", WebTab.SERVICES) { app.kestelim.web.ui.TransportScreen(it) },
        shot("53-semt-pazarlari", "Semt Pazarları", "Bursa Büyükşehir açık verisi", WebTab.SERVICES) { app.kestelim.web.ui.MarketsScreen(vm(app.kestelim.web.source.BursaOpenData.markets(WebFixtures.MARKETS)!!), evening, it) },
        shot("54-gezi-rotalari", "Gezi Rotaları", "uygulamanın kendi ekranı", WebTab.MUNICIPALITY) { app.kestelim.web.ui.ToursScreen(it) },
        shot("33-hakkinda", "Uygulama Hakkında", "(uygulama)", null) { AboutScreen("0.1.0", onForget = {}, modifier = it) },
        // The first two entries of the list as if published since the last visit.
        Shot("32-yeni-isareti", "Yeni işareti", "$SITE/duyurular") {
            CompositionLocalProvider(LocalNewItems provides MutableStateFlow(ann.state.value.content!!.take(2).map { it.url }.toSet())) {
                WebFrame(WebTab.HOME, newItems = 2) { NewsAndAnnouncementsScreen(news, ann, tenders, plans, it, events, kotlinx.datetime.LocalDate(2026, 12, 21), initial = NewsTab.ANNOUNCEMENTS) }
            }
        },
        Shot("17-yan-menu", "Yan menü", "$SITE/ (ana menü)") { WebDrawer(hasAlerts = true, onOpen = {}) },
        // Only with real pictures: without them the viewer has nothing to show.
        if (pictures.isEmpty()) null else Shot("25-gorsel-buyutme", "Görsel büyütme", "$SITE/haberler/…") { ImageViewer(pictures, 0, onClose = {}) },
    ).filterNotNull()
}

@OptIn(ExperimentalComposeUiApi::class)
internal fun drawShot(shot: Shot, file: File, height: Int = 2340, fontScale: Float = 1f, waitMs: Long = 0, width: Int = 1080) {
    // On the UI thread, like in the app: lifecycle observers are not safe to add from two threads.
    val scene = onUi { ImageComposeScene(width = width, height = height, density = Density(2.75f)) {
        A11yHost(fontScale) {
            KestelWebTheme(darkTheme = false) {
                CompositionLocalProvider(LocalInAppBrowser provides InAppBrowser { true }) { shot.content() }
            }
        }
    } }
    try {
        repeat(4) {
            onUi { scene.render(it * 100_000_000L) }
            if (waitMs > 0) Thread.sleep(waitMs / 4)
        }
        file.writeBytes(onUi { scene.render(900_000_000L).encodeToData(EncodedImageFormat.PNG)!!.bytes })
    } finally {
        onUi { scene.close() }
    }
}

private fun <T> onUi(block: () -> T): T {
    var result: Result<T>? = null
    SwingUtilities.invokeAndWait { result = runCatching(block) }
    return result!!.getOrThrow()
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
            with(WebFixtures) { ShotPages(NEWS, ANN, PLANS, TENDERS, DIR, MUH, TEL, FAQ, AFAD, NEWS_DETAIL, ANN_DETAIL, PEOPLE, DECISIONS, PLACES, PLACE, DOCUMENTS, SEARCH, MAYOR, HALLS, ORG_CHART, VIDEOS, image = { null }) },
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
        index.append("\nNöbetçi zabıta listesi ve belediyenin formları uygulama içi tarayıcıda belediyenin kendi sayfasını açar (K-181), bu yüzden görüntüsü yoktur.\n")
        File(out, "INDEX.md").writeText(index.toString())
    }
}

private val previewAlerts = InMemoryKeyValueStore().let { store ->
    val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    val nothing = object : WebPageFetcher { override suspend fun get(url: String) = "" }
    NewsAlerts(KestelWebContent(nothing, JsonCache(store, clock), clock), store, clock, NoAlertScheduler)
}
