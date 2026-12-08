package app.kestelim.feature.market

import app.kestelim.data.market.MarketOccurrenceDto
import app.kestelim.data.market.MarketScheduleDto
import kotlin.time.Instant
import kotlinx.datetime.LocalDate

enum class MarketStatus {
    SCHEDULED,
    CANCELLED,
    MOVED,
    TIME_CHANGED,

    /** A value this app version does not know yet: shown with its note, as a notice. */
    OTHER;

    /** Anything but SCHEDULED is shown as a prominent notice (CLAUDE.md §6.6). */
    val isNotice: Boolean get() = this != SCHEDULED

    companion object {
        fun from(value: String): MarketStatus = entries.firstOrNull { it.name == value && it != OTHER } ?: OTHER
    }
}

data class MarketDay(
    val id: String,
    val name: String,
    val neighborhoodName: String?,
    val date: LocalDate,
    val status: MarketStatus,
    val opensAt: Instant?,
    val closesAt: Instant?,
    val opensAtLocal: String?,
    val closesAtLocal: String?,
    /** Where it is set up that day (the new place when MOVED). */
    val address: String,
    val lat: Double?,
    val lng: Double?,
    val note: String?,
    val transportInfo: String?,
) {
    fun isOpenAt(now: Instant): Boolean =
        status != MarketStatus.CANCELLED && opensAt != null && closesAt != null && now >= opensAt && now < closesAt
}

data class ScheduleDay(val date: LocalDate, val weekday: Int, val markets: List<MarketDay>)

data class MarketWeek(val configured: Boolean, val days: List<ScheduleDay>)

object MarketRules {
    /** The day that matches [today]; empty if the saved week no longer contains it. */
    fun today(week: MarketWeek, today: LocalDate): ScheduleDay? = week.days.firstOrNull { it.date == today }

    /** Days from [today] on: a week saved offline drops the days that have passed. */
    fun upcoming(week: MarketWeek, today: LocalDate): List<ScheduleDay> = week.days.filter { it.date >= today }
}

fun MarketScheduleDto.toDomain(): MarketWeek = MarketWeek(
    configured = configured,
    days = days.map { day ->
        ScheduleDay(LocalDate.parse(day.date), day.weekday, day.markets.map { it.toDomain() })
    },
)

fun MarketOccurrenceDto.toDomain(): MarketDay = MarketDay(
    id = market.id,
    name = market.name,
    neighborhoodName = market.neighborhoodName,
    date = LocalDate.parse(date),
    status = MarketStatus.from(status),
    opensAt = opensAt?.let(Instant::parse),
    closesAt = closesAt?.let(Instant::parse),
    opensAtLocal = opensAtLocal,
    closesAtLocal = closesAtLocal,
    address = address,
    lat = lat,
    lng = lng,
    note = note,
    transportInfo = market.transportInfo,
)
