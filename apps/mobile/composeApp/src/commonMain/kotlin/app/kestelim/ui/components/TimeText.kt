package app.kestelim.ui.components

import androidx.compose.runtime.Composable
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.time_date_at
import app.kestelim.resources.time_today_at
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/** "bugün 08:30" or "07.12.2026 08:30", in Istanbul time. */
@Composable
fun relativeDateTime(instant: Instant, now: Instant): String {
    val time = KestelTime.hhmm(instant)
    val date = KestelTime.date(instant)
    return if (date == KestelTime.date(now)) {
        stringResource(Res.string.time_today_at, time)
    } else {
        stringResource(Res.string.time_date_at, KestelTime.ddmmyyyy(date), time)
    }
}
