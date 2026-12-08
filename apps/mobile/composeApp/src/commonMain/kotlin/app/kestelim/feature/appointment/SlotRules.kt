package app.kestelim.feature.appointment

import app.kestelim.core.time.KestelTime
import app.kestelim.data.appointment.SlotDto
import kotlin.time.Instant
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.plus

enum class SlotState { AVAILABLE, FULL, CLOSED, PAST }

data class Slot(
    val id: String,
    val startsAt: Instant,
    val endsAt: Instant,
    val capacity: Int,
    val available: Int,
    val state: SlotState,
) {
    /** The phone re-checks the time: a list loaded a while ago must not offer a slot that has started. */
    fun isBookableAt(now: Instant): Boolean = state == SlotState.AVAILABLE && available > 0 && startsAt > now
}

/** Day buttons are grey when closed and say "Dolu" when every slot is taken (CLAUDE.md §6.3). */
enum class DayStatus { OPEN, FULL, CLOSED }

data class BookingDay(val date: LocalDate, val slots: List<Slot>, val status: DayStatus)

object SlotRules {
    /** The API accepts at most 31 days per query. */
    const val MAX_DAYS = 31

    /** First and last day to ask for: today … today + bookAheadDays − 1, capped at 31 days. */
    fun range(today: LocalDate, bookAheadDays: Int): Pair<LocalDate, LocalDate> =
        today to today.plus(DatePeriod(days = (bookAheadDays - 1).coerceIn(0, MAX_DAYS - 1)))

    /** Every day in the range, including days without slots (shown as closed), slots sorted by time. */
    fun days(slots: List<Slot>, from: LocalDate, to: LocalDate, now: Instant): List<BookingDay> {
        val byDate = slots.groupBy { KestelTime.date(it.startsAt) }
        return generateSequence(from) { it.plus(DatePeriod(days = 1)) }
            .takeWhile { it <= to }
            .map { date ->
                val daySlots = byDate[date].orEmpty().sortedBy { it.startsAt }
                val status = when {
                    daySlots.any { it.isBookableAt(now) } -> DayStatus.OPEN
                    daySlots.any { it.state == SlotState.FULL || (it.state == SlotState.AVAILABLE && it.available == 0) } -> DayStatus.FULL
                    else -> DayStatus.CLOSED
                }
                BookingDay(date, daySlots, status)
            }
            .toList()
    }
}

fun SlotDto.toDomain(): Slot = Slot(
    id = id,
    startsAt = Instant.parse(startsAt),
    endsAt = Instant.parse(endsAt),
    capacity = capacity,
    available = available,
    state = SlotState.entries.firstOrNull { it.name == state } ?: SlotState.CLOSED,
)

/** Why booking failed, in terms the screen explains (API error codes, docs/API.md). */
enum class BookingProblem {
    /** SLOT_FULL / SLOT_NOT_AVAILABLE: someone was faster; pick another time. */
    SLOT_TAKEN,

    /** APPOINTMENT_LIMIT: an active appointment for this service (or the daily limit) exists. */
    LIMIT,

    /** APPOINTMENT_BLOCKED: temporary block after repeated no-shows. */
    BLOCKED,

    /** KVKK_CONSENT_REQUIRED: accept the notice in Profile first. */
    KVKK,

    /** Not logged in, or the session ended. */
    LOGIN,

    OTHER;

    companion object {
        fun from(code: String?): BookingProblem = when (code) {
            "SLOT_FULL", "SLOT_NOT_AVAILABLE" -> SLOT_TAKEN
            "APPOINTMENT_LIMIT" -> LIMIT
            "APPOINTMENT_BLOCKED" -> BLOCKED
            "KVKK_CONSENT_REQUIRED" -> KVKK
            "UNAUTHENTICATED" -> LOGIN
            else -> OTHER
        }
    }
}
