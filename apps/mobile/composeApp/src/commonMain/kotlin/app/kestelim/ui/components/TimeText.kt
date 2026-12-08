package app.kestelim.ui.components

import androidx.compose.runtime.Composable
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.time_date_at
import app.kestelim.resources.time_today_at
import app.kestelim.resources.weekday_0
import app.kestelim.resources.weekday_1
import app.kestelim.resources.weekday_2
import app.kestelim.resources.weekday_3
import app.kestelim.resources.weekday_4
import app.kestelim.resources.weekday_5
import app.kestelim.resources.weekday_6
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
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

private val WEEKDAYS = listOf(
    Res.string.weekday_0, Res.string.weekday_1, Res.string.weekday_2, Res.string.weekday_3,
    Res.string.weekday_4, Res.string.weekday_5, Res.string.weekday_6,
)

/** "Pazartesi" … "Pazar"; [index] 0 = Monday, as in the API. */
@Composable
fun weekdayName(index: Int): String = WEEKDAYS.getOrNull(index)?.let { stringResource(it) } ?: ""

@Composable
fun weekdayName(date: LocalDate): String = weekdayName(date.dayOfWeek.ordinal)

/** "Salı, 09.12.2026" */
@Composable
fun dayLabel(date: LocalDate): String = weekdayName(date) + ", " + KestelTime.ddmmyyyy(date)
