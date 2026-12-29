package app.kestelim.core.location

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.CancellationSignal
import android.os.SystemClock
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import kotlin.coroutines.resume
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull

@Composable
actual fun rememberLocationProvider(): LocationProvider {
    val context = LocalContext.current.applicationContext
    val holder = remember { PermissionHolder() }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { result ->
        holder.pending?.complete(result.values.any { it })
        holder.pending = null
    }
    return remember(context, launcher) {
        AndroidLocationProvider(context) {
            val answer = CompletableDeferred<Boolean>()
            holder.pending = answer
            launcher.launch(PERMISSIONS)
            answer.await()
        }
    }
}

private class PermissionHolder {
    var pending: CompletableDeferred<Boolean>? = null
}

private val PERMISSIONS = arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)

/** Precise when the user grants it; an approximate position is enough to go on with. */
private class AndroidLocationProvider(
    private val context: Context,
    private val requestPermission: suspend () -> Boolean,
) : LocationProvider {

    private fun granted() = PERMISSIONS.any { ContextCompat.checkSelfPermission(context, it) == PackageManager.PERMISSION_GRANTED }
    override fun allowed() = granted()
    override fun openSettings() {
        runCatching { context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    override suspend fun current(): LocationResult {
        if (!granted() && !requestPermission()) return LocationResult.Denied
        val manager = context.getSystemService(LocationManager::class.java) ?: return LocationResult.Unavailable
        val open = PROVIDERS.filter { runCatching { manager.isProviderEnabled(it) }.getOrDefault(false) }
        if (open.isEmpty()) return LocationResult.Unavailable
        // Satellites are not seen inside a house: each source has its share of the time, then the next is asked.
        val fix = open.firstNotNullOfOrNull { withTimeoutOrNull(LOCATION_TIMEOUT_MS / open.size) { ask(manager, it) } } ?: open.firstNotNullOfOrNull { last(manager, it) }
        return fix?.let { LocationResult.Found(GeoPoint(it.latitude, it.longitude)) } ?: LocationResult.Unavailable
    }

    @SuppressLint("MissingPermission") // checked by granted() just before; older phones refuse GPS for an approximate position
    private suspend fun ask(manager: LocationManager, provider: String): Location? = suspendCancellableCoroutine { cont ->
        val signal = CancellationSignal()
        cont.invokeOnCancellation { signal.cancel() }
        try {
            LocationManagerCompat.getCurrentLocation(manager, provider, signal, ContextCompat.getMainExecutor(context)) { if (cont.isActive) cont.resume(it) }
        } catch (_: SecurityException) {
            if (cont.isActive) cont.resume(null)
        }
    }

    /** Where the phone last knew itself to be, if that is not long ago. */
    @SuppressLint("MissingPermission")
    private fun last(manager: LocationManager, provider: String): Location? =
        runCatching { manager.getLastKnownLocation(provider) }.getOrNull()?.takeIf { SystemClock.elapsedRealtimeNanos() - it.elapsedRealtimeNanos < 10 * 60_000_000_000L }

    private companion object {
        /** "fused" joins satellites, Wi-Fi and masts; phones have it since Android 12. */
        val PROVIDERS = listOfNotNull(if (Build.VERSION.SDK_INT >= 31) LocationManager.FUSED_PROVIDER else null, LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
    }
}
