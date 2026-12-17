package app.kestelim.core.push

import androidx.compose.runtime.Composable

// The JVM target exists only to run the Compose UI accessibility tests (K-095); it is never shipped.
// This actual does nothing, so screens using it can be rendered and audited.
private object NoNotificationPermission : NotificationPermission {
    override suspend fun isGranted() = false
    override suspend fun request() = false
    override fun openSystemSettings() = Unit
}

@Composable
actual fun rememberNotificationPermission(): NotificationPermission = NoNotificationPermission
