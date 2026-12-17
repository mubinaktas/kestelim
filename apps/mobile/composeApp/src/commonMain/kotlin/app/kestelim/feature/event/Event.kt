package app.kestelim.feature.event

import app.kestelim.data.event.EventDto
import app.kestelim.resources.Res
import app.kestelim.resources.event_cat_children
import app.kestelim.resources.event_cat_concert
import app.kestelim.resources.event_cat_culture_art
import app.kestelim.resources.event_cat_education
import app.kestelim.resources.event_cat_festival
import app.kestelim.resources.event_cat_other
import app.kestelim.resources.event_cat_religious_national_day
import app.kestelim.resources.event_cat_sports
import app.kestelim.resources.event_cat_theatre_cinema
import app.kestelim.resources.event_status_cancelled
import app.kestelim.resources.event_status_ended
import app.kestelim.resources.event_status_ongoing
import app.kestelim.resources.event_status_upcoming
import app.kestelim.ui.components.StatusTone
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import org.jetbrains.compose.resources.StringResource

enum class EventCategory(val label: StringResource) {
    CONCERT(Res.string.event_cat_concert),
    FESTIVAL(Res.string.event_cat_festival),
    CULTURE_ART(Res.string.event_cat_culture_art),
    THEATRE_CINEMA(Res.string.event_cat_theatre_cinema),
    SPORTS(Res.string.event_cat_sports),
    CHILDREN(Res.string.event_cat_children),
    EDUCATION(Res.string.event_cat_education),
    RELIGIOUS_NATIONAL_DAY(Res.string.event_cat_religious_national_day),
    OTHER(Res.string.event_cat_other),
    ;

    companion object {
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: OTHER
    }
}

/** Status text + icon tone, never colour alone (CLAUDE.md §9). */
enum class EventStatus(val label: StringResource, val tone: StatusTone) {
    UPCOMING(Res.string.event_status_upcoming, StatusTone.INFO),
    ONGOING(Res.string.event_status_ongoing, StatusTone.SUCCESS),
    ENDED(Res.string.event_status_ended, StatusTone.NEUTRAL),
    CANCELLED(Res.string.event_status_cancelled, StatusTone.ERROR),
}

/** "Hatırlat" choices; the API accepts exactly these (K-083). */
enum class ReminderOption(val minutesBefore: Int) {
    ONE_HOUR(60),
    THREE_HOURS(180),
    ONE_DAY(1440),
    ;

    companion object {
        fun from(minutes: Int) = entries.firstOrNull { it.minutesBefore == minutes }
    }
}

data class Event(
    val id: String,
    val title: String,
    val description: String,
    val category: EventCategory,
    val venueName: String,
    val address: String?,
    val lat: Double?,
    val lng: Double?,
    val neighborhoodName: String?,
    val startsAt: Instant,
    val endsAt: Instant?,
    val organizer: String,
    val isFree: Boolean,
    val priceNote: String?,
    val contactPhone: String?,
    val externalUrl: String?,
    val cancelled: Boolean,
    val cancelReason: String?,
) {
    /** Same assumption as the API when no end time is entered. */
    val effectiveEnd: Instant get() = endsAt ?: (startsAt + DEFAULT_DURATION)

    /** Recomputed on the phone so a saved list stays right as time passes; cancellation comes from the server. */
    fun statusAt(now: Instant): EventStatus = when {
        cancelled -> EventStatus.CANCELLED
        now >= effectiveEnd -> EventStatus.ENDED
        now >= startsAt -> EventStatus.ONGOING
        else -> EventStatus.UPCOMING
    }

    /** Reminder times still in the future; none for cancelled, started or ended events. */
    fun reminderOptions(now: Instant): List<ReminderOption> =
        if (statusAt(now) != EventStatus.UPCOMING) emptyList()
        else ReminderOption.entries.filter { startsAt - it.minutesBefore.minutes > now }

    companion object {
        val DEFAULT_DURATION = 3.hours
    }
}

/** Throws on a malformed timestamp; callers treat that like an unexpected response. */
fun EventDto.toDomain() = Event(
    id = id,
    title = title,
    description = description,
    category = EventCategory.from(category),
    venueName = venueName,
    address = address,
    lat = lat,
    lng = lng,
    neighborhoodName = neighborhood?.name,
    startsAt = Instant.parse(startsAt),
    endsAt = endsAt?.let(Instant::parse),
    organizer = organizer,
    isFree = isFree,
    priceNote = priceNote,
    contactPhone = contactPhone,
    externalUrl = externalUrl,
    cancelled = status == "CANCELLED",
    cancelReason = cancelReason,
)
