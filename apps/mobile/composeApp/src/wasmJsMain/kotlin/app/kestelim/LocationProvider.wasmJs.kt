package app.kestelim.core.location

import androidx.compose.runtime.Composable

// Used only by the earlier screens (AppEdition.LEGACY), which the browser version never shows (K-208).
@Composable
actual fun rememberLocationProvider(): LocationProvider = LocationProvider { LocationResult.Unavailable }
