package app.kestelim.web.source

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.core.ExternalLinks
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlin.time.Duration.Companion.minutes
import kotlinx.serialization.KSerializer
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer

/** Thrown when a page loads but no longer looks like the page we know (the site changed). */
class UnrecognisedPageException(url: String) : Exception("Page layout not recognised: $url")

/**
 * Content read from the official site, with the last good copy kept on the phone (K-184): a page is read at most
 * once per [freshFor]; if the network fails, or the page loads but no longer parses, the saved copy is returned
 * together with the reason, never an empty list in its place.
 */
class KestelWebContent(
    private val fetcher: WebPageFetcher,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
    private val freshFor: kotlin.time.Duration = 15.minutes,
) {
    suspend fun news(page: Int = 1) = list("news.$page", "/haberler" + if (page > 1) "?page=$page" else "", NewsItem.serializer(), WebParsers::news)
    suspend fun announcements() = list("announcements", "/duyurular", LinkItem.serializer(), WebParsers::titledCards)
    suspend fun zoningPlans() = list("plans", "/imarplanlari", LinkItem.serializer(), WebParsers::titledCards)
    suspend fun directorates() = list("directorates", "/mudurlukler", LinkItem.serializer(), WebParsers::linkList)
    suspend fun tenderCategories() = list("tenders", "/ihale-kategorileri", LinkItem.serializer(), WebParsers::linkList)
    suspend fun mukhtars() = list("mukhtars", "/muhtarliklar", MukhtarItem.serializer(), WebParsers::mukhtars)
    suspend fun phoneDirectory() = list("phones", "/sayfa/telefon-rehberi", PhoneEntry.serializer(), WebParsers::phoneDirectory)
    suspend fun faq() = list("faq", "/sss", FaqItem.serializer(), WebParsers::faq)

    /**
     * The site's own search (`/arama?keyword=`), as the site's search box does. Not cached: each call is one polite
     * request (the fetcher spaces them). Keywords shorter than 2 characters are not sent.
     */
    suspend fun search(keyword: String): ApiResult<List<SearchHit>> {
        val q = keyword.trim()
        if (q.length < 2) return ApiResult.Success(emptyList())
        val url = WebParsers.BASE + "/arama?keyword=" + ExternalLinks.percentEncode(q)
        return apiCall { WebParsers.searchHits(fetcher.get(url), url, clock.now().toEpochMilliseconds()) }
    }

    /**
     * One news or announcement page. The last [MAX_SAVED_ARTICLES] opened pages stay on the phone for offline
     * reading; older ones are dropped so the storage does not grow without limit.
     */
    suspend fun article(ref: ArticleRef): CachedResult<Article> {
        val key = "article.${ref.kind.segment}.${ref.slug}"
        val result = load("web.$key", Article.serializer(), ref.path) { html, url, at ->
            WebParsers.article(html, url, at) ?: throw UnrecognisedPageException(url)
        }
        if (result.value != null) remember("web.$key")
        return result
    }

    private fun remember(key: String) {
        val saved = cache.read(ARTICLE_INDEX, ListSerializer(String.serializer()))?.value.orEmpty()
        val next = saved - key + key
        next.dropLast(MAX_SAVED_ARTICLES).forEach(cache::remove)
        cache.write(ARTICLE_INDEX, ListSerializer(String.serializer()), next.takeLast(MAX_SAVED_ARTICLES))
    }

    suspend fun assemblyAreas(): CachedResult<TableContent> =
        single("afad", "/sayfa/afad", TableContent.serializer(), WebParsers::table)

    suspend fun staticPage(slug: String): CachedResult<PageText> =
        single("page.$slug", "/sayfa/$slug", PageText.serializer(), WebParsers::pageText)

    private suspend fun <T> list(
        key: String,
        path: String,
        item: KSerializer<T>,
        parse: (String, String, Long) -> List<T>,
    ): CachedResult<List<T>> = load("web.$key", ListSerializer(item), path) { html, url, at ->
        parse(html, url, at).also { if (it.isEmpty()) throw UnrecognisedPageException(url) }
    }

    private suspend fun <T : Any> single(
        key: String,
        path: String,
        serializer: KSerializer<T>,
        parse: (String, String, Long) -> T?,
    ): CachedResult<T> = load("web.$key", serializer, path) { html, url, at ->
        parse(html, url, at) ?: throw UnrecognisedPageException(url)
    }

    private suspend fun <R> load(
        key: String,
        serializer: KSerializer<R>,
        path: String,
        parse: (String, String, Long) -> R,
    ): CachedResult<R> {
        val saved = cache.read(key, serializer)
        if (saved != null && clock.now() - saved.savedAt < freshFor) {
            return CachedResult(saved.value, saved.savedAt, error = null)
        }
        val url = WebParsers.BASE + path
        return cache.fetchOrCached(key, serializer, clock) {
            apiCall { parse(fetcher.get(url), url, clock.now().toEpochMilliseconds()) }
        }
    }

    companion object {
        const val MAX_SAVED_ARTICLES = 30
        private const val ARTICLE_INDEX = "web.article.index"
    }
}
