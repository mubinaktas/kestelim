package app.kestelim.web.source

import app.kestelim.data.remote.HttpStatusException
import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.forms.FormDataContent
import io.ktor.client.request.prepareRequest
import io.ktor.client.request.setBody
import io.ktor.client.request.header
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsChannel
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.isSuccess
import io.ktor.http.parametersOf
import io.ktor.http.Url
import io.ktor.utils.io.readRemaining
import kotlin.random.Random
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlin.time.Clock
import kotlinx.datetime.LocalDate
import kotlinx.io.readByteArray

class PageTooLargeException(url: String) : Exception("Page too large: $url")

/** Reads public pages. There is no way to send anything of the user's through this interface. */
interface WebPageFetcher {
    suspend fun get(url: String): String

    /** The Chamber's own search "who is on duty on this day" for Kestel (K-295); it only takes a form, and only the day is sent. */
    suspend fun dutyOn(day: LocalDate): String = throw UnsupportedOperationException()
}

/**
 * Polite fetcher (K-180): only the municipality's own sites, its sports club's (K-211) and the Chamber of Pharmacists and the duty pharmacy service (K-210, K-291) and the weather, prayer time and earthquake services (K-216, K-217) and the metropolitan municipality's open data (K-230), see [HOSTS], at most one request per second to each of them, an
 * identifying User-Agent. Caching lives one level up ([KestelWebContent]) so a page is not read again within the
 * freshness window.
 */
class KestelWebFetcher(
    private val client: HttpClient,
    private val clock: Clock = Clock.System,
    private val minIntervalMs: Long = 1_000,
    private val random: Random = Random.Default,
    private val sleep: suspend (Long) -> Unit = { delay(it) },
) : WebPageFetcher {
    private class Turn(val gate: Mutex = Mutex(), var lastAtMs: Long = Long.MIN_VALUE / 2, var restUntilMs: Long = 0)
    /** One queue per site, so a slow site does not hold up the others. */
    private val turns = HOSTS.associateWith { Turn() }

    override suspend fun get(url: String): String = ask(url) {}

    override suspend fun dutyOn(day: LocalDate): String = ask(DutyChamber.URL) {
        method = HttpMethod.Post
        setBody(FormDataContent(parametersOf("tarih1" to listOf("$day"), "ilce" to listOf(DutyChamber.KESTEL), "gnr" to listOf("NÖBET GÖSTER"))))
    }

    private suspend fun ask(url: String, how: HttpRequestBuilder.() -> Unit): String {
        require(isAllowed(url)) { "Only pages of $HOSTS are read" }
        val turn = turns.getValue(Url(url).host)
        turn.gate.withLock {
            val now = clock.now().toEpochMilliseconds()
            // Never longer than the longest rest: the phone's clock may have been set back in between (K-266).
            if (turn.restUntilMs - now in 1..MAX_REST_MS) throw HttpStatusException(HttpStatusCode.ServiceUnavailable.value)
            val wait = (turn.lastAtMs + minIntervalMs - now).coerceAtMost(minIntervalMs)
            if (wait > 0) sleep(wait)
            turn.lastAtMs = clock.now().toEpochMilliseconds()
        }
        return client.prepareRequest(url) { header(HttpHeaders.UserAgent, USER_AGENT); how() }.execute { response ->
            if (response.status == HttpStatusCode.TooManyRequests || response.status == HttpStatusCode.ServiceUnavailable) turn.restUntilMs = clock.now().toEpochMilliseconds() + rest(response)
            if (!response.status.isSuccess()) throw HttpStatusException(response.status.value)
            // A page is well under a megabyte. Something endless (a film behind a page's address) must not fill the memory.
            val bytes = response.bodyAsChannel().readRemaining(MAX_BYTES + 1).readByteArray()
            if (bytes.size > MAX_BYTES) throw PageTooLargeException(url)
            bytes.decodeToString()
        }
    }

    /**
     * How long an overloaded site is left alone (K-266): as long as it asks for, else half a minute. The random part keeps
     * thousands of phones from all coming back in the same second.
     */
    private fun rest(response: HttpResponse): Long {
        val asked = response.headers[HttpHeaders.RetryAfter]?.trim()?.toLongOrNull()?.takeIf { it in 1..MAX_REST_MS / 1_000 }?.times(1_000) ?: 30_000
        return (asked + random.nextLong(asked / 2 + 1)).coerceAtMost(MAX_REST_MS)
    }

    companion object {
        private const val MAX_REST_MS = 10 * 60_000L
        private const val MAX_BYTES = 8L * 1024 * 1024
        private val HOSTS = setOf("www.kestel.bel.tr", "kutuphane.kestel.bel.tr", "sahiplen.kestel.bel.tr", "kesteledeger.com", "www.kestelbelediyespor.com", "visitbursa.org.tr", "www.beo.org.tr", "eczaneadresi.com", "api.met.no", "namazvakitleri.diyanet.gov.tr", "servisnet.afad.gov.tr", "bapi.bursa.bel.tr")
        const val USER_AGENT = "KestelimApp/1.0 (independent citizen app; reads public pages, max 1 request/s)"

        fun isAllowed(url: String): Boolean = try {
            val u = Url(url)
            u.protocol.name == "https" && u.host in HOSTS
        } catch (e: Exception) {
            false
        }
    }
}

/** Plain client for the official pages: no base URL, no JSON, no tokens (nothing of the user's is ever sent). */
fun createPageHttpClient(engine: HttpClientEngine): HttpClient = HttpClient(engine) {
    install(HttpTimeout) {
        connectTimeoutMillis = 10_000
        requestTimeoutMillis = 20_000
        socketTimeoutMillis = 20_000
    }
}
