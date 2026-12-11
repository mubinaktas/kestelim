package app.kestelim.feature.library

import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class CheckInPhaseTest {
    private val start = instant("2026-12-09T07:00:00Z") // 10:00 Istanbul

    private fun at(iso: String, status: ReservationStatus = ReservationStatus.BOOKED) =
        CheckInPhase.of(status, start, null, instant(iso))

    @Test
    fun windowOpensFiveMinutesEarlyAndClosesFifteenAfter() {
        assertEquals(CheckInPhase.Upcoming(instant("2026-12-09T06:55:00Z")), at("2026-12-09T06:54:59Z"))
        assertEquals(CheckInPhase.Open(instant("2026-12-09T07:15:00Z")), at("2026-12-09T06:55:00Z"))
        assertEquals(CheckInPhase.Open(instant("2026-12-09T07:15:00Z")), at("2026-12-09T07:15:00Z"), "the last second still counts, as on the server")
        assertEquals(CheckInPhase.Missed, at("2026-12-09T07:15:01Z"))
    }

    @Test
    fun checkedInShowsTheTimeAndEndedReservationsShowNothing() {
        val scanned = instant("2026-12-09T07:03:00Z")
        assertEquals(CheckInPhase.Done(scanned), CheckInPhase.of(ReservationStatus.CHECKED_IN, start, scanned, instant("2026-12-09T08:00:00Z")))
        assertNull(at("2026-12-09T07:00:00Z", ReservationStatus.RELEASED_NO_SHOW))
        assertNull(at("2026-12-09T07:00:00Z", ReservationStatus.CANCELLED))
    }
}
