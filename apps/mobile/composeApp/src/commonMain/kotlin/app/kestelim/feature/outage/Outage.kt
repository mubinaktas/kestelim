package app.kestelim.feature.outage

import app.kestelim.core.time.KestelTime
import app.kestelim.data.outage.OutageDto
import app.kestelim.resources.Res
import app.kestelim.resources.outage_status_active
import app.kestelim.resources.outage_status_ended
import app.kestelim.resources.outage_status_planned
import app.kestelim.resources.outage_status_resolved
import app.kestelim.resources.outage_utility_electricity
import app.kestelim.resources.outage_utility_gas
import app.kestelim.resources.outage_utility_other
import app.kestelim.resources.outage_utility_road
import app.kestelim.resources.outage_utility_water
import app.kestelim.ui.components.StatusTone
import kotlin.time.Instant
import org.jetbrains.compose.resources.StringResource

enum class Utility(val label: StringResource) {
    WATER(Res.string.outage_utility_water),
    ELECTRICITY(Res.string.outage_utility_electricity),
    NATURAL_GAS(Res.string.outage_utility_gas),
    ROAD(Res.string.outage_utility_road),
    OTHER(Res.string.outage_utility_other),
    ;

    companion object {
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: OTHER
    }
}

/** Same meaning as the API's outageStatus (K-086); recomputed on the phone so a saved list does not go stale. */
enum class OutageStatus(val label: StringResource, val tone: StatusTone, val rank: Int) {
    ACTIVE(Res.string.outage_status_active, StatusTone.ERROR, 0),
    PLANNED(Res.string.outage_status_planned, StatusTone.WARNING, 1),

    /** Expected end passed but nobody confirmed it: never shown as "fixed". */
    ENDED(Res.string.outage_status_ended, StatusTone.NEUTRAL, 2),
    RESOLVED(Res.string.outage_status_resolved, StatusTone.SUCCESS, 3),
}

data class Outage(
    val id: String,
    val utility: Utility,
    val title: String,
    val description: String,
    val provider: String,
    val providerPhone: String?,
    val districtWide: Boolean,
    val affectedArea: String?,
    val startsAt: Instant,
    val endsAt: Instant?,
    val resolvedAt: Instant?,
    val urgent: Boolean,
) {
    fun statusAt(now: Instant): OutageStatus = when {
        resolvedAt != null -> OutageStatus.RESOLVED
        now < startsAt -> OutageStatus.PLANNED
        endsAt != null && endsAt <= now -> OutageStatus.ENDED
        else -> OutageStatus.ACTIVE
    }
}

/** Throws on a malformed timestamp; callers skip that row. */
fun OutageDto.toDomain() = Outage(
    id = id,
    utility = Utility.from(utility),
    title = title,
    description = description,
    provider = provider,
    providerPhone = providerPhone,
    districtWide = districtWide,
    affectedArea = affectedArea,
    startsAt = Instant.parse(startsAt),
    endsAt = endsAt?.let(Instant::parse),
    resolvedAt = resolvedAt?.let(Instant::parse),
    urgent = urgent,
)

object OutageRules {
    /** Active first, then planned by start, then recently over (API order, recomputed). */
    fun sorted(items: List<Outage>, now: Instant): List<Outage> =
        items.sortedWith(compareBy<Outage> { it.statusAt(now).rank }.thenBy { it.startsAt })

    /**
     * For the home "Bugün" card: ongoing ones, and planned ones that start later today (Istanbul day).
     * Ended or resolved outages are not "today's problem" any more.
     */
    fun forToday(items: List<Outage>, now: Instant): List<Outage> = sorted(
        items.filter {
            when (it.statusAt(now)) {
                OutageStatus.ACTIVE -> true
                OutageStatus.PLANNED -> KestelTime.date(it.startsAt) == KestelTime.date(now)
                else -> false
            }
        },
        now,
    )
}
