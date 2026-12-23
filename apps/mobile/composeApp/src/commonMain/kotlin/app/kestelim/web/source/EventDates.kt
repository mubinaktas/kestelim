package app.kestelim.web.source

import kotlin.math.abs
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil
import kotlinx.datetime.plus

/** The events' list names day and month but no year (K-216). It runs from the newest back, which gives the years. */
internal object EventDates {
    private val MONTHS = listOf("Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara")

    fun of(events: List<EventItem>, today: LocalDate): List<Pair<EventItem, LocalDate?>> {
        var before: LocalDate? = null
        return events.map { e ->
            val month = MONTHS.indexOf(e.month.trim().take(3)) + 1
            val day = e.day.trim().toIntOrNull()
            val years = (today.year + 1 downTo today.year - 10).mapNotNull { y -> if (month == 0 || day == null) null else runCatching { LocalDate(y, month, day) }.getOrNull() }
            // The list is not strictly in order, so an event may be a little later than the one above it.
            val limit = before?.plus(60, DateTimeUnit.DAY)
            val date = if (limit == null) years.minByOrNull { abs(today.daysUntil(it)) } else years.firstOrNull { it <= limit }
            if (date != null) before = date
            e to date
        }
    }

    /** Events of today and later, the nearest first. */
    fun coming(events: List<EventItem>, today: LocalDate): List<Pair<EventItem, LocalDate>> =
        of(events, today).mapNotNull { (e, d) -> d?.takeIf { it >= today }?.let { e to it } }.sortedBy { it.second }
}
