package app.kestelim.core.calendar

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.CalendarContract
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext

/** ACTION_INSERT needs no calendar permission: the calendar app shows the event for the user to save. */
@Composable
actual fun rememberCalendarLauncher(): CalendarLauncher {
    val context = LocalContext.current
    return remember(context) { CalendarLauncher { event -> launch(context, event) } }
}

private fun launch(context: Context, event: CalendarEvent): Boolean {
    val intent = Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
        .putExtra(CalendarContract.Events.TITLE, event.title)
        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, event.startsAt.toEpochMilliseconds())
        .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, event.endsAt.toEpochMilliseconds())
        .putExtra(CalendarContract.Events.EVENT_TIMEZONE, "Europe/Istanbul")
    event.location?.let { intent.putExtra(CalendarContract.Events.EVENT_LOCATION, it) }
    event.notes?.let { intent.putExtra(CalendarContract.Events.DESCRIPTION, it) }
    if (context !is android.app.Activity) intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return try {
        context.startActivity(intent)
        true
    } catch (e: ActivityNotFoundException) {
        false
    }
}
