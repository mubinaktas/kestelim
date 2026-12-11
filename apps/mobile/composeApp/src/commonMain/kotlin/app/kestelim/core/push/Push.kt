package app.kestelim.core.push

import androidx.compose.runtime.Composable

/**
 * The platform's push token (Firebase Cloud Messaging; on iOS FCM over APNs).
 * A build without a Firebase project has no source: push stays off and everything else works (K-091).
 */
interface PushTokenSource {
    val isConfigured: Boolean

    /** Null when push is not configured, the user said no, or the token cannot be fetched now. */
    suspend fun currentToken(): String?
}

object NoPushTokenSource : PushTokenSource {
    override val isConfigured = false
    override suspend fun currentToken(): String? = null
}

/**
 * OS permission to show notifications. Asked only when the user taps "Bildirimlere izin ver"
 * (CLAUDE.md §10.1: consent for notifications is separate and optional), never at app start.
 * Android 13+ runtime permission; older Android always allows. iOS UNUserNotificationCenter.
 */
interface NotificationPermission {
    suspend fun isGranted(): Boolean

    /** Shows the system prompt when it can still be shown; true when notifications are allowed afterwards. */
    suspend fun request(): Boolean

    /** After a permanent "no" only the system settings can change it. */
    fun openSystemSettings()
}

@Composable
expect fun rememberNotificationPermission(): NotificationPermission
