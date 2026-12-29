package app.kestelim.web

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.web.source.HtmlScan
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.KestelWebFetcher
import app.kestelim.web.source.SitePage
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.source.WebParsers
import app.kestelim.web.source.createPageHttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertTrue

/**
 * Reads the sites as they are now, page after page, and writes down what the app would not show (K-230). Never part of
 * the ordinary tests: only with KESTELIM_LIVE=<report file>. One request a second, only GET.
 */
class LiveSiteCheck {
    @Test
    fun everyPageIsReadWhole() {
        val report = java.io.File(System.getenv("KESTELIM_LIVE") ?: return)
        report.writeText("")
        fun say(line: String) = report.appendText(line + "\n")
        val raw = mutableMapOf<String, String>()
        val real = KestelWebFetcher(createPageHttpClient(network()))
        val web = KestelWebContent(object : WebPageFetcher {
            override suspend fun get(url: String) = real.get(url).also { raw[url] = it }
        }, JsonCache(InMemoryKeyValueStore(), kotlin.time.Clock.System))
        var bad = 0
        fun <T> CachedResult<T>.told(name: String, count: (T) -> Any): T? {
            val v = value
            if (v == null) bad++
            say("${if (v == null) "YOK " else "tamam"} $name ${v?.let(count) ?: error}")
            return v
        }
        runBlocking {
            val news = (1..3).flatMap { p -> web.news(p).told("haber $p") { it.size }.orEmpty() }
            val announcements = web.announcements().told("duyuru") { it.size }.orEmpty()
            val plans = web.zoningPlans().told("imar") { it.size }.orEmpty()
            val directorates = web.directorates().told("müdürlük") { it.size }.orEmpty()
            web.mukhtars().told("muhtar") { l -> "${l.size}, telefonsuz ${l.count { it.phone == null }}, fotoğrafsız ${l.count { it.photoUrl == null }}" }
            web.phoneDirectory().told("rehber") { l -> "${l.size}, numarasız ${l.count { it.phones.isEmpty() }}" }
            web.faq().told("sss") { it.size }
            web.assemblyAreas().told("afad") { "${it.headers} ${it.rows.size}" }
            web.mayor().told("başkan") { "var" }
            web.orgChart().told("şema") { "var" }
            web.publicSpots().told("spot") { it.size }
            web.halls().told("salon") { "var" }
            web.events().told("etkinlik") { it.size }
            web.projects().told("proje") { it.size }
            web.cats().told("kedi") { it.size }
            web.dogs().told("köpek") { it.size }
            web.care().told("bakım") { it.size }
            web.dutyPharmacies().told("eczane") { it }
            web.weather().told("hava") { "var" }
            web.prayerTimes().told("namaz") { "var" }
            web.quakes().told("deprem") { it.size }
            web.photos().told("foto") { it.size }
            web.markets().told("pazar") { it }
            web.openAreas().told("alanlar") { l -> l.map { it.name to it.district } }
            web.sportsCentres().told("spor") { it.size }
            say("ödeme ${web.paymentUrl() != null} doluluk ${web.libraryUse()}")

            val seen = mutableSetOf<String>()
            val waiting = ArrayDeque((news.take(24).map { it.url } + announcements.map { it.url } + plans.take(12).map { it.url } + directorates.map { it.url }))
            Regex("href=\"(https://www\\.kestel\\.bel\\.tr/[^\"#]+)\"").findAll(raw.getValue(WebParsers.BASE + "/")).map { it.groupValues[1] }
                .filter { "/upload/" !in it && "/assets/" !in it && "/haberler/" !in it && "/imarplani/" !in it }.distinct().forEach { waiting.addLast(it) }
            val own = setOf("haberler", "duyurular", "imarplanlari", "mudurlukler", "muhtarliklar", "sss", "iletisim", "bilgiedinme", "istekveoneri", "organizasyonsemasi", "rezervasyon", "telefon-rehberi", "afad", "1", "nobetci-eczaneler", "nobetci-zabita-listesi")
            while (waiting.isNotEmpty() && seen.size < 260) {
                val url = waiting.removeFirst()
                if (!seen.add(url) || url.trimEnd('/').substringAfterLast('/') in own) continue
                val page = web.page(url).value
                if (page == null) { bad++; say("YOK sayfa $url"); continue }
                say("${missing(raw[url].orEmpty(), page).ifEmpty { "tamam" }} | $url | r${page.images.size} m${page.blocks.size} k${page.people.size} y${page.places.size} b${page.links.size} t${page.tables.size} a${page.folds.size}")
                if (seen.size < 200) page.links.filter { !it.isDocument && it.url.startsWith(WebParsers.BASE) && "/upload/" !in it.url && "?" !in it.url }.take(8).forEach { waiting.addLast(it.url) }
                page.places.take(8).forEach { waiting.addLast(it.url) }
            }
        }
        say("bitti, okunamayan $bad")
        assertTrue(bad == 0, "see $report")
    }

    /** The test engine, handing each request on to the network. */
    internal fun client(): java.net.http.HttpClient {
        val proxy = System.getenv("HTTPS_PROXY")?.let { java.net.URI(it) }
        return java.net.http.HttpClient.newBuilder().followRedirects(java.net.http.HttpClient.Redirect.NORMAL)
            .apply { proxy?.let { proxy(java.net.ProxySelector.of(java.net.InetSocketAddress(it.host, it.port))) } }.build()
    }

    internal fun network(): MockEngine {
        val client = client()
        return MockEngine { request ->
            val ask = java.net.http.HttpRequest.newBuilder(java.net.URI(request.url.toString())).header("User-Agent", KestelWebFetcher.USER_AGENT)
                .apply { (request.body as? io.ktor.http.content.OutgoingContent.ByteArrayContent)?.takeIf { request.method == io.ktor.http.HttpMethod.Post }?.let { header("Content-Type", it.contentType.toString()).POST(java.net.http.HttpRequest.BodyPublishers.ofByteArray(it.bytes())) } }
                .build()
            val answer = client.send(ask, java.net.http.HttpResponse.BodyHandlers.ofString())
            respond(answer.body(), HttpStatusCode.fromValue(answer.statusCode()))
        }
    }

    /** Words in the page's own part of the site that the app shows nowhere. */
    private fun missing(html: String, page: SitePage): String {
        val body = HtmlScan.first(html, "div", "icerik-sayfa-content")?.inner.orEmpty().substringBefore("class=\"share").replace(Regex("<(script|style|select|label)[\\s\\S]*?</\\1>|<!--[\\s\\S]*?-->"), " ").replace(Regex("DİĞER [A-ZÇĞİÖŞÜ]+[\\s\\S]*"), "")
        val shown = buildString {
            append(page.title).append(' ')
            page.blocks.forEach { append(it.text).append(' ') }
            page.people.forEach { append(it.name).append(' ').append(it.detail).append(' ') }
            page.places.forEach { append(it.title).append(' ') }
            page.links.forEach { append(it.title).append(' ').append(it.note).append(' ') }
            (page.tables + page.folds.flatMap { it.tables }).forEach { t -> append((t.headers + t.rows.flatten()).joinToString(" ")).append(' ') }
            page.folds.forEach { f -> append(f.title).append(' '); f.blocks.forEach { append(it.text).append(' ') } }
        }
        val words = Regex("[\\p{L}\\d]{3,}")
        val have = words.findAll(shown).map { it.value }.toSet()
        val lost = words.findAll(HtmlScan.line(body.replace("<", " <"))).map { it.value }.filter { it !in have }.toList()
        return if (lost.size < 4) "" else "EKSİK ${lost.size}: ${lost.take(14).joinToString(" ")}"
    }
}
