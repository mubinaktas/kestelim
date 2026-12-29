package app.kestelim.web.source

import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.data.cache.JsonCache
import app.kestelim.web.ui.magnitude
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.time.Instant
import kotlinx.datetime.LocalDate

class DayDataTest {
    private fun ms(text: String) = Instant.parse(text).toEpochMilliseconds()
    private val table = assertNotNull(PrayerPage.parse(WebFixtures.PRAYERS, LocalDate(2026, 12, 21)))

    @Test
    fun theTablesOfThePageBecomeOneListWithoutRepeats() {
        assertEquals(listOf(LocalDate(2026, 12, 21), LocalDate(2026, 12, 22), LocalDate(2027, 1, 1)), table.days.map { it.date })
        assertEquals("06:44", table.days.first().times.first())
        assertEquals("12 Recep 1448", table.days.first().hijri)
    }

    @Test
    fun theNextTimeIsInTheClockOfKestel() {
        assertEquals(2 to ms("2026-12-21T10:07:00Z"), table.next(ms("2026-12-21T09:00:00Z")))
        assertEquals(3 to ms("2026-12-21T12:27:00Z"), table.next(ms("2026-12-21T10:07:00Z")))
        // After Yatsı, tomorrow's İmsak.
        assertEquals(0 to ms("2026-12-22T03:44:00Z"), table.next(ms("2026-12-21T18:00:00Z")))
        assertNull(table.next(ms("2026-12-24T09:00:00Z")))
    }

    @Test
    fun ramadanIsTheOneDiyanetPrints() {
        fun day(d: LocalDate, hijri: String) = PrayerDay(d, hijri, listOf("06:33", "07:58", "13:22", "16:10", "18:36", "19:56"))
        val year = PrayerTimes(listOf(
            day(LocalDate(2027, 2, 7), "30 Şaban 1448"), day(LocalDate(2027, 2, 8), "1 Ramazan 1448"), day(LocalDate(2027, 2, 9), "2 Ramazan 1448"),
            day(LocalDate(2027, 3, 9), "1 Şevval 1448"), day(LocalDate(2028, 1, 28), "1 Ramazan 1449"),
        ))
        assertEquals(listOf(8, 9), year.ramadan(LocalDate(2027, 1, 1)).map { it.date.day })
        assertEquals(listOf(9), year.ramadan(LocalDate(2027, 2, 9)).map { it.date.day })
        assertEquals(listOf(2028), year.ramadan(LocalDate(2027, 3, 9)).map { it.date.year })
        assertEquals(emptyList(), table.ramadan(LocalDate(2026, 12, 21)))
        // From İmsak to sunset, and only on a day of Ramadan.
        assertEquals(ms("2027-02-08T15:36:00Z"), year.iftar(ms("2027-02-08T09:00:00Z")))
        assertNull(year.iftar(ms("2027-02-08T02:00:00Z")))
        assertNull(year.iftar(ms("2027-02-08T15:36:00Z")))
        assertNull(year.iftar(ms("2027-02-07T09:00:00Z")))
    }

    @Test
    fun aPageThatChangedGivesNoTimesRatherThanWrongOnes() {
        assertNull(PrayerPage.parse("<html></html>", LocalDate(2026, 12, 21)))
        assertNull(PrayerPage.parse(WebFixtures.PRAYERS.replace("<td>06:44</td>", ""), LocalDate(2026, 12, 21)))
        assertNull(PrayerPage.parse(WebFixtures.PRAYERS.replace("06:44", "23:44"), LocalDate(2026, 12, 21)))
    }

    @Test
    fun earthquakesAreReadInUtcWithTheirDistance() {
        val all = assertNotNull(QuakeSource.parse(WebFixtures.QUAKES))
        assertEquals(listOf(1.6, 4.2, 3.0), all.map { it.magnitude })
        assertEquals(ms("2026-12-21T05:10:00Z"), all[1].ms)
        assertEquals("Küçükkumla, Gemlik (Bursa)", all[1].place)
        assertEquals(26, all[1].distanceKm)
        assertEquals("4,2", magnitude(all[1].magnitude))
        assertEquals(emptyList(), QuakeSource.parse("[]"))
        assertNull(QuakeSource.parse("<html></html>"))
    }

    @Test
    fun theUsersBoxesAreKept() {
        val cache = JsonCache(InMemoryKeyValueStore())
        val choice = QuickChoice(cache)
        assertNull(choice.keys.value)
        choice.set(listOf("a", "b", "c"))
        assertNull(choice.keys.value, "too few")
        choice.set(listOf("a", "b", "c", "d"))
        assertEquals(listOf("a", "b", "c", "d"), QuickChoice(cache).keys.value)
        choice.clear()
        assertNull(QuickChoice(cache).keys.value)
    }
}
