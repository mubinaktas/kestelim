package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.time.Duration.Companion.days
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.datetime.LocalDate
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

    /** The panel's own list comes first, and what it leaves open the other sources still tell (K-303). */
    @Test
    fun thePanelIsAskedFirst() = runTest {
        fun duty(name: String, start: String, end: String) = DutyPharmacy(name, "", null, null, null, ms(start), ms(end))
        fun with(vararg known: DutyPharmacy, broken: Boolean = false) = KestelWebContent(
            object : WebPageFetcher {
                override suspend fun get(url: String): String { asked += url; return if (url == DutyChamber.URL) page else SECOND }
            },
            JsonCache(InMemoryKeyValueStore(), clock), clock,
            panelDuty = object : PanelDuty {
                override suspend fun now() = if (broken) throw IOException("offline") else known.filter { it.isOnDuty(clock.now().toEpochMilliseconds()) }
                override suspend fun on(day: LocalDate) = if (broken) throw IOException("offline") else known.filter { app.kestelim.core.time.KestelTime.date(kotlin.time.Instant.fromEpochMilliseconds(it.startMs!!)) == day }
            },
        )
        val tonight = duty("PANEL", "2026-12-29T15:30:00Z", "2026-12-30T05:30:00Z")
        val later = duty("SONRA", "2027-01-01T15:30:00Z", "2027-01-02T05:30:00Z")
        val web = with(tonight, later)
        assertEquals(listOf("PANEL"), web.dutyPharmacies().value!!.pharmacies.map { it.name })
        assertEquals(listOf("SONRA"), web.dutyAhead().value!!.map { it.name })
        assertEquals(emptyList(), asked)
        assertEquals("ÖRNEK ECZANESİ", with(later).dutyPharmacies().value!!.pharmacies.single().name)
        assertEquals("ÖRNEK ECZANESİ", with(broken = true).dutyPharmacies().value!!.pharmacies.single().name)
    }

    @Test
    fun theSecondSourceIsLeftAloneWhileTheFirstAnswers() = runTest {
        assertEquals("ÖRNEK ECZANESİ", content(page).dutyPharmacies().value!!.pharmacies.single().name)
        assertEquals(listOf(DutyVisitBursa.URL, DutyChamber.URL), asked)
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

    private val form = """<form method="post"><input type="date" name="tarih1"></form>"""

    /** [answers] by day of the month; a missing day cannot be read. */
    private fun ahead(answers: Map<Int, String>, store: InMemoryKeyValueStore = InMemoryKeyValueStore()) = KestelWebContent(
        object : WebPageFetcher {
            override suspend fun get(url: String): String = error("the plain page is not needed")
            override suspend fun dutyOn(day: LocalDate): String { asked += "$day"; return answers[day.day] ?: throw IOException("offline") }
        },
        JsonCache(store, clock), clock,
    )
    private fun night(day: Int, name: String) = entry(name, "KESTEL", "$day.12.2026 18:00 / ${day + 1}.12.2026 08:30")

    @Test
    fun theComingDaysAreAskedUntilTheListEnds() = runTest {
        val store = InMemoryKeyValueStore()
        val days = mapOf(30 to form + night(30, "BİR"), 31 to form)
        assertEquals(listOf("BİR"), ahead(days, store).dutyAhead().value!!.map { it.name })
        assertEquals(listOf("2026-12-30", "2026-12-31"), asked)
        // Read a moment ago: not asked again.
        assertEquals(1, ahead(days, store).dutyAhead().value!!.size)
        assertEquals(2, asked.size)
    }

    @Test
    fun aDayThatCannotBeReadDoesNotHideTheOnesBefore() = runTest {
        val r = ahead(mapOf(30 to night(30, "BİR"))).dutyAhead()
        assertEquals(1, r.value!!.size)
        assertNull(r.error)
        assertNotNull(ahead(emptyMap()).dutyAhead().error)
        // The site did not understand the day and gave today's list.
        assertNotNull(ahead(mapOf(30 to form + night(29, "BUGÜN"))).dutyAhead().error)
        assertNotNull(ahead(mapOf(30 to "<html>Bakımdayız</html>")).dutyAhead().error)
    }

    @Test
    fun noListYetIsAnAnswerToo() = runTest {
        val r = ahead(mapOf(30 to form)).dutyAhead()
        assertEquals(emptyList(), r.value)
        assertNull(r.error)
    }

    /** Both sources silent, as on 29 December 2026: what was read the day before still knows tonight's pharmacy (K-300). */
    @Test
    fun theListOfTheDayBeforeStandsInWhenNobodyAnswers() = runTest {
        val store = InMemoryKeyValueStore()
        ahead(mapOf(30 to form + night(30, "BİR"), 31 to form + night(31, "İKİ")), store).dutyAhead()
        clock.advance(1.days)
        val r = ahead(emptyMap(), store).dutyPharmacies()
        assertEquals("BİR", r.value!!.pharmacies.first().name)
        assertNull(r.error)
        assertTrue(DutyPharmacies.answers(r.value, clock.now().toEpochMilliseconds()))
        // Nothing kept: it stays unknown.
        assertNotNull(ahead(emptyMap()).dutyPharmacies().error)
    }

    private companion object {
        const val SECOND = """{"status":"ok","published":true,"pharmacies":[{"name":"YEDEK","address":"[ÖRNEK]","dutyStart":"2026-12-29T18:00:00+03:00","dutyEnd":"2026-12-30T08:30:00+03:00","timePrecision":"exact"}]}"""
    }
}
