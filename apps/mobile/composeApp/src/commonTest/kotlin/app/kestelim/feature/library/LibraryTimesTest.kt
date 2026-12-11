package app.kestelim.feature.library

import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.datetime.LocalDate

class LibraryTimesTest {
    private val day = LocalDate(2026, 12, 8)

    @Test
    fun laterDayStartsAtOpeningEveryHalfHour() {
        val starts = LibraryTimes.startMinutes(LocalDate(2026, 12, 9), instant("2026-12-08T07:00:00Z"))
        assertEquals(9 * 60, starts.first())
        assertEquals(23 * 60, starts.last(), "the shortest block must end by 24:00")
        assertEquals(30, starts[1] - starts[0])
    }

    @Test
    fun todayStartsAtTheNextHalfHourInIstanbul() {
        // 14:10 local (11:10Z) → first start 14:30.
        assertEquals(14 * 60 + 30, LibraryTimes.startMinutes(day, instant("2026-12-08T11:10:00Z")).first())
        // 08:00 local → opening time.
        assertEquals(9 * 60, LibraryTimes.startMinutes(day, instant("2026-12-08T05:00:00Z")).first())
        // 23:40 local → nothing left today.
        assertEquals(emptyList(), LibraryTimes.startMinutes(day, instant("2026-12-08T20:40:00Z")))
    }

    @Test
    fun durationsEndByClosing() {
        assertEquals(listOf(60, 120, 180), LibraryTimes.durationsFrom(20 * 60))
        assertEquals(listOf(60, 120), LibraryTimes.durationsFrom(22 * 60))
        assertEquals("09:30", LibraryTimes.label(570))
    }

    @Test
    fun codesMap() {
        assertEquals(LibraryProblem.TAKEN, LibraryProblem.from("LIBRARY_RESOURCE_TAKEN"))
        assertEquals(LibraryProblem.WINDOW, LibraryProblem.from("LIBRARY_RULES"))
        assertEquals(LibraryProblem.OTHER, LibraryProblem.from("SOMETHING"))
        assertEquals(ReservationStatus.OTHER, ReservationStatus.from("NEW_STATE"))
    }
}
