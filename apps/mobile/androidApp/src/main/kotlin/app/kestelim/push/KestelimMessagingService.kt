package app.kestelim.push

import android.app.PendingIntent
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import app.kestelim.KestelimApplication
import app.kestelim.MainActivity
import app.kestelim.R
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/**
 * Token rotation goes to the server (POST /devices). Messages that arrive while the app is open
 * are shown like background ones; the system shows "notification" messages itself otherwise.
 */
class KestelimMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        (application as KestelimApplication).container.deviceRegistrar.onNewToken(token)
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val title = message.notification?.title ?: message.data["title"] ?: return
        val body = message.notification?.body ?: message.data["body"]
        // The message data (type/id, never personal data) rides along so the tap opens the right screen (K-152).
        val tap = Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        message.data.forEach { (k, v) -> tap.putExtra(k, v) }
        val open = PendingIntent.getActivity(
            this,
            // Distinct request codes: otherwise FLAG_UPDATE_CURRENT gives every earlier notification the newest extras.
            message.messageId?.hashCode() ?: message.data.hashCode(),
            tap,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val notification = NotificationCompat.Builder(this, FirebasePush.CHANNEL_GENERAL)
            .setSmallIcon(R.drawable.ic_stat_kestelim)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setContentIntent(open)
            .build()
        val manager = NotificationManagerCompat.from(this)
        if (manager.areNotificationsEnabled()) {
            try {
                manager.notify(message.messageId?.hashCode() ?: System.currentTimeMillis().toInt(), notification)
            } catch (e: SecurityException) {
                // Permission revoked between the check and the call: nothing to show.
            }
        }
    }
}
