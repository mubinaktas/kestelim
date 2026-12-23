package app.kestelim.web.source

import app.kestelim.data.network.ApiJson
import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer

@Serializable
data class Quake(val id: String, val ms: Long, val magnitude: Double, val place: String, val depthKm: Double, val distanceKm: Int)

/** Earthquakes around Kestel in the last days, from the state's own list (AFAD, K-217). A warning system it is not. */
internal object QuakeSource {
    const val RADIUS_KM = 200
    const val DAYS = 7
    private const val LAT = 40.198
    private const val LON = 29.212

    /** The service counts in UTC; whole days, so the address stays the same all day. */
    fun url(today: LocalDate): String =
        "https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter?start=${today.minus(DAYS, DateTimeUnit.DAY)}T00:00:00&end=${today.plus(1, DateTimeUnit.DAY)}T00:00:00" +
            "&lat=$LAT&lon=$LON&minrad=0&maxrad=${RADIUS_KM * 1000}&minmag=1&orderby=timedesc&limit=200"

    /** Null when the answer is not the list; an empty list is an answer. */
    fun parse(json: String): List<Quake>? {
        val rows = try {
            ApiJson.decodeFromString(ListSerializer(Row.serializer()), json)
        } catch (e: IllegalArgumentException) {
            return null
        }
        return rows.mapNotNull { r ->
            val at = runCatching { Instant.parse(r.date.removeSuffix("Z") + "Z") }.getOrNull() ?: return@mapNotNull null
            val lat = r.latitude.toDoubleOrNull() ?: return@mapNotNull null
            val lon = r.longitude.toDoubleOrNull() ?: return@mapNotNull null
            val place = listOfNotNull(r.neighborhood?.ifBlank { null }, place(r.location)).joinToString(", ")
            Quake(r.eventID, at.toEpochMilliseconds(), r.magnitude.toDoubleOrNull() ?: return@mapNotNull null, place, r.depth?.toDoubleOrNull() ?: 0.0, distance(lat, lon))
        }.sortedByDescending { it.ms }
    }

    /** AFAD writes a quake at sea as "Marmara Denizi - [14.36 km] Beylikdüzü (İstanbul)": the sea, and how far off which shore. */
    internal fun place(location: String): String = OFF_SHORE.replace(location.trim()) { m -> " · " + m.groupValues[2] + ", " + m.groupValues[1] + " km" }

    private val OFF_SHORE = Regex("\\s*-\\s*\\[(\\d+)(?:[.,]\\d+)?\\s*km]\\s*(.+)$")

    private fun distance(lat: Double, lon: Double): Int {
        fun rad(d: Double) = d * PI / 180
        val h = sin(rad(lat - LAT) / 2).pow(2) + cos(rad(LAT)) * cos(rad(lat)) * sin(rad(lon - LON) / 2).pow(2)
        return (2 * 6371 * asin(sqrt(h))).toInt()
    }

    @Serializable
    private data class Row(
        val eventID: String, val location: String, val latitude: String, val longitude: String, val magnitude: String, val date: String,
        val depth: String? = null, val neighborhood: String? = null,
    )
}
