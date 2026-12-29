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
import platform.CoreLocation.kCLLocationAccuracyHundredMeters
import platform.Foundation.NSDate
import platform.Foundation.NSError
import platform.Foundation.NSURL
import platform.Foundation.timeIntervalSince1970
import platform.UIKit.UIApplication
import platform.UIKit.UIApplicationOpenSettingsURLString
import platform.darwin.NSObject

@Composable
actual fun rememberLocationProvider(): LocationProvider = remember { IosLocationProvider() }

/** "When in use" only (Info.plist NSLocationWhenInUseUsageDescription); no background mode. */
private class IosLocationProvider : LocationProvider {
    private val manager = CLLocationManager().apply { desiredAccuracy = kCLLocationAccuracyHundredMeters }

    /** CLLocationManager keeps only a weak reference to its delegate. */
    private var delegate: OneShotDelegate? = null

    private fun recent(): LocationResult.Found? =
        manager.location?.takeIf { allowed() && it.horizontalAccuracy >= 0 && NSDate().timeIntervalSince1970 - it.timestamp.timeIntervalSince1970 < 600 }?.found()

    override fun allowed() = manager.authorizationStatus.let { it == kCLAuthorizationStatusAuthorizedWhenInUse || it == kCLAuthorizationStatusAuthorizedAlways }

    override fun openSettings() {
        val url = NSURL.URLWithString(UIApplicationOpenSettingsURLString) ?: return
        UIApplication.sharedApplication.openURL(url, options = emptyMap<Any?, Any?>(), completionHandler = null)
    }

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
        // Inside a house a fresh fix can fail or take too long: then where the phone last knew itself to be, if that is not long ago.
        if (result == null || result == LocationResult.Unavailable) recent() ?: LocationResult.Unavailable else result
    }
}

@OptIn(ExperimentalForeignApi::class)
private fun CLLocation.found(): LocationResult.Found = coordinate.useContents { LocationResult.Found(GeoPoint(latitude, longitude)) }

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

    override fun locationManager(manager: CLLocationManager, didUpdateLocations: List<*>) {
        val location = didUpdateLocations.lastOrNull() as? CLLocation ?: return finish(LocationResult.Unavailable)
        finish(location.found())
    }

    override fun locationManager(manager: CLLocationManager, didFailWithError: NSError) {
        finish(LocationResult.Unavailable)
    }
}
