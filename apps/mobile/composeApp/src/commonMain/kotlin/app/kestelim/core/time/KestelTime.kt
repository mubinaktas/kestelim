package app.kestelim.core.time

import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime

/**
 * Times are stored in UTC and shown in Europe/Istanbul (CLAUDE.md §4). The zone is looked up,
 * not hard-coded as UTC+3, so a future rule change is picked up from the platform's tz data.
 */
object KestelTime {
    val zone: TimeZone = TimeZone.of("Europe/Istanbul")

    fun local(instant: Instant): LocalDateTime = instant.toLocalDateTime(zone)

    fun date(instant: Instant): LocalDate = local(instant).date

    /** "09:05" */
    fun hhmm(instant: Instant): String = local(instant).let { "${two(it.hour)}:${two(it.minute)}" }

    /** "08.12.2026" */
    fun ddmmyyyy(date: LocalDate): String = "${two(date.day)}.${two(date.month.ordinal + 1)}.${date.year}"

    private fun two(n: Int) = n.toString().padStart(2, '0')
}
