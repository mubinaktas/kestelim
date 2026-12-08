package app.kestelim.feature.appointment

import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.datetime.LocalDate

class SlotRulesTest {
    private fun slot(id: String, start: String, state: SlotState = SlotState.AVAILABLE, available: Int = 1) =
        Slot(id, instant(start), instant(start).plus(kotlin.time.Duration.parse("15m")), 1, available, state)

    private val now = instant("2026-12-08T07:00:00Z") // 10:00 Tuesday, Istanbul

    @Test
    fun rangeFollowsBookAheadDaysAndTheApiLimit() {
        val today = LocalDate(2026, 12, 8)
        assertEquals(today to LocalDate(2026, 12, 21), SlotRules.range(today, 14))
        assertEquals(today to LocalDate(2027, 1, 7), SlotRules.range(today, 90), "at most 31 days")
        assertEquals(today to today, SlotRules.range(today, 0))
    }

    @Test
    fun everyDayIsListedWithItsStatus() {
        val slots = listOf(
            slot("open", "2026-12-08T08:00:00Z"),
            slot("full", "2026-12-09T08:00:00Z", SlotState.FULL, available = 0),
            slot("closed", "2026-12-10T08:00:00Z", SlotState.CLOSED),
        )

        val days = SlotRules.days(slots, LocalDate(2026, 12, 8), LocalDate(2026, 12, 11), now)

        assertEquals(
            listOf(DayStatus.OPEN, DayStatus.FULL, DayStatus.CLOSED, DayStatus.CLOSED),
            days.map { it.status },
        )
    }

    @Test
    fun slotsGroupByIstanbulDayNotUtc() {
        // 23:30Z on Dec 8 is 02:30 on Dec 9 in Istanbul.
        val days = SlotRules.days(listOf(slot("late", "2026-12-08T23:30:00Z")), LocalDate(2026, 12, 8), LocalDate(2026, 12, 9), now)
        assertTrue(days[0].slots.isEmpty())
        assertEquals("late", days[1].slots.single().id)
    }

    @Test
    fun aSlotThatAlreadyStartedIsNotBookable() {
        val past = slot("p", "2026-12-08T06:45:00Z")
        assertFalse(past.isBookableAt(now))
        val days = SlotRules.days(listOf(past), LocalDate(2026, 12, 8), LocalDate(2026, 12, 8), now)
        assertEquals(DayStatus.CLOSED, days.single().status)
    }

    @Test
    fun problemCodesMapToMessages() {
        assertEquals(BookingProblem.SLOT_TAKEN, BookingProblem.from("SLOT_FULL"))
        assertEquals(BookingProblem.SLOT_TAKEN, BookingProblem.from("SLOT_NOT_AVAILABLE"))
        assertEquals(BookingProblem.LIMIT, BookingProblem.from("APPOINTMENT_LIMIT"))
        assertEquals(BookingProblem.BLOCKED, BookingProblem.from("APPOINTMENT_BLOCKED"))
        assertEquals(BookingProblem.KVKK, BookingProblem.from("KVKK_CONSENT_REQUIRED"))
        assertEquals(BookingProblem.LOGIN, BookingProblem.from("UNAUTHENTICATED"))
        assertEquals(BookingProblem.OTHER, BookingProblem.from("SOMETHING_NEW"))
    }
}
