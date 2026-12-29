package app.kestelim.web

import app.kestelim.core.time.KestelTime
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.web.source.ImportantDays
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.KestelWebFetcher
import app.kestelim.web.source.TourismMap
import app.kestelim.web.source.createPageHttpClient
import app.kestelim.web.ui.PlacePhotos
import kotlin.test.Test
import kotlin.test.assertTrue
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext

/**
 * Asks every morning whether the app can still read what it shows (K-261), with the app's own code. Never part of the
 * ordinary tests: only with KESTELIM_DAILY=<report file>. Only GET, one request a second to a site. The two sites whose
 * robots.txt turns programs away (kesteledeger.com, sahiplen.kestel.bel.tr) and the library's catalogue are left out.
 */
class DailySourceCheck {
    private companion object {
        /** The state's list comes out during the morning; the duty itself begins in the evening. */
        const val LATER = "bugünün listesi henüz yayımlanmadı, öğleden sonra yeniden bakılacak"
    }

    private class Check(val name: String, val ask: suspend () -> String?)

    @Test
    fun everySourceCanBeRead() {
        val report = java.io.File(System.getenv("KESTELIM_DAILY") ?: return)
        val now = Clock.System.now()
        val today = KestelTime.date(now)
        val fetcher = KestelWebFetcher(createPageHttpClient(LiveSiteCheck().network()))
        // A new store for every question: a saved copy must not hide a page that cannot be read.
        fun web() = KestelWebContent(fetcher, JsonCache(InMemoryKeyValueStore(), Clock.System))
        fun <T> CachedResult<T>.wrong(why: (T) -> String?): String? = value?.let(why) ?: if (value == null) "okunamadı ($error)" else null

        val checks = listOf(
            Check("Nöbetçi eczane") {
                web().dutyPharmacies().wrong { d ->
                    when {
                        d.published && d.pharmacies.isEmpty() -> "bugünün listesi boş"
                        !d.published -> if (KestelTime.local(now).hour < 14) LATER else "bugünün listesi hâlâ yayımlanmadı"
                        d.pharmacies.all { it.isOver(now.toEpochMilliseconds()) } -> "liste eski"
                        else -> null
                    }
                }
            },
            // The Chamber gives out its list up to some day, so on the last day there may be none.
            Check("Önümüzdeki günlerin nöbetleri") { web().dutyAhead().wrong { l -> l.forEach { println("${it.name} ${it.startMs}") }; null } },
            Check("Haberler") { web().news().wrong { null } },
            Check("Duyurular") { web().announcements().wrong { null } },
            Check("Müdürlükler") { web().directorates().wrong { null } },
            Check("Muhtarlar") { web().mukhtars().wrong { l -> "yalnız ${l.size} muhtar okundu".takeIf { l.size < 30 } } },
            Check("Telefon rehberi") { web().phoneDirectory().wrong { null } },
            Check("Başkan") { web().mayor().wrong { null } },
            Check("Salon takvimi") { web().halls().wrong { null } },
            Check("Ana sayfa fotoğrafları") { web().photos().wrong { null } },
            Check("Spor salonları") { web().sportsCentres().wrong { null } },
            Check("Hava durumu") { web().weather().wrong { w -> "şu anki saat yok".takeIf { w.at(now.toEpochMilliseconds()) == null } } },
            Check("Namaz vakitleri") { web().prayerTimes().wrong { p -> "bugünün vakti yok".takeIf { p.on(today) == null } } },
            Check("Depremler") { web().quakes().wrong { null } },
            Check("Pazar yerleri") { web().markets().wrong { null } },
            Check("Toplanma alanları") { web().openAreas().wrong { null } },
            Check("Önemli günler listesi") { "liste iki ay içinde bitiyor; yeni yılın dinî günleri eklenmeli".takeIf { ImportantDays.coming(KestelTime.date(now + 60.days)).isEmpty() } },
        )
        val lines = runBlocking {
            coroutineScope { (checks.map { async { answer(it) } } + photoChecks()).awaitAll() }
        }
        report.writeText(lines.joinToString("\n") { (name, wrong) -> 
            when (wrong) { null -> "- ✅ $name"; LATER -> "- ⏳ $name: $LATER"; else -> "- ❌ **$name:** $wrong" }
        } + "\n")
        val broken = lines.filter { it.second != null && it.second != LATER }
        assertTrue(broken.isEmpty(), broken.joinToString("\n"))
    }

    /** A second look after a while: a site that was busy for a moment is no news. */
    private suspend fun answer(check: Check): Pair<String, String?> {
        suspend fun ask() = try { check.ask() } catch (e: Exception) { "okunamadı (${e::class.simpleName})" }
        val first = ask()
        if (first == null || first == LATER) return check.name to first
        delay(20_000)
        return check.name to ask()
    }

    /** The villages' photos stand on other people's sites and may be taken down any day. One line for each site. */
    private fun kotlinx.coroutines.CoroutineScope.photoChecks() = TourismMap.ALL.flatMap { p -> PlacePhotos.of(p) }.map { it.url }
        .filter { it.startsWith("https://") && "kesteledeger.com" !in it }.distinct().groupBy { java.net.URI(it).host }
        .map { (host, urls) ->
            async {
                val client = LiveSiteCheck().client()
                suspend fun missing(all: List<String>) = all.filter { url -> delay(1_000); !withContext(Dispatchers.IO) { isPicture(client, url) } }
                var gone = missing(urls)
                if (gone.isNotEmpty()) { delay(20_000); gone = missing(gone) }
                "Köy fotoğrafları, $host (${urls.size})" to if (gone.isEmpty()) null else "açılmayanlar: ${gone.joinToString(" ")}"
            }
        }

    private fun isPicture(client: java.net.http.HttpClient, url: String): Boolean = try {
        val ask = java.net.http.HttpRequest.newBuilder(java.net.URI(url)).header("User-Agent", KestelWebFetcher.USER_AGENT).timeout(java.time.Duration.ofSeconds(20)).build()
        val answer = client.send(ask, java.net.http.HttpResponse.BodyHandlers.ofByteArray())
        answer.statusCode() == 200 && answer.body().size > 5_000 && answer.headers().firstValue("content-type").orElse("").startsWith("image/")
    } catch (e: java.io.IOException) {
        false
    }
}
