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
        choice.set(listOf("a", "b"))
        assertNull(choice.keys.value, "too few")
        choice.set(listOf("a", "b", "c"))
        assertEquals(listOf("a", "b", "c"), QuickChoice(cache).keys.value)
        choice.clear()
        assertNull(QuickChoice(cache).keys.value)
    }
}
