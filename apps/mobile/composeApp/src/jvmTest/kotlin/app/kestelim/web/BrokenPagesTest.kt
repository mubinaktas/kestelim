package app.kestelim.web

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.WebFixtures
import app.kestelim.web.source.WebPageFetcher
import java.io.File
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertTrue
import kotlin.time.measureTime
import kotlinx.coroutines.runBlocking

/**
 * The sites belong to others and change without notice. Whatever arrives (cut off, scrambled, doubled), a screen may say that
 * it cannot read the page, but the app must neither close nor hang (K-266). -Dkestelim.pages=<folder> adds real pages.
 */
class BrokenPagesTest {
    private val fixtures = listOf(
        WebFixtures.NEWS, WebFixtures.NEWS_DETAIL, WebFixtures.ANN, WebFixtures.PLANS, WebFixtures.DIR, WebFixtures.MUH, WebFixtures.TEL, WebFixtures.FAQ, WebFixtures.AFAD,
        WebFixtures.MAYOR, WebFixtures.ORG_CHART, WebFixtures.VIDEOS, WebFixtures.HALLS, WebFixtures.EVENTS, WebFixtures.ANIMALS, WebFixtures.PROJECTS, WebFixtures.CARE,
        WebFixtures.DUTY, WebFixtures.SPORTS, WebFixtures.PRAYERS, WebFixtures.QUAKES,
    )
    private val scraps = listOf("<", ">", "\"", "'", "&", "&#99999999999;", "&#xD800;", "</div>", "<div>", "<table><tr>", "<li", "null", "{", "}", "[", "]", "-1", "99999999999999999999", "31.02.2026", "\u0000", "\uD83D", "İı", "")

    private fun Random.broken(page: String): String {
        var s = page
        repeat(1 + nextInt(6)) {
            val a = nextInt(s.length + 1)
            val b = (a + nextInt(1 + minOf(400, s.length - a))).coerceAtMost(s.length)
            s = when (nextInt(5)) {
                0 -> s.substring(0, a)
                1 -> s.removeRange(a, b)
                2 -> s.replaceRange(a, minOf(b, a + 3).coerceAtLeast(a), scraps[nextInt(scraps.size)])
                3 -> s.substring(0, b) + s.substring(a)
                else -> s.replace(Regex("[0-9]").find(s, a)?.value ?: "1", scraps[nextInt(scraps.size)])
            }
            if (s.length > 2_000_000) s = s.substring(0, 2_000_000)
        }
        return s
    }

    /** Every screen's question, with [page] for an answer. A failure is a result; anything thrown is a closed app. */
    private suspend fun askAll(page: String) {
        val web = KestelWebContent(object : WebPageFetcher { override suspend fun get(url: String) = page }, JsonCache(InMemoryKeyValueStore()), FakeClock(instant("2026-12-28T09:00:00Z")))
        listOf<suspend () -> Any?>(
            { web.news() }, { web.announcements() }, { web.zoningPlans() }, { web.directorates() }, { web.mukhtars() }, { web.phoneDirectory() }, { web.faq() }, { web.assemblyAreas() },
            { web.mayor() }, { web.orgChart() }, { web.publicSpots() }, { web.halls() }, { web.events() }, { web.projects() }, { web.cats() }, { web.care() }, { web.dutyPharmacies() },
            { web.weather() }, { web.prayerTimes() }, { web.quakes() }, { web.markets() }, { web.openAreas() }, { web.photos() }, { web.sportsCentres() }, { web.books("a") },
            { web.search("a") }, { web.libraryUse() }, { web.paymentUrl() }, { web.page("https://www.kestel.bel.tr/haberler/x") },
        ).forEach { it() }
    }

    @Test
    fun brokenPagesNeitherCloseNorHangTheApp() = runBlocking {
        val real = System.getProperty("kestelim.pages")?.let { File(it).listFiles()!!.sorted().map(File::readText) }.orEmpty()
        val pages = fixtures + real
        val rounds = if (real.isEmpty()) 12 else 2
        val random = Random(266)
        pages.forEachIndexed { i, page ->
            repeat(rounds) { n ->
                val bad = random.broken(page)
                val took = try { measureTime { askAll(bad) } } catch (e: Throwable) { throw AssertionError("page $i, round $n", e) }
                assertTrue(took.inWholeSeconds < 20, "page $i, round $n took $took")
            }
        }
    }

    /** Thousands of tags that never close must not cost the square of their number. */
    @Test
    fun aPageOfOpenTagsIsReadInTime() = runBlocking {
        listOf("<div class=\"news\">", "<li>", "<a href=\"x\">", "<table><tr><td>").forEach { tag ->
            val took = measureTime { askAll(tag.repeat(20_000)) }
            println("$tag $took")
            assertTrue(took.inWholeSeconds < 20, "$tag took $took")
        }
    }
}
