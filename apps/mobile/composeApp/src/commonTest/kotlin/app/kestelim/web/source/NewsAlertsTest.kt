package app.kestelim.web.source

import app.kestelim.core.deeplink.AppLink
import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

class NewsAlertsTest {
    private class Scheduler : AlertScheduler {
        var running = false
        override fun start() { running = true }
        override fun stop() { running = false }
    }

    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val store = InMemoryKeyValueStore()
    private val scheduler = Scheduler()
    private var online = true
    private var asked = 0

    /** The addresses in the news list, newest first. */
    private var news = listOf("bir")

    private val fetcher = object : WebPageFetcher {
        override suspend fun get(url: String): String {
            asked++
            if (!online) throw IOException("offline")
            if (url.endsWith("/duyurular")) return WebFixtures.ANN
            // The same sample card, once per address.
            val card = Regex("""href="[^"]*/haberler/[^"]*"""")
            return news.joinToString("\n") { slug -> card.replace(ONE_NEWS) { """href="https://www.kestel.bel.tr/haberler/$slug"""" } }
        }
    }

    private fun content() = KestelWebContent(fetcher, JsonCache(store, clock), clock)
    private fun alerts() = NewsAlerts(content(), store, clock, scheduler)

    @Test
    fun offUntilTheUserTurnsItOnAndRememberedAfterARestart() = runTest {
        val alerts = alerts()
        assertEquals(emptyList(), alerts.findNew())
        assertEquals(0, asked)
        alerts.turn(true)
        assertEquals(true, scheduler.running)
        scheduler.running = false
        assertEquals(true, alerts().on.value)
        assertEquals(true, scheduler.running)
        alerts.turn(false)
        assertEquals(false, scheduler.running)
        assertEquals(false, alerts().on.value)
    }

    @Test
    fun tellsAboutANewEntryOnce() = runTest {
        val alerts = alerts().apply { turn(true) }
        assertEquals(emptyList(), alerts.findNew(), "what is there at first is not new")
        news = listOf("iki", "bir")
        clock.advance(6.hours)
        assertEquals(listOf("https://www.kestel.bel.tr/haberler/iki"), alerts.findNew().map { it.url })
        clock.advance(1.hours)
        assertEquals(emptyList(), alerts.findNew())
    }

    @Test
    fun whatTheUserAlreadySawInTheAppIsNotToldAgain() = runTest {
        val content = content()
        val alerts = NewsAlerts(content, store, clock, scheduler).apply { turn(true) }
        alerts.findNew()
        news = listOf("iki", "bir")
        clock.advance(6.hours)
        content.news()
        assertEquals(emptyList(), alerts.findNew())
    }

    @Test
    fun atNightTheSiteIsNotReadAndTheMorningTellsIt() = runTest {
        val alerts = alerts().apply { turn(true) }
        alerts.findNew()
        news = listOf("iki", "bir")
        clock.advance(14.hours) // 02:00 in Istanbul
        val before = asked
        assertEquals(emptyList(), alerts.findNew())
        assertEquals(before, asked)
        clock.advance(8.hours)
        assertEquals(1, alerts.findNew().size)
    }

    @Test
    fun withoutInternetNothingIsSaidAndNothingIsLost() = runTest {
        val alerts = alerts().apply { turn(true) }
        alerts.findNew()
        news = listOf("iki", "bir")
        online = false
        clock.advance(6.hours)
        assertEquals(emptyList(), alerts.findNew())
        online = true
        assertEquals(1, alerts.findNew().size)
    }

    @Test
    fun theTapOpensTheEntryOrItsList() {
        fun link(url: String, isNews: Boolean = true) = DeepLinks.fromUri(NewsAlerts.linkTo(NewsAlerts.Entry("x", url, isNews)))
        assertEquals(AppLink.SitePage("/haberler/park-acildi-2"), link("https://www.kestel.bel.tr/haberler/park-acildi-2"))
        assertEquals(AppLink.SitePage("/haberler"), link("https://www.kestel.bel.tr/haberler/a%20b"))
        assertEquals(AppLink.SitePage("/duyurular"), link("https://example.com/duyurular/x", isNews = false))
    }

    @Test
    fun onlyNewsAndAnnouncementsCanBeOpenedByAnAddress() {
        for (bad in listOf("kestelim://page", "kestelim://page/", "kestelim://page/iletisim", "kestelim://page/haberler/../x", "kestelim://page/haberler/a/b/c", "kestelim://page/https://example.com")) {
            assertEquals(null, DeepLinks.fromUri(bad), bad)
        }
    }

    private companion object {
        val CARD = """<div class="haberkategori"""
        val ONE_NEWS = CARD + WebFixtures.NEWS.split(CARD)[1]
    }
}
