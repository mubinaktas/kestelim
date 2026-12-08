package app.kestelim.feature.appointment

import app.kestelim.core.calendar.CalendarEvent

/**
 * The calendar entry for a booked appointment. [title] and [codeLine] are Turkish texts from
 * strings.xml; the documents list helps the citizen not to arrive without them (CLAUDE.md §17).
 */
fun Appointment.toCalendarEvent(title: String, codeLine: String, documentsTitle: String): CalendarEvent = CalendarEvent(
    title = title,
    startsAt = startsAt,
    endsAt = endsAt,
    location = listOfNotNull(unitName, unitAddress).joinToString(", "),
    notes = buildString {
        append(codeLine)
        if (requiredDocuments.isNotEmpty()) {
            append("\n\n").append(documentsTitle).append(':')
            requiredDocuments.forEach { append("\n• ").append(it) }
        }
    },
)
