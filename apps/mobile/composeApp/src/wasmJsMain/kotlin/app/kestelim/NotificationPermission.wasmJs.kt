package app.kestelim.core.push

import androidx.compose.runtime.Composable

// A browser page has no notifications; "Bildirimler" can be looked at and says where they do come (K-297).
private object NoNotificationPermission : NotificationPermission {
    override suspend fun isGranted() = true
    override suspend fun request() = true
    override fun openSystemSettings() = Unit
}

@Composable
actual fun rememberNotificationPermission(): NotificationPermission = NoNotificationPermission
