package app.kestelim.web.source

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.EarlyCopy
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.cache.isFresh
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.coroutines.CoroutineContext
import kotlin.coroutines.cancellation.CancellationException
import kotlin.coroutines.EmptyCoroutineContext
import kotlin.time.Clock
import kotlin.time.Duration
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.plus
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
    /** Where pages are laid out and copies are read: not the thread that draws the screen (K-209). */
    private val work: CoroutineContext = EmptyCoroutineContext,
    private val panelDuty: PanelDuty? = null,
) {
    /** The last opened pages are one entry in the store: one change at a time. */
    private val pagesLock = Mutex()

    /** Pages the user kept (K-199). */
    val saved = SavedPages(cache)

    /** The text size the user chose for articles (K-205). */
    val readingSize = ReadingSize(cache)
    val quick = QuickChoice(cache)
    val myPlace = MyPlace(cache)
    val locating = Locating(cache)
    val visited = Visited(cache)
    val papers = Papers(cache)
    val reports = SentReports(cache)
    val searches = RecentSearches(cache)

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
        single("afad", "/sayfa/afad", TableContent.serializer(), parse = WebParsers::table)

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

    /** What the panel says about now and the coming night (K-303); null without a server. */
    private suspend fun fromPanel(): CachedResult<DutyList>? {
        val panel = panelDuty ?: return null
        val saved = cache.read(PANEL_DUTY, DutyList.serializer())
        if (saved != null && clock.isFresh(saved.savedAt, freshFor)) return CachedResult(saved.value, saved.savedAt, error = null)
        return lockOf(PANEL_DUTY).withLock {
            cache.fetchOrCached(PANEL_DUTY, DutyList.serializer(), clock) {
                apiCall {
                    val at = clock.now()
                    DutyList(published = true, fetchedAtMs = at.toEpochMilliseconds(), pharmacies = (panel.now() + panel.on(KestelTime.date(at))).distinctBy { it.name to it.startMs })
                }
            }
        }
    }

    /** Pharmacies on duty (K-210): the first source that knows who is open now; what each says is kept apart. */
    suspend fun dutyPharmacies(): CachedResult<DutyList> {
        fromPanel()?.let { if (DutyPharmacies.answers(it.value, clock.now().toEpochMilliseconds())) return it }
        val sources = listOf(
            Triple("duty3", DutyVisitBursa.URL, DutyVisitBursa::parse),
            Triple("duty", DutyChamber.URL, DutyChamber::parse),
            Triple("duty2", DutyPharmacies.URL) { json: String, _: Long -> DutyPharmacies.parse(json) },
        )
        var all: CachedResult<DutyList>? = null
        for ((key, url, parse) in sources) {
            val kept = cache.read("web.$key", DutyList.serializer())?.value
            val said = single(key, url, DutyList.serializer()) { page, _, now -> parse(page, now)?.let { DutyPharmacies.merge(it, kept, now) } }
            if (DutyPharmacies.answers(said.value, clock.now().toEpochMilliseconds())) return said
            all = all?.let { together(it, said) } ?: said
        }
        val said = all!!
        // None knows about today: the list of the coming days, read on a day before, does (K-300).
        val now = clock.now().toEpochMilliseconds()
        if (!DutyPharmacies.answers(said.value, now)) {
            val before = cache.read(DUTY_AHEAD, ListSerializer(DutyPharmacy.serializer()))
            val today = before?.value.orEmpty().filter { !it.isOver(now) && it.startMs != null && it.startMs - now < 24 * 3_600_000L }
            if (before != null && today.isNotEmpty()) {
                val list = DutyList(published = true, fetchedAtMs = before.savedAt.toEpochMilliseconds(), pharmacies = today)
                return CachedResult(said.value?.let { DutyPharmacies.join(list, it) } ?: list, before.savedAt, null)
            }
        }
        return said
    }

    private fun together(a: CachedResult<DutyList>, b: CachedResult<DutyList>): CachedResult<DutyList> {
        val x = a.value ?: return b
        val y = b.value ?: return a
        val from = if (b.error == null) b else a
        return CachedResult(DutyPharmacies.join(x, y), from.savedAt, from.error)
    }

    /**
     * Who is on duty on the coming days (K-295), from tomorrow on. The Chamber gives out its list up to some day, so the
     * first empty day ends the asking. When a later day cannot be read, the days before it are still shown.
     */
    suspend fun dutyAhead(): CachedResult<List<DutyPharmacy>> = withContext(work) {
        val key = DUTY_AHEAD
        val list = ListSerializer(DutyPharmacy.serializer())
        val today = KestelTime.date(clock.now())
        val saved = cache.read(key, list)
        if (saved != null && clock.isFresh(saved.savedAt, DUTY_AHEAD_FRESH) && KestelTime.date(saved.savedAt) == today) return@withContext CachedResult(saved.value, saved.savedAt, error = null)
        lockOf(key).withLock {
            cache.fetchOrCached(key, list, clock) {
                apiCall {
                    // A panel's list may have a gap; the days around it are still told.
                    val ours = panelDuty?.let { p -> runCatching { (1..DUTY_DAYS).flatMap { p.on(today.plus(it, DateTimeUnit.DAY)) } }.onFailure { if (it is CancellationException) throw it }.getOrNull() }.orEmpty()
                    if (ours.isNotEmpty()) return@apiCall ours.distinctBy { it.name to it.startMs }.sortedBy { it.startMs }
                    val read = mutableListOf<DutyPharmacy>()
                    for (n in 1..DUTY_DAYS) {
                        val date = today.plus(n, DateTimeUnit.DAY)
                        val day = try {
                            DutyChamber.parseDay(fetcher.dutyOn(date), date) ?: throw UnrecognisedPageException(DutyChamber.URL)
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            if (read.isEmpty()) throw e else break
                        }
                        if (day.isEmpty()) break
                        read += day
                    }
                    read.distinctBy { it.name to it.startMs }.sortedBy { it.startMs }
                }
            }
        }
    }

    /** The weather (K-216). The service asks not to be read more often than its forecast changes. */
    suspend fun weather(): CachedResult<Weather> = single("weather", WeatherSource.URL, Weather.serializer(), 60.minutes) { json, _, _ -> WeatherSource.parse(json) }

    /** Prayer times (K-217). The page holds the coming month at least, so it is read twice a month. */
    suspend fun prayerTimes(): CachedResult<PrayerTimes> =
        single("prayers", PrayerPage.URL, PrayerTimes.serializer(), 15.days) { html, _, _ -> PrayerPage.parse(html, KestelTime.date(clock.now())) }

    suspend fun quakes(): CachedResult<List<Quake>> =
        single("quakes", QuakeSource.url(KestelTime.date(clock.now())), ListSerializer(Quake.serializer()), 5.minutes) { json, _, _ -> QuakeSource.parse(json) }

    /** Street markets (K-230). The list changes about once a year. */
    suspend fun markets(): CachedResult<List<Market>> = single("markets3", BursaOpenData.MARKETS, ListSerializer(Market.serializer()), 3.days) { json, _, _ -> BursaOpenData.markets(json)?.ifEmpty { null } }

    /** Assembly areas of the metropolitan municipality's list; the page of the town's own site has about half of them. */
    suspend fun openAreas(): CachedResult<List<OpenArea>> = single("areas", BursaOpenData.ASSEMBLY, ListSerializer(OpenArea.serializer()), 15.days) { json, _, _ -> BursaOpenData.assembly(json)?.ifEmpty { null } }

    /** Photos of Kestel in full size, from the slider of the site's home page (K-216). */
    suspend fun photos(): CachedResult<List<String>> = list("photos", "/", String.serializer()) { html, _, _ -> SpecialPages.slides(html) }

    /** Sports halls of the municipality's club (K-211). */
    suspend fun sportsCentres() = list("sports", "${SportsPages.SITE}/", SportsCentre.serializer()) { html, _, _ -> SportsPages.centres(html) }

    /** The municipal library's catalogue. Neither the words nor the answer is kept on the device. */
    suspend fun books(words: String): ApiResult<List<BookItem>> = call {
        val url = "${ServicePages.LIBRARY}/cgi-bin/koha/opac-search.pl?count=${ServicePages.MAX_BOOKS}&sort_by=relevance&format=rss&q=" + ExternalLinks.percentEncode(words.trim())
        ServicePages.books(fetcher.get(url)) ?: throw UnrecognisedPageException(url)
    }

    /** Only the live figure is worth showing: it is never kept. */
    suspend fun libraryUse(): Int? = when (val r = call { ServicePages.libraryUse(fetcher.get(ServicePages.LIBRARY_DESKS)) }) { is ApiResult.Success -> r.value; else -> null }

    suspend fun copies(book: BookItem): ApiResult<List<BookCopy>> =
        call { ServicePages.copies(fetcher.get(book.url)) ?: throw UnrecognisedPageException(book.url) }

    /** The site's own search, asked the way its search box asks (K-193). Nothing is kept on the device. */
    suspend fun search(keyword: String): ApiResult<List<SearchHit>> =
        call { WebParsers.searchHits(fetcher.get("${WebParsers.BASE}/arama?keyword=" + ExternalLinks.percentEncode(keyword.trim()))) }

    /**
     * Any content page of the site by its address (K-190, K-192). The last [MAX_PAGES] opened ones are kept
     * for reading offline; older ones are dropped so the phone's storage does not grow without limit.
     */
    suspend fun page(url: String): CachedResult<SitePage> {
        val result = withContext(work) { readPage(url) }
        if (result.error == null) result.value?.let(saved::refresh)
        return result
    }

    private fun recentPages() = cache.read(PAGES, ListSerializer(SitePage.serializer()))?.value.orEmpty()

    private suspend fun readPage(url: String): CachedResult<SitePage> {
        val hit = pagesLock.withLock { recentPages() }.firstOrNull { it.sourceUrl == url } ?: saved.find(url)
        val hitAt = hit?.let { Instant.fromEpochMilliseconds(it.fetchedAtMs) }
        if (hitAt != null && clock.isFresh(hitAt, freshFor)) return CachedResult(hit, hitAt, error = null)
        if (hit != null) currentCoroutineContext()[EarlyCopy]?.show?.invoke(hit)
        val result = apiCall {
            SitePageParser.parse(fetcher.get(url), url, clock.now().toEpochMilliseconds()) ?: throw UnrecognisedPageException(url)
        }
        return when (result) {
            is ApiResult.Success -> {
                pagesLock.withLock {
                    val kept = (listOf(result.value) + recentPages().filter { it.sourceUrl != url }).take(MAX_PAGES)
                    cache.write(PAGES, ListSerializer(SitePage.serializer()), kept)
                }
                CachedResult(result.value, clock.now(), error = null)
            }
            is ApiResult.Failure -> CachedResult(hit, hitAt, result.error)
        }
    }

    /** The online payment page as linked from the site's home page now, or null when it cannot be read. */
    suspend fun paymentUrl(): String? {
        payment?.let { return it }
        val result = call { WebParsers.paymentUrl(fetcher.get(WebParsers.BASE + "/")) }
        return (result as? ApiResult.Success)?.value?.also { payment = it }
    }

    private var payment: String? = null

    /** Deletes everything this class keeps on the phone: saved items, offline copies, new marks (K-201). */
    fun forget() {
        saved.clear()
        marks.clear()
        readingSize.clear()
        quick.clear()
        myPlace.set(null)
        locating.set(null)
        visited.clear()
        papers.clear()
        reports.clear()
        searches.clear()
        covers.clear()
        (KEYS + (1..MAX_NEWS_PAGES).map { "news.$it" }).forEach { cache.remove("web.$it") }
        cache.remove(PAGES)
    }

    private suspend fun <T> call(block: suspend () -> T): ApiResult<T> = withContext(work) { apiCall(block) }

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
        maxAge: Duration = freshFor,
        parse: (String, String, Long) -> T?,
    ): CachedResult<T> = load("web.$key", serializer, path, maxAge) { html, url, at ->
        parse(html, url, at) ?: throw UnrecognisedPageException(url)
    }

    private suspend fun <R> load(
        key: String,
        serializer: KSerializer<R>,
        path: String,
        maxAge: Duration = freshFor,
        parse: (String, String, Long) -> R,
    ): CachedResult<R> = withContext(work) {
        val saved = cache.read(key, serializer)
        if (saved != null && clock.isFresh(saved.savedAt, maxAge)) {
            return@withContext CachedResult(saved.value, saved.savedAt, error = null)
        }
        if (saved != null) currentCoroutineContext()[EarlyCopy]?.show?.invoke(saved.value as Any)
        val url = if (path.startsWith("https://")) path else WebParsers.BASE + path
        lockOf(key).withLock {
            // Another screen may have read the same page while this one waited: one question to the site is enough (K-266).
            cache.read(key, serializer)?.takeIf { clock.isFresh(it.savedAt, maxAge) }?.let { return@withLock CachedResult(it.value, it.savedAt, error = null) }
            cache.fetchOrCached(key, serializer, clock) {
                apiCall { parse(fetcher.get(url), url, clock.now().toEpochMilliseconds()) }
            }
        }
    }

    private val locksLock = Mutex()
    private val locks = mutableMapOf<String, Mutex>()
    private suspend fun lockOf(key: String): Mutex = locksLock.withLock { locks.getOrPut(key) { Mutex() } }

    private companion object {
        const val PAGES = "web.pages"
        const val MAX_PAGES = 24
        const val DUTY_DAYS = 7
        private const val DUTY_AHEAD = "web.dutyahead"
        private const val PANEL_DUTY = "web.duty0"
        val DUTY_AHEAD_FRESH = 6.hours
        const val MAX_NEWS_PAGES = 50

        /** Every key given to [list] and [single]; the test of [forget] fails when one is missing. */
        val KEYS = listOf("announcements", "plans", "directorates", "mukhtars", "phones", "faq", "afad", "mayor", "org", "spots", "halls", "events", "projects", "cats", "dogs", "care", "duty0", "duty3", "duty", "duty2", "dutyahead", "sports", "weather", "photos", "prayers", "quakes", "markets", "markets2", "markets3", "areas")
    }
}
