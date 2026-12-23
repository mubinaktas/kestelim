package app.kestelim.web.source

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import kotlinx.serialization.KSerializer
import kotlinx.serialization.builtins.ListSerializer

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
    /** Pages the user kept (K-199). */
    val saved = SavedPages(cache)

    /** The text size the user chose for articles (K-205). */
    val readingSize = ReadingSize(cache)

    /** Pictures of the announcements (K-206). */
    val covers = Covers(cache) { page(it).value }

    /** What is new since the last visit (K-200). */
    val marks = NewMarks(cache, clock)

    suspend fun news(page: Int = 1) = list("news.$page", "/haberler" + if (page > 1) "?page=$page" else "", NewsItem.serializer(), WebParsers::news)
        .also { r -> if (page == 1) r.value?.let { l -> marks.observe(NewMarks.NEWS, l.map { it.url }) } }
    suspend fun announcements() = list("announcements", "/duyurular", LinkItem.serializer(), WebParsers::titledCards)
        .also { r -> r.value?.let { l -> marks.observe(NewMarks.ANNOUNCEMENTS, l.map { it.url }) } }
    suspend fun zoningPlans() = list("plans", "/imarplanlari", LinkItem.serializer(), WebParsers::titledCards)
    suspend fun directorates() = list("directorates", "/mudurlukler", LinkItem.serializer(), WebParsers::linkList)
    suspend fun mukhtars() = list("mukhtars", "/muhtarliklar", MukhtarItem.serializer(), WebParsers::mukhtars)
    suspend fun phoneDirectory() = list("phones", "/sayfa/telefon-rehberi", PhoneEntry.serializer(), WebParsers::phoneDirectory)
    suspend fun faq() = list("faq", "/sss", FaqItem.serializer(), WebParsers::faq)

    suspend fun assemblyAreas(): CachedResult<TableContent> =
        single("afad", "/sayfa/afad", TableContent.serializer(), WebParsers::table)

    /** The mayor's panel stands in the source of every page; the contact page is one of the smaller ones. */
    suspend fun mayor(): CachedResult<MayorProfile> =
        single("mayor", "/iletisim", MayorProfile.serializer()) { html, _, _ -> SpecialPages.mayor(html) }

    suspend fun orgChart(): CachedResult<OrgUnit> =
        single("org", "/organizasyonsemasi", OrgUnit.serializer()) { html, _, _ -> SpecialPages.orgChart(html) }

    suspend fun publicSpots(): CachedResult<List<VideoItem>> =
        list("spots", "/videolar/kamu-spotu/1", VideoItem.serializer()) { html, _, _ -> SpecialPages.videos(html) }

    suspend fun halls(): CachedResult<HallCalendars> =
        single("halls", "/rezervasyon", HallCalendars.serializer()) { html, _, _ -> SpecialPages.halls(html, KestelTime.date(clock.now())) }

    /** Culture and arts events, newest first (K-207). */
    suspend fun events(): CachedResult<List<EventItem>> =
        list("events", "${ServicePages.EVENTS}/tr/etkinlikler/kultur-sanat", EventItem.serializer()) { html, _, _ -> ServicePages.events(html) }

    suspend fun projects() = list("projects", "${ServicePages.EVENTS}/tr/projelerimiz", ProjectItem.serializer()) { html, _, _ -> ServicePages.projects(html) }

    /** Cats or dogs waiting for a home. */
    suspend fun cats() = animals("cats", "kedi")
    suspend fun dogs() = animals("dogs", "kopek")
    suspend fun care() = list("care", "${ServicePages.ANIMALS}/tr/bilgilendirmeler", CareItem.serializer()) { html, _, _ -> ServicePages.care(html) }
    private suspend fun animals(key: String, category: String): CachedResult<List<AnimalItem>> =
        list(key, "${ServicePages.ANIMALS}/tr/kategoriler/$category", AnimalItem.serializer()) { html, _, _ -> ServicePages.animals(html) }

    /** The municipal library's catalogue. Neither the words nor the answer is kept on the device. */
    suspend fun books(words: String): ApiResult<List<BookItem>> = apiCall {
        val url = "${ServicePages.LIBRARY}/cgi-bin/koha/opac-search.pl?count=${ServicePages.MAX_BOOKS}&sort_by=relevance&format=rss&q=" + ExternalLinks.percentEncode(words.trim())
        ServicePages.books(fetcher.get(url)) ?: throw UnrecognisedPageException(url)
    }

    suspend fun copies(book: BookItem): ApiResult<List<BookCopy>> =
        apiCall { ServicePages.copies(fetcher.get(book.url)) ?: throw UnrecognisedPageException(book.url) }

    /** The site's own search, asked the way its search box asks (K-193). Nothing is kept on the device. */
    suspend fun search(keyword: String): ApiResult<List<SearchHit>> =
        apiCall { WebParsers.searchHits(fetcher.get("${WebParsers.BASE}/arama?keyword=" + ExternalLinks.percentEncode(keyword.trim()))) }

    /**
     * Any content page of the site by its address (K-190, K-192). The last [MAX_PAGES] opened ones are kept
     * for reading offline; older ones are dropped so the phone's storage does not grow without limit.
     */
    suspend fun page(url: String): CachedResult<SitePage> {
        val recent = cache.read(PAGES, ListSerializer(SitePage.serializer()))?.value.orEmpty()
        val hit = recent.firstOrNull { it.sourceUrl == url } ?: saved.find(url)
        val hitAt = hit?.let { Instant.fromEpochMilliseconds(it.fetchedAtMs) }
        if (hitAt != null && clock.now() - hitAt < freshFor) return CachedResult(hit, hitAt, error = null)
        val result = apiCall {
            SitePageParser.parse(fetcher.get(url), url, clock.now().toEpochMilliseconds()) ?: throw UnrecognisedPageException(url)
        }
        return when (result) {
            is ApiResult.Success -> {
                val kept = (listOf(result.value) + recent.filter { it.sourceUrl != url }).take(MAX_PAGES)
                cache.write(PAGES, ListSerializer(SitePage.serializer()), kept)
                saved.refresh(result.value)
                CachedResult(result.value, clock.now(), error = null)
            }
            is ApiResult.Failure -> CachedResult(hit, hitAt, result.error)
        }
    }

    /** The online payment page as linked from the site's home page now, or null when it cannot be read. */
    suspend fun paymentUrl(): String? {
        payment?.let { return it }
        val result = apiCall { WebParsers.paymentUrl(fetcher.get(WebParsers.BASE + "/")) }
        return (result as? ApiResult.Success)?.value?.also { payment = it }
    }

    private var payment: String? = null

    /** Deletes everything this class keeps on the phone: saved items, offline copies, new marks (K-201). */
    fun forget() {
        saved.clear()
        marks.clear()
        readingSize.clear()
        covers.clear()
        (KEYS + (1..MAX_NEWS_PAGES).map { "news.$it" }).forEach { cache.remove("web.$it") }
        cache.remove(PAGES)
    }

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
        val url = if (path.startsWith("https://")) path else WebParsers.BASE + path
        return cache.fetchOrCached(key, serializer, clock) {
            apiCall { parse(fetcher.get(url), url, clock.now().toEpochMilliseconds()) }
        }
    }

    private companion object {
        const val PAGES = "web.pages"
        const val MAX_PAGES = 24
        const val MAX_NEWS_PAGES = 50

        /** Every key given to [list] and [single]; the test of [forget] fails when one is missing. */
        val KEYS = listOf("announcements", "plans", "directorates", "mukhtars", "phones", "faq", "afad", "mayor", "org", "spots", "halls", "events", "projects", "cats", "dogs", "care")
    }
}
