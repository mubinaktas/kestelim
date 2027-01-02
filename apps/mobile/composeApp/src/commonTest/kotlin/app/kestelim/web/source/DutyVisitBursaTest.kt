package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlinx.coroutines.test.runTest

/** The list on Bursa's tourism site (K-304). Names, addresses and numbers are invented; only the page's form is the real one. */
class DutyVisitBursaTest {
    private fun entry(town: String, hours: String) = """<li data-eczane data-ilce="$town" data-ad="Örnek" data-enlem="40.2001" data-boylam="29.2101"
        class="rounded-md"><p lang="tr">$town</p><h2 class="mt-1" lang="tr">Örnek Eczanesi</h2>
        <p class="mt-2 flex"><span>Şu an nöbetçi</span> <span>$hours</span></p>
        <p class="mt-2 break-words" lang="tr">[ÖRNEK] Mah.
           Deneme Cad. No:1</p><a href="tel:02240000000">0224 000 00 00</a></li>"""
    private fun page(hours: String, renewed: String = "02.01.2027 17:40", town: String = "Kestel") =
        "<ul>" + entry("Keles", "Cumartesi 17:00 – Pazar 08:30") + entry(town, hours) + "</ul> Kaynak: Bursa Eczacı Odası · Son güncelleme: $renewed"
    private fun ms(t: String) = instant(t).toEpochMilliseconds()
    private fun times(html: String) = DutyVisitBursa.parse(html, 0)!!.pharmacies.single().let { it.startMs to it.endMs }

    @Test
    fun onlyKestelIsReadWithItsHoursAndPlace() {
        val p = DutyVisitBursa.parse(page("Cumartesi 08:30 – Pazar 08:30"), 0)!!.pharmacies.single()
        assertEquals("Örnek Eczanesi", p.name)
        assertEquals("[ÖRNEK] Mah. Deneme Cad. No:1", p.address)
        assertEquals("+902240000000", p.phone)
        assertEquals(40.2001 to 29.2101, p.lat to p.lng)
        assertEquals(ms("2027-01-02T05:30:00Z") to ms("2027-01-03T05:30:00Z"), p.startMs to p.endMs)
    }

    @Test
    fun aDutyThatBeganYesterdayAndOneWithinADay() {
        assertEquals(ms("2027-01-02T05:30:00Z") to ms("2027-01-03T05:30:00Z"), times(page("Cumartesi 08:30 – Pazar 08:30", "03.01.2027 07:10")))
        assertEquals(ms("2027-01-02T07:00:00Z") to ms("2027-01-02T17:00:00Z"), times(page("Cumartesi 10:00 – Cumartesi 20:00")))
    }

    @Test
    fun aPageOfAnotherFormIsNotTakenForAnEmptyList() {
        assertNull(DutyVisitBursa.parse("<html>Bakımdayız</html>", 0))
        assertNull(DutyVisitBursa.parse(page("bu akşam"), 0))
        assertNull(DutyVisitBursa.parse(page("Cumartesi 08:30 – Pazar 08:30").substringBefore("Son"), 0))
        assertEquals(0, DutyVisitBursa.parse(page("Cumartesi 08:30 – Pazar 08:30", town = "Gürsu"), 0)!!.pharmacies.size)
    }

    /** While it knows who is open, no other site is asked; an old copy of it does not count as today's. */
    @Test
    fun itIsAskedFirstAndOldListsDoNotCount() = runTest {
        val clock = FakeClock(instant("2027-01-02T15:00:00Z"))
        val asked = mutableListOf<String>()
        fun content(html: String) = KestelWebContent(
            object : WebPageFetcher {
                override suspend fun get(url: String): String {
                    asked += url
                    return if (url == DutyVisitBursa.URL) html else "<html></html>"
                }
            },
            JsonCache(InMemoryKeyValueStore(), clock), clock,
        )
        assertEquals("Örnek Eczanesi", content(page("Cumartesi 08:30 – Pazar 08:30")).dutyPharmacies().value!!.pharmacies.single().name)
        assertEquals(listOf(DutyVisitBursa.URL), asked)
        content(page("Cumartesi 08:30 – Pazar 08:30", "26.12.2026 17:40")).dutyPharmacies()
        assertEquals(DutyChamber.URL, asked[2])
    }
}
