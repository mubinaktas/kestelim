package app.kestelim.push

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import androidx.core.app.NotificationManagerCompat
import app.kestelim.BuildConfig
import app.kestelim.R
import app.kestelim.core.push.PushTokenSource
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.messaging.FirebaseMessaging
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine

/**
 * Firebase is started by hand from BuildConfig values instead of google-services.json, so the
 * repository holds no Firebase config and a build without it simply has push off (K-091).
 */
object FirebasePush {
    const val CHANNEL_GENERAL = "general"

    fun init(context: Context): Boolean {
        val values = listOf(BuildConfig.FIREBASE_APP_ID, BuildConfig.FIREBASE_API_KEY, BuildConfig.FIREBASE_PROJECT_ID, BuildConfig.FIREBASE_SENDER_ID)
        if (values.any { it.isBlank() }) return false
        return try {
            if (FirebaseApp.getApps(context).isEmpty()) {
                FirebaseApp.initializeApp(
                    context,
                    FirebaseOptions.Builder()
                        .setApplicationId(BuildConfig.FIREBASE_APP_ID)
                        .setApiKey(BuildConfig.FIREBASE_API_KEY)
                        .setProjectId(BuildConfig.FIREBASE_PROJECT_ID)
                        .setGcmSenderId(BuildConfig.FIREBASE_SENDER_ID)
                        .build(),
                )
            }
            true
        } catch (e: Exception) {
            false
        }
    }

    /** One channel for now; per-topic channels come with the topic list (appointments, complaints …). */
    fun createChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_GENERAL, context.getString(R.string.notification_channel_general), NotificationManager.IMPORTANCE_DEFAULT),
        )
    }
}

/** No token while the user has notifications off: the server then records "no push" for this install. */
class FirebasePushTokenSource(private val context: Context, override val isConfigured: Boolean) : PushTokenSource {
    override suspend fun currentToken(): String? {
        if (!isConfigured || !NotificationManagerCompat.from(context).areNotificationsEnabled()) return null
        return suspendCancellableCoroutine { cont ->
            FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                if (cont.isActive) cont.resume(if (task.isSuccessful) task.result else null)
            }
        }
    }
}
