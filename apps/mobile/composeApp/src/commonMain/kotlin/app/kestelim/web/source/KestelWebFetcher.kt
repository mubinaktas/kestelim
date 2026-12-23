package app.kestelim.web.source

import app.kestelim.data.remote.HttpStatusException
import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpHeaders
import io.ktor.http.isSuccess
import io.ktor.http.Url
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlin.time.Clock

/** Reads one public page of kestel.bel.tr. Only GET; there is no way to send data through this interface. */
interface WebPageFetcher {
    suspend fun get(url: String): String
}

/**
 * Polite fetcher (K-180): only the municipality's own sites, its sports club's (K-211) and the duty pharmacy service (K-210) and the weather, prayer time and earthquake services (K-216, K-217) and the metropolitan municipality's open data (K-230), see [HOSTS], at most one request per second to each of them, an
 * identifying User-Agent. Caching lives one level up ([KestelWebContent]) so a page is not read again within the
 * freshness window.
 */
class KestelWebFetcher(
    private val client: HttpClient,
    private val clock: Clock = Clock.System,
    private val minIntervalMs: Long = 1_000,
    private val sleep: suspend (Long) -> Unit = { delay(it) },
) : WebPageFetcher {
    private class Turn(val gate: Mutex = Mutex(), var lastAtMs: Long = Long.MIN_VALUE / 2)
    /** One queue per site, so a slow site does not hold up the others. */
    private val turns = HOSTS.associateWith { Turn() }

    override suspend fun get(url: String): String {
        require(isAllowed(url)) { "Only pages of $HOSTS are read" }
        val turn = turns.getValue(Url(url).host)
        turn.gate.withLock {
            val wait = turn.lastAtMs + minIntervalMs - clock.now().toEpochMilliseconds()
            if (wait > 0) sleep(wait)
            turn.lastAtMs = clock.now().toEpochMilliseconds()
        }
        val response = client.get(url) { header(HttpHeaders.UserAgent, USER_AGENT) }
        if (!response.status.isSuccess()) throw HttpStatusException(response.status.value)
        return response.bodyAsText()
    }

    companion object {
        private val HOSTS = setOf("www.kestel.bel.tr", "kutuphane.kestel.bel.tr", "sahiplen.kestel.bel.tr", "kesteledeger.com", "www.kestelbelediyespor.com", "eczaneadresi.com", "api.met.no", "namazvakitleri.diyanet.gov.tr", "servisnet.afad.gov.tr", "bapi.bursa.bel.tr")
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
