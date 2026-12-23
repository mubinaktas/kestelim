package app.kestelim.web.source

import app.kestelim.data.network.ApiJson
import kotlin.time.Instant
import kotlinx.serialization.Serializable

/** A pharmacy on duty. The times are null when the source does not give them exactly. */
@Serializable
data class DutyPharmacy(
    val name: String, val address: String, val phone: String?, val lat: Double?, val lng: Double?, val startMs: Long?, val endMs: Long?,
) {
    fun isOnDuty(nowMs: Long) = startMs != null && endMs != null && nowMs in startMs until endMs
    fun isOver(nowMs: Long) = endMs != null && endMs <= nowMs
}

/** [published] is false while the day's official list has not been read yet: then an empty list does not mean "none". */
@Serializable
data class DutyList(val published: Boolean, val fetchedAtMs: Long?, val pharmacies: List<DutyPharmacy>)

/**
 * Pharmacies on duty in Kestel (K-210). The municipality's page only frames another site that turns automatic reading
 * away. This service publishes the state's own list (e-Devlet / TİTCK) for use in apps, under CC BY 4.0: its name must
 * stand on the screen. Nothing of the user's is sent, not even the location.
 */
internal object DutyPharmacies {
    const val URL = "https://eczaneadresi.com/api/public/v1/duty-pharmacies?city=bursa&district=kestel"

    fun parse(json: String): DutyList? {
        val answer = try {
            ApiJson.decodeFromString(Answer.serializer(), json)
        } catch (e: IllegalArgumentException) {
            return null
        }
        return DutyList(
            published = answer.published != false && answer.status != "pending",
            fetchedAtMs = answer.dataSource?.fetchedAt.toMs(),
            pharmacies = answer.pharmacies.filter { it.name.isNotBlank() }.map { p ->
                val exact = p.timePrecision == "exact"
                DutyPharmacy(
                    p.name.trim(), p.address.orEmpty().trim(), (p.phoneE164 ?: p.phone)?.takeIf { it.count(Char::isDigit) >= 10 },
                    p.lat?.takeIf { it in 39.8..40.6 }, p.lng?.takeIf { it in 28.6..30.0 },
                    p.dutyStart.takeIf { exact }.toMs(), p.dutyEnd.takeIf { exact }.toMs(),
                )
            },
        )
    }

    /** After midnight the source may already list the coming evening; the one still on duty is kept until its end. */
    fun merge(new: DutyList, old: DutyList?, nowMs: Long): DutyList {
        val kept = old?.pharmacies.orEmpty().filter { o -> o.isOnDuty(nowMs) && new.pharmacies.none { it.name == o.name && it.startMs == o.startMs } }
        return new.copy(pharmacies = kept + new.pharmacies)
    }

    private fun String?.toMs(): Long? = this?.let { runCatching { Instant.parse(it).toEpochMilliseconds() }.getOrNull() }

    @Serializable
    private data class Answer(val status: String? = null, val published: Boolean? = null, val dataSource: Source? = null, val pharmacies: List<Entry>)

    @Serializable
    private data class Source(val fetchedAt: String? = null)

    @Serializable
    private data class Entry(
        val name: String = "", val address: String? = null, val phone: String? = null, val phoneE164: String? = null, val lat: Double? = null, val lng: Double? = null,
        val dutyStart: String? = null, val dutyEnd: String? = null, val timePrecision: String? = null,
    )
}
