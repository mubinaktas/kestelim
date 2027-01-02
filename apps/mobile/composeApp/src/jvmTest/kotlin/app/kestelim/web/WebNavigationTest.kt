package app.kestelim.web

import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isToggleable
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.runComposeUiTest
import androidx.compose.ui.test.swipe
import app.kestelim.a11y.A11yHost
import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.core.deeplink.PendingDeepLink
import app.kestelim.core.push.NotificationPermission
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.NewsAlerts
import app.kestelim.web.source.NoAlertScheduler
import app.kestelim.web.source.WebFixtures
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.ui.AlertsLine
import app.kestelim.web.ui.WebApp
import javax.swing.SwingUtilities
import kotlin.test.Test
import app.kestelim.resources.Res
import app.kestelim.resources.allStringArrayResources
import app.kestelim.resources.allStringResources
import org.jetbrains.compose.resources.stringResource
import org.jetbrains.compose.resources.stringArrayResource
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The whole website-derived app with sample pages: the ways a user moves between screens (K-189, K-190). */
@OptIn(ExperimentalTestApi::class)
class WebNavigationTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val asked = mutableListOf<String>()
    private val fetcher = object : WebPageFetcher {
        override suspend fun get(url: String): String {
            asked += url
            return when {
                "opac-search" in url -> WebFixtures.BOOKS
                "opac-detail" in url -> WebFixtures.BOOK_PAGE
                "/etkinlikler/" in url -> WebFixtures.EVENTS
                "/etkinlik/" in url -> WebFixtures.EVENT_PAGE
                url.endsWith("/haberler") || "page=" in url -> WebFixtures.NEWS
                "/haberler/" in url -> WebFixtures.NEWS_DETAIL
                url.endsWith("/duyurular") -> WebFixtures.ANN
                "/duyurular/" in url -> WebFixtures.ANN_DETAIL
                "/arama?" in url -> WebFixtures.SEARCH
                url == "https://www.kestel.bel.tr/" -> "<img src=\"https://www.kestel.bel.tr/upload/slaytlar/a.webp\">"
                url.endsWith("/meclisuyeleri") -> WebFixtures.PEOPLE
                url.endsWith("/rezervasyon") -> WebFixtures.HALLS
                url.endsWith("/organizasyonsemasi") -> WebFixtures.ORG_CHART
                url.endsWith("/iletisim") -> WebFixtures.MAYOR
                url.endsWith("/imarplanlari") -> WebFixtures.PLANS
                else -> WebFixtures.DIR
            }
        }
    }
    private val tab = SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab)

    private fun app(intro: app.kestelim.web.ui.IntroState? = null, links: PendingDeepLink? = null, body: ComposeUiTest.() -> Unit) = runComposeUiTest {
        val content = KestelWebContent(fetcher, JsonCache(InMemoryKeyValueStore(), clock), clock)
        setContent { A11yHost(1f) { WebApp(content, clock, showSplash = false, intro = intro, links = links) } }
        waitForIdle()
        body()
    }

    /** Clicks on the UI thread, where a real tap arrives: navigation insists on it. */
    private fun SemanticsNodeInteraction.tap() {
        val click = fetchSemanticsNode().config[SemanticsActions.OnClick].action!!
        SwingUtilities.invokeAndWait { click() }
    }

    @Test
    fun theIntroductionIsShownOnce() {
        val prefs = InMemoryKeyValueStore()
        app(app.kestelim.web.ui.IntroState(prefs)) {
            onNodeWithText("Kestel’de ne oluyor?").assertExists()
            onNodeWithText("Atla").tap()
            waitUntil(timeoutMillis = 5_000) { onAllNodesWithText("Atla").fetchSemanticsNodes().isEmpty() }
        }
        assertEquals(false, app.kestelim.web.ui.IntroState(prefs).open.value)
    }

    /**
     * The test's finger runs in the "unconfined" loop, in which the resource library cannot read a text for the first time
     * without waiting for itself; on a phone touches come through the main thread. So every text is read beforehand.
     */
    @OptIn(org.jetbrains.compose.resources.ExperimentalResourceApi::class)
    private fun readTexts() = runComposeUiTest {
        setContent {
            A11yHost(1f) {
                Res.allStringResources.values.forEach { stringResource(it) }
                Res.allStringArrayResources.values.forEach { stringArrayResource(it) }
            }
        }
    }

    @Test
    fun theHeadStaysWhileTheHomePageIsRead() {
        readTexts()
        app {
            fun drag(from: Float, to: Float) { SwingUtilities.invokeAndWait { onRoot().performTouchInput { swipe(androidx.compose.ui.geometry.Offset(width / 2f, height * from), androidx.compose.ui.geometry.Offset(width / 2f, height * to), 400) } }; waitForIdle() }
            val whole = onNodeWithContentDescription("Ara").fetchSemanticsNode().boundsInRoot
            repeat(3) { drag(0.8f, 0.2f) }
            // One search button, still at the top; the greeting has gone.
            assertTrue(onNodeWithContentDescription("Ara").fetchSemanticsNode().boundsInRoot.top <= whole.top + 4f)
            onNodeWithText("İyi günler").assertDoesNotExist()
            repeat(6) { drag(0.3f, 0.9f) }
            assertEquals(whole, onNodeWithContentDescription("Ara").fetchSemanticsNode().boundsInRoot)
        }
    }

    @Test
    fun aSwipeOpensTheMenuOnTheMainPagesOnly() {
        fun ComposeUiTest.menuIsOpen(): Boolean {
            onRoot().performTouchInput { swipe(androidx.compose.ui.geometry.Offset(2f, height * 0.8f), androidx.compose.ui.geometry.Offset(width * 0.9f, height * 0.8f)) }
            waitForIdle()
            return onAllNodesWithText("Kaydettiklerim").onFirst().fetchSemanticsNode().positionInRoot.x >= 0f
        }
        app { assertEquals(true, menuIsOpen()) }
        app(links = PendingDeepLink().apply { offer(DeepLinks.fromUri("kestelim://emergency")) }) { assertEquals(false, menuIsOpen()) }
    }

    @Test
    fun aTappedNotificationOpensTheNewsItem() {
        val links = PendingDeepLink().apply { offer(DeepLinks.fromUri("kestelim://page/haberler/ornek")) }
        app(links = links) { onNodeWithText("Örnek haber: Park yenileme çalışması tamamlandı").assertExists() }
        assertEquals(true, "https://www.kestel.bel.tr/haberler/ornek" in asked)
    }

    @Test
    fun alertsAreTurnedOnOnlyWithThePhonesPermission() = runComposeUiTest {
        var allow = false
        var settings = 0
        val permission = object : NotificationPermission {
            override suspend fun isGranted() = allow
            override suspend fun request() = allow
            override fun openSystemSettings() { settings++ }
        }
        val content = KestelWebContent(fetcher, JsonCache(InMemoryKeyValueStore(), clock), clock)
        val alerts = NewsAlerts(content, InMemoryKeyValueStore(), clock, NoAlertScheduler)
        setContent { A11yHost(1f) { AlertsLine(alerts, permission) } }
        onNode(isToggleable()).assertIsOff().performClick()
        onNodeWithText("Ayarları aç").performClick()
        assertEquals(1, settings)
        assertEquals(false, alerts.on.value)
        allow = true
        onNode(isToggleable()).performClick().assertIsOn()
        assertEquals(true, alerts.on.value)
        onNode(isToggleable()).performClick().assertIsOff()
        assertEquals(false, alerts.on.value)
    }

    @Test
    fun onlyTheHomePagesAreReadAtStart() = app {
        assertEquals(
            setOf(
                "https://www.kestel.bel.tr/haberler", "https://www.kestel.bel.tr/duyurular",
                // The strip with today's weather, pharmacy and event (K-216).
                app.kestelim.web.ui.ExternalSites.EVENTS, "https://visitbursa.org.tr/tr/nobetci-eczaneler", "https://www.beo.org.tr/nobetci-eczaneler", "https://eczaneadresi.com/api/public/v1/duty-pharmacies?city=bursa&district=kestel",
                "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=40.198&lon=29.212",
                app.kestelim.web.source.PrayerPage.URL, app.kestelim.web.source.QuakeSource.url(kotlinx.datetime.LocalDate(2026, 12, 21)),
                app.kestelim.web.source.BursaOpenData.MARKETS,
            ),
            asked.toSet(),
        )
    }

    @Test
    fun theBoxesOfTheHomePageAreTheUsers() = app {
        fun home() = onAllNodes(hasScrollToNodeAction()).onFirst()
        home().performScrollToNode(hasText("Düzenle"))
        onNodeWithText("Düzenle").tap()
        waitForIdle()
        onNodeWithContentDescription("Borç Ödeme: çıkar").tap()
        waitForIdle()
        onNodeWithText("Ana sayfanızda (7/12)").assertExists()
        onNodeWithContentDescription("Kütüphane: yukarı taşı").tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasContentDescription("Son Depremler: ekle"))
        onNodeWithContentDescription("Son Depremler: ekle").tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasContentDescription("Geri"))
        onNodeWithContentDescription("Geri").tap()
        waitForIdle()
        home().performScrollToNode(hasText("Son Depremler"))
        onNodeWithText("Borç Ödeme").assertDoesNotExist()
    }

    @Test
    fun aNewsItemOpensInsideTheAppAndBackReturnsHome() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Bakan Ziyareti", substring = true))
        onAllNodesWithText("Bakan Ziyareti", substring = true).onFirst().tap()
        waitForIdle()
        onNodeWithText("Örnek haber: Park yenileme çalışması tamamlandı").assertExists()
        onNodeWithContentDescription("Geri").tap()
        waitForIdle()
        onNode(tab and hasText("Ana Sayfa")).assertIsSelected()
        onAllNodesWithText("Bakan Ziyareti", substring = true).onFirst().assertExists()
    }

    @Test
    fun theBarHasFourPagesAndTheMiddleAsksWhatToDo() = app {
        listOf("Keşfet" to "Eczaneler", "Hizmetler" to "Kestelim’e Sor", "Belediyemiz" to "Muhtarlıklar", "Ana Sayfa" to "Hızlı İşlemler").forEach { (name, inside) ->
            onNode(tab and hasText(name)).tap()
            waitForIdle()
            onNode(tab and hasText(name)).assertIsSelected()
            assertEquals(true, onAllNodesWithText(inside).fetchSemanticsNodes().isNotEmpty(), name)
        }
        onNodeWithText("Bildir").tap()
        waitForIdle()
        onNodeWithText("Ne yapmak istiyorsunuz?").assertExists()
    }

    @Test
    fun theListOfPharmaciesFindsOneByName() = app {
        onNode(tab and hasText("Keşfet")).tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Eczaneler"))
        onNode(hasText("Eczaneler") and hasClickAction()).tap()
        waitForIdle()
        onNode(hasSetTextAction()).performTextInput("ayrik")
        waitForIdle()
        onNodeWithText("Ayrık Eczanesi").assertExists()
        onNodeWithText("Şule Eczanesi").assertDoesNotExist()
    }

    @Test
    fun theSideMenuOpensAPageOfTheApp() = app {
        onNodeWithContentDescription("Menüyü aç").tap()
        waitForIdle()
        onNodeWithText("Müdürlükler").tap()
        waitForIdle()
        onNodeWithText("Bilgi İşlem Müdürlüğü").assertExists()
    }

    @Test
    fun theGalleryOfTheMenuShowsKestelsVideos() = app {
        onNodeWithContentDescription("Menüyü aç").tap()
        waitForIdle()
        onNodeWithText("Kestel").tap()
        waitForIdle()
        onNodeWithText("Galeri").tap()
        waitForIdle()
        onNodeWithText("Mahalle yaşamı").assertExists()
        // The videos stand below the photos, outside the test's small window.
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Kestel’den Fotoğraflar"))
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Kestel Turizm Tanıtım Filmi"))
    }

    @Test
    fun theBookingsBoxLeadsToTheHallCalendarAndADayFiltersItsEntries() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Randevu ve Rezervasyon"))
        onNodeWithText("Randevu ve Rezervasyon").tap()
        waitForIdle()
        onNodeWithText("Salon Rezervasyon").tap()
        waitForIdle()
        onNodeWithText("Aralık 2026").assertExists()
        onNodeWithContentDescription("26 Aralık, 2 kayıt").tap()
        waitForIdle()
        onNodeWithText("Kına · 19:00\u00A0–\u00A023:00").assertExists()
        onNodeWithText("5 Aralık 2026").assertDoesNotExist()
        onNodeWithContentDescription("Sonraki ay").tap()
        waitForIdle()
        onNodeWithText("Takvimde kayıt yok.").assertExists()
        onNodeWithText("Konutlar Salon").tap()
        waitForIdle()
        onNodeWithText("Nişan · 12:00\u00A0–\u00A016:00").assertExists()
    }

    @Test
    fun aKeptNewsItemIsListedAndCanBeLetGo() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Bakan Ziyareti", substring = true))
        onAllNodesWithText("Bakan Ziyareti", substring = true).onFirst().tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Kaydet"))
        onNodeWithText("Kaydet").tap()
        waitForIdle()
        onNodeWithText("Kaydedildi").assertExists()
        onNodeWithContentDescription("Menüyü aç").tap()
        waitForIdle()
        onNodeWithText("Kaydettiklerim").tap()
        waitForIdle()
        onNodeWithText("Örnek haber: Park yenileme çalışması tamamlandı").tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Kaydedildi"))
        onNodeWithText("Kaydedildi").tap()
        waitForIdle()
        // The page begins with its photo now: the way back is above what is in sight.
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasContentDescription("Geri"))
        onNodeWithContentDescription("Geri").tap()
        waitForIdle()
        onNodeWithText("Henüz kaydettiğiniz", substring = true).assertExists()
    }

    @Test
    fun theMayorsPageOpensFromTheSideMenu() = app {
        onNodeWithContentDescription("Menüyü aç").tap()
        waitForIdle()
        onNodeWithText("Başkan").tap()
        waitForIdle()
        onNodeWithText("Başkan’ın Özgeçmişi").tap()
        waitForIdle()
        onNodeWithText("Örnek Başkan").assertExists()
    }

    @Test
    fun aHomeScreenShortcutOpensItsScreenOnce() {
        val links = PendingDeepLink().apply { offer(DeepLinks.fromUri("kestelim://announcements")) }
        app(links = links) {
            onNode(tab and hasText("Duyurular")).assertIsSelected()
            assertEquals(null, links.link.value)
        }
    }

    @Test
    fun theSearchBoxFindsMenuEntriesWithoutTurkishLetters() = app {
        onNodeWithContentDescription("Ara").tap()
        waitForIdle()
        onNode(hasSetTextAction()).performTextInput("muhtarlik")
        waitForIdle()
        onAllNodesWithText("Muhtarlıklar").onFirst().tap() // the other one is in the closed side menu
        waitForIdle()
        assertEquals(true, asked.any { it.endsWith("/muhtarliklar") })
    }

    @Test
    fun theArticlesTextGrowsWithTheButton() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Bakan Ziyareti", substring = true))
        onAllNodesWithText("Bakan Ziyareti", substring = true).onFirst().tap()
        waitForIdle()
        val title = "Örnek haber: Park yenileme çalışması tamamlandı"
        fun height(): Float {
            onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText(title))
            return onNodeWithText(title).fetchSemanticsNode().size.height.toFloat()
        }
        val before = height()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasContentDescription("Yazı boyutu"))
        onNodeWithContentDescription("Yazı boyutu").tap()
        waitForIdle()
        assertEquals(true, height() > before)
    }

    @Test
    fun aNewsItemIsReadAloudUntilStopped() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Bakan Ziyareti", substring = true))
        onAllNodesWithText("Bakan Ziyareti", substring = true).onFirst().tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Sesli dinle"))
        onNodeWithText("Sesli dinle").tap()
        waitForIdle()
        onNodeWithText("Durdur").tap()
        waitForIdle()
        onNodeWithText("Sesli dinle").assertExists()
    }

    @Test
    fun aNewsItemShowsTheOtherNewsUnderIt() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Bakan Ziyareti", substring = true))
        onAllNodesWithText("Bakan Ziyareti", substring = true).onFirst().tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Diğer Haberler"))
        onNodeWithText("Diğer Haberler").assertExists()
    }

    @Test
    fun theTabTheUserIsOnLeadsBackToTheTop() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Kestel Belediyesi’nin resmî uygulaması değildir", substring = true) or hasText("Belediye Adresi", substring = true))
        onNodeWithText("Hızlı İşlemler").assertDoesNotExist()
        onNode(tab and hasText("Ana Sayfa")).tap()
        waitForIdle()
        onNodeWithText("Hızlı İşlemler").assertExists()
    }

    @Test
    fun searchAsksTheSiteOnceWhenTypingPauses() = app {
        onNodeWithContentDescription("Ara").tap()
        waitForIdle()
        onNodeWithText("Hızlı Menü").assertExists()
        onNode(hasSetTextAction()).performTextInput("p")
        onNode(hasSetTextAction()).performTextInput("ark ye")
        waitUntil(timeoutMillis = 5_000) { onAllNodesWithText("Park ve Bahçeler Müdürlüğü").fetchSemanticsNodes().isNotEmpty() }
        assertEquals(listOf("https://www.kestel.bel.tr/arama?keyword=park%20ye"), asked.filter { "/arama" in it })
        onNodeWithText("Müdürlüklerimiz").assertExists()
    }

    @Test
    fun aMenuPageOfTheSiteIsShownInsideTheApp() = app {
        onNodeWithContentDescription("Menüyü aç").tap()
        waitForIdle()
        onNodeWithText("Meclis Üyeleri").tap()
        waitForIdle()
        onNodeWithText("[ÖRNEK] Üye 1").assertExists()
        onNode(tab and hasText("Belediyemiz")).assertIsSelected()
    }

    @Test
    fun aPageTheAppCannotReadOffersTheMunicipalitysOwnPage() = app {
        onNodeWithContentDescription("Menüyü aç").tap()
        waitForIdle()
        onNodeWithText("Yönetmelikler").tap()
        waitForIdle()
        onNodeWithText("Bu sayfa uygulama içinde gösterilemiyor.").assertExists()
        onNodeWithText("Belediyenin sayfasında aç").assertExists()
    }

    @Test
    fun moreNewsReadsTheNextPageOnlyWhenAsked() = app(links = PendingDeepLink().apply { offer(DeepLinks.fromUri("kestelim://page/haberler")) }) {
        assertEquals(0, asked.count { "page=" in it })
        onAllNodes(hasScrollToNodeAction() and hasAnyDescendant(hasText("Devamını Oku", substring = true))).onFirst()
            .performScrollToNode(hasText("Daha fazla haber"))
        onNodeWithText("Daha fazla haber").tap()
        waitForIdle()
        assertEquals(listOf("https://www.kestel.bel.tr/haberler?page=2"), asked.filter { "page=" in it })
    }

    @Test
    fun aBookIsFoundAndItsShelfIsAskedOnlyWhenOpened() = app(links = PendingDeepLink().apply { offer(DeepLinks.fromUri("kestelim://library")) }) {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasSetTextAction())
        onNode(hasSetTextAction()).performTextInput("örnek roman")
        waitUntil(timeoutMillis = 5_000) { onAllNodesWithText("Yazar, Örnek").fetchSemanticsNodes().isNotEmpty() }
        assertEquals(0, asked.count { "opac-detail" in it })
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Örnek Roman bir deneme"))
        onNodeWithText("Örnek Roman bir deneme").tap()
        waitUntil(timeoutMillis = 5_000) { onAllNodesWithText("Kullanılabilir").fetchSemanticsNodes().isNotEmpty() }
        onNodeWithText("Raf: 800 - Raf 5").assertExists()
        assertEquals(1, asked.count { "opac-detail" in it })
    }

    /** A village is found by another name people know it by; its page has its tabs, and the next village starts at the first one (K-223). */
    @Test
    fun aVillageHasItsOwnPageInTabs() = app {
        onNodeWithContentDescription("Ara").tap()
        onNode(hasSetTextAction()).performTextInput("dimboz")
        onNodeWithText("Erdoğan").tap()
        waitForIdle()
        onNodeWithText("Dimboz Muharebesi", substring = true).assertExists()
        onNodeWithText("Ulaşım").tap()
        waitForIdle()
        onNodeWithText("Belediyenin haritasındaki yeri").assertExists()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Yağmurlu"))
        onNodeWithText("Yağmurlu").tap()
        waitForIdle()
        onNodeWithText("Belediyenin haritasındaki yeri").assertDoesNotExist()
        onNodeWithText("Gezi").assertDoesNotExist()
    }

    /** Chosen once, the neighbourhood stands on the home page (K-226). */
    @Test
    fun theUsersNeighbourhoodIsChosenAndShownAtHome() = app {
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Mahalleni seç"))
        onNodeWithText("Mahalleni seç").tap()
        waitForIdle()
        onNode(hasSetTextAction()).performTextInput("kazanci")
        onNodeWithText("Kazancı").tap()
        waitForIdle()
        onAllNodes(hasScrollToNodeAction()).onFirst().performScrollToNode(hasText("Mahallem"))
        onNodeWithText("Kazancı").assertExists()
        onNodeWithText("Mahalleni seç").assertDoesNotExist()
    }

    /** A search that led to a page is offered the next time, until it is cleared (K-227). */
    @Test
    fun aSearchIsOfferedAgain() = app {
        onNodeWithContentDescription("Ara").tap()
        onNode(hasSetTextAction()).performTextInput("dimboz")
        onNodeWithText("Erdoğan").tap()
        waitForIdle()
        onNodeWithContentDescription("Ara").tap()
        waitForIdle()
        onNodeWithText("Son aramalar").assertExists()
        onNodeWithText("dimboz").tap()
        onNodeWithText("Erdoğan").assertExists()
        onNode(hasSetTextAction()).performTextClearance()
        waitForIdle()
        onNodeWithText("Temizle").tap()
        waitForIdle()
        onNodeWithText("Son aramalar").assertDoesNotExist()
    }
}
