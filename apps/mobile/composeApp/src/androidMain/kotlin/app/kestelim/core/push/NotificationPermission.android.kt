package app.kestelim.core.push

import android.Manifest
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.NotificationManagerCompat
import kotlinx.coroutines.CompletableDeferred

private object PendingPermission {
    var answer: CompletableDeferred<Boolean>? = null
}

@Composable
actual fun rememberNotificationPermission(): NotificationPermission {
    val context = LocalContext.current.applicationContext
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        PendingPermission.answer?.complete(granted)
        PendingPermission.answer = null
    }
    return remember(context, launcher) {
        object : NotificationPermission {
            // Also false when the user turned notifications off in system settings.
            override suspend fun isGranted() = NotificationManagerCompat.from(context).areNotificationsEnabled()

            override suspend fun request(): Boolean {
                if (isGranted()) return true
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return false // off in settings: only settings can turn it on
                val answer = CompletableDeferred<Boolean>()
                PendingPermission.answer = answer
                launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
                return answer.await() && isGranted()
            }

            override fun openSystemSettings() = openNotificationSettings(context)
        }
    }
}

private fun openNotificationSettings(context: Context) {
    val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
    } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
    }
    runCatching { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
}
