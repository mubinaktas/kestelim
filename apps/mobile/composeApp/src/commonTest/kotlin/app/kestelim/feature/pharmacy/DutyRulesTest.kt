package app.kestelim.feature.pharmacy

import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

// Istanbul is UTC+3: 19:00 local = 16:00Z, 09:00 local = 06:00Z.
class DutyRulesTest {

    private fun shift(
        id: String,
        start: String,
        end: String,
        name: String = "ECZANE $id",
    ) = DutyPharmacy(id, name, "Adres", null, listOf("0224 000 00 00"), null, null, instant(start), instant(end))

    private val night = shift("night", "2026-12-08T16:00:00Z", "2026-12-09T06:00:00Z")

    @Test
    fun nightShiftIsOnDutyAcrossMidnight() {
        assertFalse(night.isOnDutyAt(instant("2026-12-08T15:59:59Z")), "18:59 local: not yet")
        assertTrue(night.isOnDutyAt(instant("2026-12-08T16:00:00Z")), "19:00 local: starts")
        assertTrue(night.isOnDutyAt(instant("2026-12-08T21:00:00Z")), "00:00 local: still on duty after midnight")
        assertTrue(night.isOnDutyAt(instant("2026-12-09T05:59:59Z")), "08:59 local next day")
        assertFalse(night.isOnDutyAt(instant("2026-12-09T06:00:00Z")), "09:00 local: end is exclusive")
    }

    @Test
    fun endsNextDayUsesIstanbulCalendarDayNotUtc() {
        assertTrue(night.endsNextDay)
        // 23:00 → 01:30 local: the same UTC day, but the next day in Istanbul.
        val lateNight = shift("late", "2026-12-08T20:00:00Z", "2026-12-08T22:30:00Z")
        assertTrue(lateNight.endsNextDay)
        // 09:00 → 19:00 local: same day.
        val day = shift("day", "2026-12-08T06:00:00Z", "2026-12-08T16:00:00Z")
        assertFalse(day.endsNextDay)
    }

    @Test
    fun visibleDropsEndedShiftsAndPutsOnDutyFirst() {
        val ended = shift("ended", "2026-12-07T16:00:00Z", "2026-12-08T06:00:00Z")
        val tonight = shift("b-tonight", "2026-12-08T16:00:00Z", "2026-12-09T06:00:00Z")
        val now24h = shift("z-now", "2026-12-08T06:00:00Z", "2026-12-09T06:00:00Z")
        val now = instant("2026-12-08T10:00:00Z")

        val visible = DutyRules.visible(listOf(tonight, ended, now24h), now)

        assertEquals(listOf("z-now", "b-tonight"), visible.map { it.id })
    }

    @Test
    fun savedListIsRecomputedAfterTheShiftChange() {
        val today = shift("today", "2026-12-08T16:00:00Z", "2026-12-09T06:00:00Z")
        // Opened offline the next morning after 09:00: yesterday's night shift is gone.
        assertEquals(emptyList(), DutyRules.visible(listOf(today), instant("2026-12-09T06:30:00Z")))
    }

    @Test
    fun staleWhenOlderThan24HoursFlaggedOrUnknown() {
        val updated = instant("2026-12-08T05:30:00Z")
        fun listing(at: kotlin.time.Instant?, flagged: Boolean = false) =
            DutyListing("Kaynak", "https://example.invalid", at, flagged, emptyList())

        assertFalse(DutyRules.isStale(listing(updated), instant("2026-12-09T05:30:00Z")), "exactly 24 h is still fresh")
        assertTrue(DutyRules.isStale(listing(updated), instant("2026-12-09T05:30:01Z")))
        assertTrue(DutyRules.isStale(listing(updated, flagged = true), instant("2026-12-08T06:00:00Z")))
        assertTrue(DutyRules.isStale(listing(null), instant("2026-12-08T06:00:00Z")))
    }
}
