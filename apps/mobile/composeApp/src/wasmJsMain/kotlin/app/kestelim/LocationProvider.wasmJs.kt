package app.kestelim.core.location

import androidx.compose.runtime.Composable
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine

/** The browser asks the user itself; a page inside another page may not be allowed to ask at all. */
@Composable
actual fun rememberLocationProvider(): LocationProvider = BrowserLocation

private object BrowserLocation : LocationProvider {
    override val shutOut get() = insideAnotherPage()

    override suspend fun current(): LocationResult = suspendCancellableCoroutine { cont ->
        locate(
            found = { lat, lng -> if (cont.isActive) cont.resume(LocationResult.Found(GeoPoint(lat, lng))) },
            failed = { denied -> if (cont.isActive) cont.resume(if (denied) LocationResult.Denied else LocationResult.Unavailable) },
        )
    }
}

private fun insideAnotherPage(): Boolean = js("window.self !== window.top")

private fun locate(found: (Double, Double) -> Unit, failed: (Boolean) -> Unit): Unit = js(
    """{
    if (!navigator.geolocation) { failed(false); return; }
    navigator.geolocation.getCurrentPosition(p => found(p.coords.latitude, p.coords.longitude), e => failed(e.code === 1), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
    }""",
)
