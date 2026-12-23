package app.kestelim.core.push

import androidx.compose.runtime.Composable

// Used only by the earlier screens (AppEdition.LEGACY), which the browser version never shows (K-208).
private object NoNotificationPermission : NotificationPermission {
    override suspend fun isGranted() = false
    override suspend fun request() = false
    override fun openSystemSettings() = Unit
}

@Composable
actual fun rememberNotificationPermission(): NotificationPermission = NoNotificationPermission
