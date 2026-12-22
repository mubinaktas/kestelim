package app.kestelim.push

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.net.toUri
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import app.kestelim.KestelimApplication
import app.kestelim.MainActivity
import app.kestelim.R
import app.kestelim.web.source.AlertScheduler
import app.kestelim.web.source.NewsAlert
import java.util.concurrent.TimeUnit

/** K-203: looks at the municipality's news and announcements pages every six hours while the user wants alerts. */
class NewsAlertWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        (applicationContext as KestelimApplication).container.newsAlerts.check()?.let { show(applicationContext, it) }
        // Also after a failed reading: the next round comes anyway, and the site is not asked twice.
        return Result.success()
    }

    companion object {
        private const val ID = 203

        fun show(context: Context, alert: NewsAlert) {
            val tap = Intent(Intent.ACTION_VIEW, alert.link.toUri(), context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            val notification = NotificationCompat.Builder(context, FirebasePush.CHANNEL_GENERAL)
                .setSmallIcon(R.drawable.ic_stat_kestelim)
                .setContentTitle(alert.title)
                .setContentText(alert.text.substringBefore('\n'))
                .setStyle(NotificationCompat.BigTextStyle().bigText(alert.text))
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(context, ID, tap, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                .build()
            val manager = NotificationManagerCompat.from(context)
            if (!manager.areNotificationsEnabled()) return
            try {
                manager.notify(ID, notification)
            } catch (e: SecurityException) {
                // Permission revoked between the check and the call: nothing to show.
            }
        }
    }
}

class WorkAlertScheduler(private val context: Context) : AlertScheduler {
    override fun start() {
        val work = PeriodicWorkRequestBuilder<NewsAlertWorker>(6, TimeUnit.HOURS)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).setRequiresBatteryNotLow(true).build())
            .build()
        // KEEP: opening the app does not begin the six hours again.
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(NAME, ExistingPeriodicWorkPolicy.KEEP, work)
    }

    override fun stop() {
        WorkManager.getInstance(context).cancelUniqueWork(NAME)
    }

    private companion object {
        const val NAME = "news-alerts"
    }
}
