package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.random.Random
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Duration.Companion.seconds
import kotlinx.datetime.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.delay
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.withContext
import kotlinx.io.IOException

private class FakeFetcher(var page: () -> String) : WebPageFetcher {
    var calls = 0
    val urls = mutableListOf<String>()
    override suspend fun get(url: String): String {
        calls++
        urls += url
        return page()
    }
    override suspend fun dutyOn(day: LocalDate) = page()
}

class KestelWebContentTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val cache = JsonCache(InMemoryKeyValueStore(), clock)

    @Test
    fun freshCopyIsNotFetchedAgain() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        val content = KestelWebContent(fetcher, cache, clock)
        content.news()
        clock.advance(5.minutes)
        val second = content.news()
        assertEquals(1, fetcher.calls)
        assertNull(second.error)
        assertEquals(2, second.value!!.size)
    }

    @Test
    fun aKeptPageOpensOfflineLongAfterTheRecentOnesAreGoneAndAfterARestart() = runTest {
        var online = true
        val content = KestelWebContent(FakeFetcher { if (online) WebFixtures.NEWS_DETAIL else throw IOException("offline") }, cache, clock)
        val url = "https://www.kestel.bel.tr/haberler/saklanan"
        content.saved.toggle(SavedPage("Başlık", "20 Aralık 2026", content.page(url).value!!))
        repeat(30) { content.page("https://www.kestel.bel.tr/haberler/$it") }
        clock.advance(20.minutes)
        online = false
        val later = KestelWebContent(FakeFetcher { throw IOException("offline") }, cache, clock)
        assertEquals("Başlık", later.saved.items.value.single().title)
        assertNotNull(later.page(url).value)
        later.saved.toggle(later.saved.items.value.single())
        assertNull(later.page(url).value)
    }

    @Test
    fun forgettingLeavesNothingOnThePhone() = runTest {
        val kept = mutableMapOf<String, String>()
        val store = object : KeyValueStore {
            override fun getString(key: String) = kept[key]
            override fun putString(key: String, value: String) { kept[key] = value }
            override fun remove(key: String) { kept -= key }
        }
        var page = WebFixtures.NEWS
        val content = KestelWebContent(FakeFetcher { page }, JsonCache(store, clock), clock)
        content.news(); content.news(2)
        for ((html, read) in listOf<Pair<String, suspend () -> Any>>(
            WebFixtures.ANN to { content.announcements() }, WebFixtures.PLANS to { content.zoningPlans() }, WebFixtures.DIR to { content.directorates() },
            WebFixtures.MUH to { content.mukhtars() }, WebFixtures.TEL to { content.phoneDirectory() }, WebFixtures.FAQ to { content.faq() },
            WebFixtures.AFAD to { content.assemblyAreas() }, WebFixtures.MAYOR to { content.mayor() }, WebFixtures.ORG_CHART to { content.orgChart() },
            WebFixtures.VIDEOS to { content.publicSpots() }, WebFixtures.HALLS to { content.halls() },
            WebFixtures.EVENTS to { content.events() }, WebFixtures.ANIMALS to { content.cats() }, WebFixtures.ANIMALS to { content.dogs() },
            WebFixtures.PROJECTS to { content.projects() }, WebFixtures.CARE to { content.care() },
            WebFixtures.DUTY to { content.dutyPharmacies() }, "<input name=\"tarih1\">" to { content.dutyAhead() }, WebFixtures.SPORTS to { content.sportsCentres() },
            WebFixtures.PRAYERS to { content.prayerTimes() }, WebFixtures.QUAKES to { content.quakes() },
        )) {
            page = html
            val before = kept.size
            read()
            assertTrue(kept.size > before, "nothing was stored")
        }
        content.quick.set(listOf("a", "b", "c"))
        page = WebFixtures.NEWS_DETAIL
        content.saved.toggle(SavedPage("Başlık", null, content.page("https://www.kestel.bel.tr/haberler/x").value!!))
        content.forget()
        assertEquals("[]", kept.values.joinToString { it.substringAfter("\"payload\":").removeSuffix("}") })
        assertEquals(emptyList(), content.saved.items.value)
    }

    @Test
    fun staleCopyIsRefreshed() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        val content = KestelWebContent(fetcher, cache, clock)
        content.news()
        clock.advance(20.minutes)
        content.news()
        assertEquals(2, fetcher.calls)
    }

    @Test
    fun theOldCopyIsHandedOverBeforeTheNetworkAnswers() = runTest {
        val shown = mutableListOf<Any>()
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        val content = KestelWebContent(fetcher, cache, clock)
        val early = app.kestelim.data.cache.EarlyCopy { shown += it }
        withContext(early) { content.news() }
        assertEquals(0, shown.size, "nothing was on the phone yet")
        clock.advance(20.minutes)
        fetcher.page = { assertEquals(1, shown.size, "shown before the site is asked"); WebFixtures.NEWS }
        assertEquals(withContext(early) { content.news() }.value!!.map { it.url }, (shown.single() as List<*>).map { (it as NewsItem).url })
        assertEquals(2, fetcher.calls)
        fetcher.page = { WebFixtures.NEWS_DETAIL }
        content.page("https://www.kestel.bel.tr/haberler/x")
        clock.advance(20.minutes)
        withContext(early) { content.page("https://www.kestel.bel.tr/haberler/x") }
        assertTrue(shown.last() is SitePage)
    }

    /** As in the app: many pages at once, away from the main thread; none of the kept pages may be lost. Also a page far larger than any on the site. */
    @Test
    fun manyLargePagesAtOnceOnTheBackgroundThreads() = runTest {
        val large = WebFixtures.NEWS_DETAIL + "<div class=\"x\"><p>Örnek &amp; <b>metin</b></p></div>".repeat(8_000)
        var online = true
        val fetcher = object : WebPageFetcher {
            override suspend fun get(url: String) = if (online) large else throw IOException("offline")
        }
        val content = KestelWebContent(fetcher, cache, clock, work = Dispatchers.Default)
        val urls = (1..8).map { "https://www.kestel.bel.tr/haberler/ornek-$it" }
        urls.map { async { content.page(it) } }.awaitAll().forEach { assertNotNull(it.value) }
        online = false
        clock.advance(20.minutes)
        urls.forEach { assertNotNull(content.page(it).value, it) }
    }

    @Test
    fun networkFailureKeepsLastGoodCopy() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        val content = KestelWebContent(fetcher, cache, clock)
        content.news()
        clock.advance(1.minutes * 30)
        fetcher.page = { throw IOException("offline") }
        val result = content.news()
        assertTrue(result.isFromCache)
        assertEquals(2, result.value!!.size)
        assertNotNull(result.savedAt)
    }

    @Test
    fun changedPageKeepsOldDataAndReportsError() = runTest {
        val fetcher = FakeFetcher { WebFixtures.FAQ }
        val content = KestelWebContent(fetcher, cache, clock)
        assertEquals(2, content.faq().value!!.size)
        clock.advance(1.minutes * 30)
        fetcher.page = { WebFixtures.CHANGED }
        val result = content.faq()
        assertNotNull(result.error)
        assertEquals(2, result.value!!.size, "old data is not replaced by an empty list")
        assertTrue(result.isFromCache)
    }

    @Test
    fun failureWithNothingSavedShowsErrorOnly() = runTest {
        val content = KestelWebContent(FakeFetcher { throw IOException("offline") }, cache, clock)
        val r = content.directorates()
        assertNull(r.value)
        assertNotNull(r.error)
    }

    @Test
    fun secondNewsPageUsesPageParameter() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        KestelWebContent(fetcher, cache, clock).news(page = 2)
        assertEquals("https://www.kestel.bel.tr/haberler?page=2", fetcher.urls.single())
    }

    @Test
    fun openedPageIsReadableOffline() = runTest {
        val url = "https://www.kestel.bel.tr/haberler/ornek"
        val fetcher = FakeFetcher { WebFixtures.NEWS_DETAIL }
        val content = KestelWebContent(fetcher, cache, clock)
        assertNull(content.page(url).error)
        clock.advance(5.minutes)
        content.page(url)
        assertEquals(1, fetcher.calls, "a fresh copy is not fetched again")
        clock.advance(1.minutes * 30)
        fetcher.page = { throw IOException("offline") }
        val saved = content.page(url)
        assertTrue(saved.isFromCache)
        assertEquals("Örnek haber: Park yenileme çalışması tamamlandı", saved.value!!.title)
        assertNull(content.page("$url-2").value, "another article is not mixed up with it")
    }

    @Test
    fun onlyTheLastOpenedPagesAreKept() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS_DETAIL }
        val content = KestelWebContent(fetcher, cache, clock)
        repeat(25) { content.page("https://www.kestel.bel.tr/haberler/$it") }
        fetcher.page = { throw IOException("offline") }
        assertNull(content.page("https://www.kestel.bel.tr/haberler/0").value)
        assertNotNull(content.page("https://www.kestel.bel.tr/haberler/24").value)
    }

    @Test
    fun paymentAddressIsNullWhenTheSiteCannotBeRead() = runTest {
        val fetcher = FakeFetcher { throw IOException("offline") }
        val content = KestelWebContent(fetcher, cache, clock)
        assertNull(content.paymentUrl())
        fetcher.page = { WebFixtures.HOME }
        assertTrue(content.paymentUrl()!!.startsWith("https://canli.belediye.gov.tr/"))
    }
}

class KestelWebFetcherTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val cache = JsonCache(InMemoryKeyValueStore(), clock)

    @Test
    fun onlyTheOfficialHostOverHttpsIsAllowed() {
        assertTrue(KestelWebFetcher.isAllowed("https://www.kestel.bel.tr/haberler"))
        assertEquals(false, KestelWebFetcher.isAllowed("http://www.kestel.bel.tr/haberler"))
        assertEquals(false, KestelWebFetcher.isAllowed("https://kestel.bel.tr.evil.example/"))
        assertEquals(false, KestelWebFetcher.isAllowed("https://www.eczaneler.gen.tr/nobetci-bursa-kestel"))
        assertEquals(false, KestelWebFetcher.isAllowed("not a url"))
    }

    @Test
    fun otherHostsAreRefusedWithoutAnyRequest() = runTest {
        var requests = 0
        val client = HttpClient(MockEngine { requests++; respond("x") })
        val fetcher = KestelWebFetcher(client, FakeClock(instant("2026-12-21T09:00:00Z")))
        assertFailsWith<IllegalArgumentException> { fetcher.get("https://ulakbel.kestel.bel.tr/WebBasvuru/istekoneri") }
        assertEquals(0, requests)
    }

    @Test
    fun requestsAreSpacedAtLeastOneSecondApartAndIdentifyTheApp() = runTest {
        val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
        val sleeps = mutableListOf<Long>()
        var agent: String? = null
        val client = HttpClient(MockEngine { request ->
            agent = request.headers["User-Agent"]
            respond("<html></html>")
        })
        val fetcher = KestelWebFetcher(client, clock, sleep = { sleeps += it })
        fetcher.get("https://www.kestel.bel.tr/haberler")
        fetcher.get("https://www.kestel.bel.tr/duyurular")
        assertEquals(1, sleeps.size, "the second request waited")
        assertTrue(sleeps.single() in 1..1000)
        assertTrue(agent!!.startsWith("KestelimApp/"))
    }

    @Test
    fun httpErrorIsAFailureNotContent() = runTest {
        val client = HttpClient(MockEngine { respond("oops", HttpStatusCode.InternalServerError) })
        val fetcher = KestelWebFetcher(client, FakeClock(instant("2026-12-21T09:00:00Z")))
        assertFailsWith<IOException> { fetcher.get("https://www.kestel.bel.tr/haberler") }
    }

    /** The phone's clock was a month ahead when the copy was saved (K-266). */
    @Test
    fun aCopyFromTheFutureIsReadAgain() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        val content = KestelWebContent(fetcher, cache, clock)
        clock.advance(30.days)
        content.news(); content.page("https://www.kestel.bel.tr/haberler/x")
        clock.advance((-30).days)
        content.news(); content.page("https://www.kestel.bel.tr/haberler/x")
        assertEquals(4, fetcher.calls)
    }

    @Test
    fun twoScreensAskingAtOnceReadThePageOnce() = runTest {
        var calls = 0
        val slow = object : WebPageFetcher {
            override suspend fun get(url: String): String { calls++; delay(500); return WebFixtures.NEWS }
        }
        val content = KestelWebContent(slow, cache, clock)
        val all = List(5) { async { content.news() } }.awaitAll()
        assertEquals(1, calls)
        assertTrue(all.all { it.value!!.size == 2 && it.error == null })
    }

    @Test
    fun aFullPhoneStillShowsThePage() = runTest {
        val full = object : KeyValueStore {
            override fun getString(key: String): String? = null
            override fun putString(key: String, value: String) = throw IllegalStateException("no space left")
            override fun remove(key: String) {}
        }
        val result = KestelWebContent(FakeFetcher { WebFixtures.NEWS }, JsonCache(full, clock), clock).news()
        assertEquals(2, result.value!!.size)
        assertNull(result.error)
    }

    @Test
    fun anOverloadedSiteIsLeftAloneForAWhile() = runTest {
        var requests = 0
        val client = HttpClient(MockEngine { requests++; if (requests == 1) respond("", HttpStatusCode.ServiceUnavailable, headersOf("Retry-After", "60")) else respond("ok") })
        val fetcher = KestelWebFetcher(client, clock, random = Random(1), sleep = {})
        repeat(5) { assertFailsWith<IOException> { fetcher.get("https://www.kestel.bel.tr/haberler") } }
        assertEquals(1, requests)
        clock.advance(91.seconds) // 60 seconds and at most half as much again
        assertEquals("ok", fetcher.get("https://www.kestel.bel.tr/haberler"))
        assertEquals(2, requests)
    }

    @Test
    fun aClockSetBackDoesNotMakeTheAppWaitForDays() = runTest {
        val sleeps = mutableListOf<Long>()
        val fetcher = KestelWebFetcher(HttpClient(MockEngine { respond("ok") }), clock, sleep = { sleeps += it })
        fetcher.get("https://www.kestel.bel.tr/haberler")
        clock.advance((-3).days)
        fetcher.get("https://www.kestel.bel.tr/haberler")
        assertEquals(listOf(1_000L), sleeps)
    }

    @Test
    fun anEndlessPageIsRefused() = runTest {
        val fetcher = KestelWebFetcher(HttpClient(MockEngine { respond(ByteArray(9 * 1024 * 1024) { 65 }) }), clock)
        assertFailsWith<PageTooLargeException> { fetcher.get("https://www.kestel.bel.tr/haberler") }
    }
}
