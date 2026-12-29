package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** The chamber's page (K-291). Names, addresses and numbers are invented; only the page's form is the real one. */
class DutyChamberTest {
    private fun entry(name: String, town: String, hours: String = "29.12.2026 18:00 / 30.12.2026 08:30") = """<div class="col-md-12 nobetci">
        <div class=" col-md-10"><h4 class="red"><strong>$name</strong> - $town</h4>
        <p><i class='fa fa-home main-color'></i> [ÖRNEK] MAH.
           DENEME CAD. NO:1<br><i class='fa fa-phone main-color'></i> <a class="gri" href="tel:0224 000 00 00">0224 000 00 00</a>
        <br><i class="fa fa-map-marker main-color"></i> <a class="gri" href="https://www.google.com/maps?q=40.2001,29.2101" target="_blank">Harita</a>
        <br /> <i class='fa fa-clock-o main-color'></i> <span class="red">$hours</span> nöbetçidir.</p></div></div>"""

    private val page = "<html>" + entry("BAŞKA ECZANESİ", "KELES") + entry("ÖRNEK ECZANESİ", "KESTEL") + "</html>"
    private fun ms(t: String) = instant(t).toEpochMilliseconds()

    @Test
    fun onlyKestelIsReadWithItsHoursAndPlace() {
        val p = DutyChamber.parse(page, 0)!!.pharmacies.single()
        assertEquals("ÖRNEK ECZANESİ", p.name)
        assertEquals("[ÖRNEK] MAH. DENEME CAD. NO:1", p.address)
        assertEquals("+902240000000", p.phone)
        assertEquals(40.2001 to 29.2101, p.lat to p.lng)
        assertEquals(ms("2026-12-29T15:00:00Z") to ms("2026-12-30T05:30:00Z"), p.startMs to p.endMs)
    }

    @Test
    fun aPageOfAnotherFormIsNotTakenForAnEmptyList() {
        assertNull(DutyChamber.parse("<html>Bakımdayız</html>", 0))
        assertNull(DutyChamber.parse(entry("ÖRNEK ECZANESİ", "KESTEL", hours = "akşam"), 0))
        assertNull(DutyChamber.parse(entry("ÖRNEK ECZANESİ", "KESTEL", hours = "31.02.2026 18:00 / 32.02.2026 08:30"), 0))
        assertEquals(0, DutyChamber.parse(entry("BAŞKA ECZANESİ", "KELES"), 0)!!.pharmacies.size)
    }

    private val clock = FakeClock(instant("2026-12-29T10:00:00Z"))
    private val asked = mutableListOf<String>()
    private fun content(chamber: String?) = KestelWebContent(
        object : WebPageFetcher {
            override suspend fun get(url: String): String {
                asked += url
                return if (url == DutyChamber.URL) chamber ?: throw IOException("offline") else SECOND
            }
        },
        JsonCache(InMemoryKeyValueStore(), clock), clock,
    )

    @Test
    fun theSecondSourceIsLeftAloneWhileTheFirstAnswers() = runTest {
        assertEquals("ÖRNEK ECZANESİ", content(page).dutyPharmacies().value!!.pharmacies.single().name)
        assertEquals(listOf(DutyChamber.URL), asked)
    }

    @Test
    fun theSecondSourceAnswersWhenTheFirstCannotBeRead() = runTest {
        for (first in listOf(null, "<html>Bakımdayız</html>", entry("BAŞKA ECZANESİ", "KELES"))) {
            val r = content(first).dutyPharmacies()
            assertEquals("YEDEK", r.value!!.pharmacies.single().name)
            assertNull(r.error)
        }
    }

    @Test
    fun atNightAListThatOnlyKnowsTheNextEveningIsNotEnough() {
        val list = DutyChamber.parse(page, 0)
        assertTrue(DutyPharmacies.answers(list, ms("2026-12-29T10:00:00Z")))
        assertTrue(DutyPharmacies.answers(list, ms("2026-12-29T20:00:00Z")))
        assertEquals(false, DutyPharmacies.answers(list, ms("2026-12-28T23:00:00Z")))
        assertEquals(false, DutyPharmacies.answers(list, ms("2026-12-30T10:00:00Z")))
        assertNotNull(list)
    }

    private companion object {
        const val SECOND = """{"status":"ok","published":true,"pharmacies":[{"name":"YEDEK","address":"[ÖRNEK]","dutyStart":"2026-12-29T18:00:00+03:00","dutyEnd":"2026-12-30T08:30:00+03:00","timePrecision":"exact"}]}"""
    }
}
