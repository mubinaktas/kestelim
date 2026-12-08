package app.kestelim.feature.library

import app.kestelim.core.time.KestelTime
import kotlin.time.Instant
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.plus

/**
 * Time choices offered on the phone. The server holds the real rules (opening hours, longest
 * block, daily limit, exam periods) and refuses a window that breaks them; these defaults only
 * shape the picker (K-033 defaults: 09:00–24:00, at most 3 hours per block).
 */
object LibraryTimes {
    const val OPEN_MINUTE = 9 * 60
    const val CLOSE_MINUTE = 24 * 60
    const val STEP_MINUTES = 30
    val DURATIONS = listOf(60, 120, 180)
    const val DAYS_AHEAD = 7

    fun days(today: LocalDate): List<LocalDate> = (0 until DAYS_AHEAD).map { today.plus(DatePeriod(days = it)) }

    /** Start times for [date] that leave at least the shortest block before closing; today only from now on. */
    fun startMinutes(date: LocalDate, now: Instant): List<Int> {
        val local = KestelTime.local(now)
        val earliest = if (date == local.date) {
            val minuteNow = local.hour * 60 + local.minute
            ((minuteNow + STEP_MINUTES - 1) / STEP_MINUTES) * STEP_MINUTES
        } else {
            OPEN_MINUTE
        }
        return (maxOf(earliest, OPEN_MINUTE)..(CLOSE_MINUTE - DURATIONS.first()) step STEP_MINUTES).toList()
    }

    /** Durations that end by closing time. */
    fun durationsFrom(startMinute: Int): List<Int> = DURATIONS.filter { startMinute + it <= CLOSE_MINUTE }

    /** "09:30"; 1440 is shown as "24:00". */
    fun label(minute: Int): String = "${(minute / 60).toString().padStart(2, '0')}:${(minute % 60).toString().padStart(2, '0')}"
}

enum class ReservationStatus { BOOKED, CHECKED_IN, COMPLETED, CANCELLED, RELEASED_NO_SHOW, OTHER;
    companion object {
        fun from(v: String) = entries.firstOrNull { it.name == v && it != OTHER } ?: OTHER
    }

    val isActive: Boolean get() = this == BOOKED || this == CHECKED_IN
}

/** Why the server refused a reservation (apps/api/src/library). */
enum class LibraryProblem {
    TAKEN, NO_FREE, DAILY_LIMIT, OVERLAP, BLOCKED, NOT_OPEN, WINDOW, LOGIN, KVKK, OTHER;

    companion object {
        fun from(code: String?): LibraryProblem = when (code) {
            "LIBRARY_RESOURCE_TAKEN" -> TAKEN
            "LIBRARY_NO_FREE_RESOURCE" -> NO_FREE
            "LIBRARY_DAILY_LIMIT" -> DAILY_LIMIT
            "LIBRARY_OVERLAP" -> OVERLAP
            "LIBRARY_BLOCKED" -> BLOCKED
            "LIBRARY_DAY_NOT_OPEN" -> NOT_OPEN
            "LIBRARY_WINDOW_INVALID", "LIBRARY_RULES" -> WINDOW
            "UNAUTHENTICATED" -> LOGIN
            "KVKK_CONSENT_REQUIRED" -> KVKK
            else -> OTHER
        }
    }
}
