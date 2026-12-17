package app.kestelim.core.location

import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

object Geo {
    private const val EARTH_RADIUS_M = 6_371_000.0

    /** Great-circle (haversine) distance in metres; plenty accurate inside a district. */
    fun distanceMeters(a: GeoPoint, b: GeoPoint): Double {
        val dLat = (b.lat - a.lat).toRadians()
        val dLng = (b.lng - a.lng).toRadians()
        val h = sin(dLat / 2).let { it * it } +
            cos(a.lat.toRadians()) * cos(b.lat.toRadians()) * sin(dLng / 2).let { it * it }
        return 2 * EARTH_RADIUS_M * asin(sqrt(h.coerceIn(0.0, 1.0)))
    }

    /** "350 m" under a kilometre (rounded to 10 m), else "1,2 km" (Turkish decimal comma). */
    fun formatDistance(meters: Double): String {
        val rounded = ((meters / 10).roundToInt() * 10).coerceAtLeast(10)
        if (rounded < 1000) return "$rounded m"
        val tenths = (meters / 100).roundToInt()
        return "${tenths / 10},${tenths % 10} km"
    }

    private fun Double.toRadians() = this * kotlin.math.PI / 180.0
}
