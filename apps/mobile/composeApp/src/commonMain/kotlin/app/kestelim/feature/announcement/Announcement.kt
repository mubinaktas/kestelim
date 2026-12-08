package app.kestelim.feature.announcement

import app.kestelim.data.localinfo.AnnouncementDto
import app.kestelim.resources.Res
import app.kestelim.resources.announcement_type_announcement
import app.kestelim.resources.announcement_type_emergency
import app.kestelim.resources.announcement_type_event
import app.kestelim.resources.announcement_type_outage
import app.kestelim.ui.components.StatusTone
import kotlin.time.Instant
import org.jetbrains.compose.resources.StringResource

/** Each type has its own label and icon tone, so the type never depends on colour alone (CLAUDE.md §9). */
enum class AnnouncementType(val label: StringResource, val tone: StatusTone) {
    EMERGENCY(Res.string.announcement_type_emergency, StatusTone.ERROR),
    OUTAGE(Res.string.announcement_type_outage, StatusTone.WARNING),
    EVENT(Res.string.announcement_type_event, StatusTone.INFO),
    ANNOUNCEMENT(Res.string.announcement_type_announcement, StatusTone.NEUTRAL),
    ;

    companion object {
        /** Unknown future types are shown as a plain announcement. */
        fun from(value: String): AnnouncementType = entries.firstOrNull { it.name == value } ?: ANNOUNCEMENT
    }
}

data class Announcement(
    val id: String,
    val title: String,
    val body: String,
    val type: AnnouncementType,
    val publishStartAt: Instant,
    val publishEndAt: Instant?,
    val active: Boolean,
) {
    /** A list saved offline may contain items whose publish window has since ended. */
    fun isActiveAt(now: Instant): Boolean = active && (publishEndAt == null || now < publishEndAt)
}

fun AnnouncementDto.toDomain(): Announcement = Announcement(
    id = id,
    title = title,
    body = body,
    type = AnnouncementType.from(type),
    publishStartAt = Instant.parse(publishStartAt),
    publishEndAt = publishEndAt?.let(Instant::parse),
    active = active,
)
