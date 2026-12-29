package app.kestelim.core.location

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlin.coroutines.resume
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.useContents
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import platform.CoreLocation.CLLocation
import platform.CoreLocation.CLLocationManager
import platform.CoreLocation.CLLocationManagerDelegateProtocol
import platform.CoreLocation.kCLAuthorizationStatusAuthorizedAlways
import platform.CoreLocation.kCLAuthorizationStatusAuthorizedWhenInUse
import platform.CoreLocation.kCLAuthorizationStatusDenied
import platform.CoreLocation.kCLAuthorizationStatusNotDetermined
import platform.CoreLocation.kCLAuthorizationStatusRestricted
import platform.CoreLocation.kCLLocationAccuracyNearestTenMeters
import platform.Foundation.NSError
import platform.darwin.NSObject

@Composable
actual fun rememberLocationProvider(): LocationProvider = remember { IosLocationProvider() }

/** "When in use" only (Info.plist NSLocationWhenInUseUsageDescription); no background mode. */
private class IosLocationProvider : LocationProvider {
    private val manager = CLLocationManager().apply { desiredAccuracy = kCLLocationAccuracyNearestTenMeters }

    /** CLLocationManager keeps only a weak reference to its delegate. */
    private var delegate: OneShotDelegate? = null

    override fun allowed() = manager.authorizationStatus.let { it == kCLAuthorizationStatusAuthorizedWhenInUse || it == kCLAuthorizationStatusAuthorizedAlways }

    override suspend fun current(): LocationResult = withContext(Dispatchers.Main) {
        // While the question of the phone is open, its answer is waited for.
        val result = withTimeoutOrNull(if (manager.authorizationStatus == kCLAuthorizationStatusNotDetermined) 4 * LOCATION_TIMEOUT_MS else LOCATION_TIMEOUT_MS) {
            suspendCancellableCoroutine { cont ->
                val d = OneShotDelegate(cont)
                delegate = d
                manager.delegate = d
                cont.invokeOnCancellation { manager.stopUpdatingLocation() }
                when (manager.authorizationStatus) {
                    kCLAuthorizationStatusNotDetermined -> manager.requestWhenInUseAuthorization() // delegate continues
                    kCLAuthorizationStatusDenied, kCLAuthorizationStatusRestricted -> d.finish(LocationResult.Denied)
                    else -> manager.requestLocation()
                }
            }
        }
        manager.delegate = null
        delegate = null
        result ?: LocationResult.Unavailable
    }
}

private class OneShotDelegate(
    private val cont: CancellableContinuation<LocationResult>,
) : NSObject(), CLLocationManagerDelegateProtocol {

    fun finish(result: LocationResult) {
        if (cont.isActive) cont.resume(result)
    }

    override fun locationManagerDidChangeAuthorization(manager: CLLocationManager) {
        when (manager.authorizationStatus) {
            kCLAuthorizationStatusNotDetermined -> Unit // the prompt is still open
            kCLAuthorizationStatusDenied, kCLAuthorizationStatusRestricted -> finish(LocationResult.Denied)
            else -> manager.requestLocation()
        }
    }

    @OptIn(ExperimentalForeignApi::class)
    override fun locationManager(manager: CLLocationManager, didUpdateLocations: List<*>) {
        val location = didUpdateLocations.lastOrNull() as? CLLocation ?: return finish(LocationResult.Unavailable)
        location.coordinate.useContents { finish(LocationResult.Found(GeoPoint(latitude, longitude))) }
    }

    override fun locationManager(manager: CLLocationManager, didFailWithError: NSError) {
        finish(LocationResult.Unavailable)
    }
}
