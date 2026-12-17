package app.kestelim.core.location

import androidx.compose.runtime.Composable

// The JVM target exists only to run the Compose UI accessibility tests (K-095); it is never shipped.
// This actual does nothing, so screens using it can be rendered and audited.
@Composable
actual fun rememberLocationProvider(): LocationProvider = LocationProvider { LocationResult.Unavailable }
