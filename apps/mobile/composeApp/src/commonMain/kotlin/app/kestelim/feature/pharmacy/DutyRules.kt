package app.kestelim.feature.pharmacy

import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.Geo
import app.kestelim.core.time.KestelTime
import app.kestelim.data.pharmacy.DutyListingDto
import app.kestelim.data.pharmacy.DutyPharmacyDto
import kotlin.time.Duration.Companion.hours
import kotlin.time.Instant

/** One duty shift. Shifts often run past midnight (e.g. 19:00 → 09:00 the next day). */
data class DutyPharmacy(
    val id: String,
    val name: String,
    val address: String,
    val addressNote: String?,
    val phones: List<String>,
    val lat: Double?,
    val lng: Double?,
    val startsAt: Instant,
    val endsAt: Instant,
) {
    /** [endsAt] is exclusive: at exactly 09:00 the night shift is over. */
    fun isOnDutyAt(now: Instant): Boolean = now >= startsAt && now < endsAt

    fun hasEndedAt(now: Instant): Boolean = now >= endsAt

    /** True when the shift ends on a later Istanbul calendar day ("ertesi gün"). */
    val endsNextDay: Boolean get() = KestelTime.date(endsAt) > KestelTime.date(startsAt)

    val hasLocation: Boolean get() = lat != null && lng != null
}

data class DutyListing(
    val sourceName: String,
    val sourceUrl: String,
    /** When the source data was last fetched by the server; null if never. */
    val dataUpdatedAt: Instant?,
    val serverSaysStale: Boolean,
    val pharmacies: List<DutyPharmacy>,
)

object DutyRules {
    /** Older data gets the yellow "may be out of date" warning (CLAUDE.md §6.5). */
    val STALE_AFTER = 24.hours

    /**
     * Stale if the server says so, if the data time is unknown, or if it is older than 24 hours
     * *now* — a list saved on the phone keeps ageing while offline.
     */
    fun isStale(listing: DutyListing, now: Instant): Boolean {
        val updated = listing.dataUpdatedAt ?: return true
        return listing.serverSaysStale || now - updated > STALE_AFTER
    }

    /**
     * What to show at [now]: shifts that have not ended yet, those on duty first, then by start
     * time. Recomputed on the phone so that a saved list is still correct after midnight.
     */
    fun visible(pharmacies: List<DutyPharmacy>, now: Instant): List<DutyPharmacy> =
        pharmacies
            .filterNot { it.hasEndedAt(now) }
            .sortedWith(compareBy<DutyPharmacy>({ !it.isOnDutyAt(now) }, { it.startsAt }, { it.name }))
}

/** Throws on a malformed timestamp; callers treat that like an unexpected response. */
fun DutyListingDto.toDomain(): DutyListing = DutyListing(
    sourceName = source.name,
    sourceUrl = source.url,
    dataUpdatedAt = dataUpdatedAt?.let(Instant::parse),
    serverSaysStale = stale,
    pharmacies = pharmacies.map { it.toDomain() },
)

fun DutyPharmacyDto.toDomain(): DutyPharmacy = DutyPharmacy(
    id = id,
    name = name,
    address = address,
    addressNote = addressNote,
    phones = phones,
    lat = lat,
    lng = lng,
    startsAt = Instant.parse(startsAt),
    endsAt = Instant.parse(endsAt),
)

/**
 * "Bana en yakın" (CLAUDE.md §6.5, K-136): on-duty-now pharmacies stay first (an open pharmacy far away
 * beats a closed one next door), then nearest first within each group; pharmacies without coordinates
 * keep their order at the end of their group.
 */
object NearestPharmacy {
    fun sort(pharmacies: List<DutyPharmacy>, origin: GeoPoint, now: Instant): List<DutyPharmacy> =
        pharmacies.sortedWith(
            compareBy<DutyPharmacy> { !it.isOnDutyAt(now) }
                .thenBy { distance(it, origin) ?: Double.MAX_VALUE },
        )

    fun distance(p: DutyPharmacy, origin: GeoPoint): Double? =
        if (p.lat != null && p.lng != null) Geo.distanceMeters(origin, GeoPoint(p.lat, p.lng)) else null
}
