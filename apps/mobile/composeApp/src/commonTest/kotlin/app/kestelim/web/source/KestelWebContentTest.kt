package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpStatusCode
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.minutes
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

private class FakeFetcher(var page: () -> String) : WebPageFetcher {
    var calls = 0
    val urls = mutableListOf<String>()
    override suspend fun get(url: String): String {
        calls++
        urls += url
        return page()
    }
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
    fun staleCopyIsRefreshed() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        val content = KestelWebContent(fetcher, cache, clock)
        content.news()
        clock.advance(20.minutes)
        content.news()
        assertEquals(2, fetcher.calls)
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
    fun searchUsesTheSitesOwnEndpointAndSkipsShortKeywords() = runTest {
        val fetcher = FakeFetcher { WebFixtures.SEARCH }
        val content = KestelWebContent(fetcher, cache, clock)
        assertEquals(0, (content.search(" k ") as app.kestelim.data.remote.ApiResult.Success).value.size)
        assertEquals(0, fetcher.calls)
        val hits = (content.search("kestel bahçe") as app.kestelim.data.remote.ApiResult.Success).value
        assertEquals(3, hits.size)
        assertEquals("https://www.kestel.bel.tr/arama?keyword=kestel%20bah%C3%A7e", fetcher.urls.single())
    }

    @Test
    fun articleIsReadFromItsOwnPageAndStaysAvailableOffline() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS_PAGE }
        val content = KestelWebContent(fetcher, cache, clock)
        val ref = ArticleRef(ArticleKind.NEWS, "ornek")
        assertEquals("[ÖRNEK] Haber başlığı", content.article(ref).value!!.title)
        assertEquals("https://www.kestel.bel.tr/haberler/ornek", fetcher.urls.single())
        clock.advance(30.minutes)
        fetcher.page = { throw IOException("offline") }
        val offline = content.article(ref)
        assertTrue(offline.isFromCache)
        assertEquals("[ÖRNEK] Haber başlığı", offline.value!!.title)
    }

    @Test
    fun onlyTheLastOpenedArticlesAreKept() = runTest {
        val content = KestelWebContent(FakeFetcher { WebFixtures.NEWS_PAGE }, cache, clock)
        repeat(KestelWebContent.MAX_SAVED_ARTICLES + 2) { content.article(ArticleRef(ArticleKind.NEWS, "h$it")) }
        assertNull(cache.read("web.article.haberler.h0", Article.serializer()))
        assertNull(cache.read("web.article.haberler.h1", Article.serializer()))
        assertNotNull(cache.read("web.article.haberler.h2", Article.serializer()))
    }

    @Test
    fun secondNewsPageUsesPageParameter() = runTest {
        val fetcher = FakeFetcher { WebFixtures.NEWS }
        KestelWebContent(fetcher, cache, clock).news(page = 2)
        assertEquals("https://www.kestel.bel.tr/haberler?page=2", fetcher.urls.single())
    }
}

class KestelWebFetcherTest {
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
}
