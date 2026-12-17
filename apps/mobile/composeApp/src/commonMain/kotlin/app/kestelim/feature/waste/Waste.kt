package app.kestelim.feature.waste

import app.kestelim.data.waste.WasteCalendarDto
import app.kestelim.data.waste.WasteItemDto
import app.kestelim.resources.Res
import app.kestelim.resources.waste_type_bulky
import app.kestelim.resources.waste_type_garden
import app.kestelim.resources.waste_type_household
import app.kestelim.resources.waste_type_other
import app.kestelim.resources.waste_type_recycling
import app.kestelim.resources.waste_type_street_cleaning
import kotlinx.datetime.LocalDate
import org.jetbrains.compose.resources.StringResource

enum class WasteType(val label: StringResource) {
    HOUSEHOLD(Res.string.waste_type_household),
    RECYCLING(Res.string.waste_type_recycling),
    BULKY(Res.string.waste_type_bulky),
    GARDEN(Res.string.waste_type_garden),
    STREET_CLEANING(Res.string.waste_type_street_cleaning),
    OTHER(Res.string.waste_type_other),
    ;

    companion object {
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: OTHER
    }
}

enum class WasteStatus {
    SCHEDULED,
    CANCELLED,

    /** Not on this day any more: see [WasteItem.otherDate]. */
    MOVED_AWAY,

    /** Moved onto this day from [WasteItem.otherDate]. */
    MOVED_HERE,
    ;

    companion object {
        /** Unknown future status: shown as planned rather than hidden (the note and reason still show). */
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: SCHEDULED
    }
}

data class WasteItem(
    val type: WasteType,
    val timeNote: String?,
    val note: String?,
    val status: WasteStatus,
    val reason: String?,
    val otherDate: LocalDate?,
)

data class WasteDay(val date: LocalDate, val items: List<WasteItem>)

data class WasteCalendar(
    val configured: Boolean,
    val neighborhoodId: String,
    val neighborhoodName: String,
    val days: List<WasteDay>,
)

object WasteRules {
    /**
     * Days from [today] on that have something to show; a saved copy from earlier in the week drops
     * the days that already passed instead of calling them "today".
     */
    fun upcoming(dto: WasteCalendarDto, today: LocalDate): WasteCalendar = WasteCalendar(
        configured = dto.configured,
        neighborhoodId = dto.neighborhood.id,
        neighborhoodName = dto.neighborhood.name,
        days = dto.days
            .map { d -> WasteDay(LocalDate.parse(d.date), d.items.map { it.toDomain() }) }
            .filter { it.date >= today && it.items.isNotEmpty() }
            .sortedBy { it.date },
    )

    private fun WasteItemDto.toDomain() = WasteItem(
        type = WasteType.from(type),
        timeNote = timeNote,
        note = note,
        status = WasteStatus.from(status),
        reason = reason,
        otherDate = otherDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() },
    )
}
