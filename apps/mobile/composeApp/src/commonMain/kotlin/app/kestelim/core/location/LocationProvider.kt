package app.kestelim.core.location

import androidx.compose.runtime.Composable

data class GeoPoint(val lat: Double, val lng: Double)

sealed interface LocationResult {
    data class Found(val point: GeoPoint) : LocationResult

    /** The user said no (or said no before): the screen keeps working without location. */
    data object Denied : LocationResult

    /** Location services off, no fix within the timeout, or no hardware. */
    data object Unavailable : LocationResult
}

/**
 * One position, only when the user asks for it (CLAUDE.md §10.1: no background location).
 * The permission prompt appears at the first call, not at app start (K-065).
 */
fun interface LocationProvider {
    suspend fun current(): LocationResult

    /** Whether the phone already lets the app know, so that asking brings up no question. */
    fun allowed(): Boolean = false

    /** This app's page in the phone's settings: once refused, only there can it be allowed. */
    fun openSettings() = Unit

    /** True where the page around the app forbids it, whatever the user says (the preview). */
    val shutOut: Boolean get() = false
}

/** Platform provider bound to the current screen (Android needs the Activity for the prompt). */
@Composable
expect fun rememberLocationProvider(): LocationProvider

/** How long to wait for a fix before giving up; the form stays usable with an address instead. */
internal const val LOCATION_TIMEOUT_MS = 15_000L
