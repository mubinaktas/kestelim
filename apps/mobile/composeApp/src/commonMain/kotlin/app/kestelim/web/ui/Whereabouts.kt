package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import app.kestelim.core.location.Geo
import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.resources.Res
import app.kestelim.resources.web_city_by
import app.kestelim.resources.web_locate_asking
import app.kestelim.resources.web_locate_denied
import app.kestelim.resources.web_locate_here
import app.kestelim.resources.web_locate_none
import app.kestelim.resources.web_locate_outside
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.Locating
import app.kestelim.web.source.MapPoint
import kotlin.time.Duration
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.sync.Mutex
import org.jetbrains.compose.resources.stringResource

/**
 * Where the user stands (K-290, by the user's wish in place of K-195): asked for when a list or the map needs it, only while such a
 * screen is open. The position lives here, in the memory of the phone; it is neither kept nor sent.
 */
internal class Whereabouts(private val provider: LocationProvider? = null, private val settings: Locating? = null) {
    enum class State { OFF, ASKING, FOUND, DENIED, UNAVAILABLE }

    var state by mutableStateOf(State.OFF)
        private set
    var point by mutableStateOf<GeoPoint?>(null)
        private set
    var on by mutableStateOf(false)
        private set
    private val turn = Mutex()

    /** A page that lives from distances was opened: unless the user has turned it off, the phone is asked. */
    fun arrive() { if (settings?.wanted != false) turnOn() }

    /** The home page brings up no question: it only shows what is allowed already. */
    fun arriveQuietly() { if (settings?.wanted == true && provider?.allowed() == true) turnOn() }

    fun turnOn() {
        if (on || provider == null) return
        settings?.set(true)
        state = State.ASKING
        on = true
    }

    fun turnOff() {
        settings?.set(false)
        on = false
        point = null
        state = State.OFF
    }

    suspend fun look() {
        if (provider == null || !turn.tryLock()) return
        try {
            val r = provider.current()
            if (!on) return
            when (r) {
                is LocationResult.Found -> { point = r.point; state = State.FOUND }
                LocationResult.Denied -> { on = false; point = null; state = State.DENIED }
                // A short loss, as in a tunnel, does not take the distances away.
                LocationResult.Unavailable -> if (point == null) state = State.UNAVAILABLE
            }
        } finally {
            turn.unlock()
        }
    }

    fun metresTo(lat: Double?, lng: Double?): Int? = point?.let { p -> if (lat == null || lng == null) null else Geo.distanceMeters(p, GeoPoint(lat, lng)).toInt() }
    val onMap: MapPoint? get() = point?.let { CityMap.point(it.lat, it.lng) }
}

internal val LocalWhereabouts = staticCompositionLocalOf { Whereabouts() }

@Composable
internal fun rememberWhereabouts(provider: LocationProvider, settings: Locating): Whereabouts = remember(provider, settings) { Whereabouts(provider, settings) }

/** Looks again every so often while this screen is in front. */
@Composable
internal fun FollowMe(every: Duration, where: Whereabouts = LocalWhereabouts.current) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(where, where.on) {
        while (where.on) {
            lifecycle.currentStateFlow.first { it == Lifecycle.State.RESUMED }
            where.look()
            delay(every)
        }
    }
}

/** One line: where the user is, or why that is not known. Null while nobody has asked. */
@Composable
internal fun whereText(where: Whereabouts): String? = when (where.state) {
    Whereabouts.State.OFF -> null
    Whereabouts.State.ASKING -> stringResource(Res.string.web_locate_asking)
    Whereabouts.State.DENIED -> stringResource(Res.string.web_locate_denied)
    Whereabouts.State.UNAVAILABLE -> stringResource(Res.string.web_locate_none)
    Whereabouts.State.FOUND -> where.onMap?.let { at ->
        remember(at) { CityMap.hoodAt(at)?.name to CityMap.streetNear(at, 75)?.name }.let { (hood, street) ->
            if (hood == null) stringResource(Res.string.web_locate_outside)
            else stringResource(Res.string.web_locate_here, listOfNotNull(hood, street?.let { stringResource(Res.string.web_city_by, it) }).joinToString(", "))
        }
    }
}
