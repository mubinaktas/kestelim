package app.kestelim.core.calendar

import androidx.compose.runtime.Composable
import kotlin.time.Instant

/** An event the user adds to their own calendar (CLAUDE.md §6.3 "Takvime ekle"). */
data class CalendarEvent(
    val title: String,
    val startsAt: Instant,
    val endsAt: Instant,
    val location: String?,
    val notes: String?,
)

/**
 * Opens the system's "new event" screen filled in; the user confirms there, so the app needs no
 * calendar read access (K-066). Returns false when no calendar app can take it.
 */
fun interface CalendarLauncher {
    suspend fun add(event: CalendarEvent): Boolean
}

@Composable
expect fun rememberCalendarLauncher(): CalendarLauncher

/** Two hours before, like the server's .ics (docs/API.md "Randevu"). */
const val REMINDER_MINUTES_BEFORE = 120
