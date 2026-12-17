package app.kestelim.feature.event

import app.kestelim.data.event.EventDto
import app.kestelim.data.event.eventJson
import app.kestelim.data.network.ApiJson
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals

private fun event(json: String) = ApiJson.decodeFromString(EventDto.serializer(), json).toDomain()

class EventTest {
    private val e = event(eventJson()) // 12 Dec 20:00–22:00 Kestel time

    @Test
    fun statusFollowsTheClockWithAnExclusiveEnd() {
        assertEquals(EventStatus.UPCOMING, e.statusAt(instant("2026-12-12T16:59:59Z")))
        assertEquals(EventStatus.ONGOING, e.statusAt(instant("2026-12-12T17:00:00Z")))
        assertEquals(EventStatus.ENDED, e.statusAt(instant("2026-12-12T19:00:00Z")))
    }

    @Test
    fun missingEndMeansThreeHoursLikeTheApi() {
        val open = event(eventJson(endsAt = null))
        assertEquals(EventStatus.ONGOING, open.statusAt(instant("2026-12-12T19:59:00Z")))
        assertEquals(EventStatus.ENDED, open.statusAt(instant("2026-12-12T20:00:00Z")))
    }

    @Test
    fun cancelledStaysCancelledAndOffersNoReminder() {
        val c = event(eventJson(status = "CANCELLED"))
        assertEquals(EventStatus.CANCELLED, c.statusAt(instant("2026-12-08T18:00:00Z")))
        assertEquals(emptyList(), c.reminderOptions(instant("2026-12-08T18:00:00Z")))
    }

    @Test
    fun onlyReminderTimesStillInTheFutureAreOffered() {
        assertEquals(ReminderOption.entries, e.reminderOptions(instant("2026-12-08T18:00:00Z")))
        // 2 hours before: "1 gün önce" and "3 saat önce" are already past.
        assertEquals(listOf(ReminderOption.ONE_HOUR), e.reminderOptions(instant("2026-12-12T15:00:00Z")))
        assertEquals(emptyList(), e.reminderOptions(instant("2026-12-12T17:30:00Z")))
    }

    @Test
    fun unknownCategoryFallsBackToOther() {
        assertEquals(EventCategory.OTHER, event(eventJson().replace("\"CONCERT\"", "\"KERMES\"")).category)
    }
}
