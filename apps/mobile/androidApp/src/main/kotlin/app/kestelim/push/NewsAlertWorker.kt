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
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import app.kestelim.KestelimApplication
import app.kestelim.MainActivity
import app.kestelim.R
import app.kestelim.web.source.AlertScheduler
import app.kestelim.web.source.NewsAlert
import app.kestelim.web.source.PlannedAlert
import java.util.concurrent.TimeUnit

/** K-203: looks at the municipality's news and announcements pages every six hours while the user wants alerts. */
class NewsAlertWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val alerts = (applicationContext as KestelimApplication).container.newsAlerts
        alerts.check()?.let { show(applicationContext, it) }
        alerts.replan()
        // Also after a failed reading: the next round comes anyway, and the site is not asked twice.
        return Result.success()
    }

    companion object {
        private const val ID = 203

        fun show(context: Context, alert: NewsAlert, tag: String? = null) {
            val tap = Intent(Intent.ACTION_VIEW, alert.link.toUri(), context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            val notification = NotificationCompat.Builder(context, FirebasePush.CHANNEL_GENERAL)
                .setSmallIcon(R.drawable.ic_stat_kestelim)
                .setContentTitle(alert.title)
                .setContentText(alert.text.substringBefore('\n'))
                .setStyle(NotificationCompat.BigTextStyle().bigText(alert.text))
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(context, tag?.hashCode() ?: ID, tap, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                .build()
            val manager = NotificationManagerCompat.from(context)
            if (!manager.areNotificationsEnabled()) return
            try {
                manager.notify(tag, ID, notification)
            } catch (e: SecurityException) {
                // Permission revoked between the check and the call: nothing to show.
            }
        }
    }
}

/** K-297: says at its time what was planned beforehand; needs no network. */
class PlannedAlertWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val d = inputData
        // The phone was off: "Market day today" the next morning would be wrong.
        if (System.currentTimeMillis() - d.getLong(AT, 0) > LATEST_MS) return Result.success()
        NewsAlertWorker.show(applicationContext, NewsAlert(d.getString(TITLE).orEmpty(), d.getString(TEXT).orEmpty(), d.getString(LINK).orEmpty()), tag = d.getString(ID))
        return Result.success()
    }

    companion object {
        private const val ID = "id"
        private const val AT = "at"
        private const val TITLE = "title"
        private const val TEXT = "text"
        private const val LINK = "link"
        private val LATEST_MS = TimeUnit.HOURS.toMillis(4)

        fun request(p: PlannedAlert) = OneTimeWorkRequestBuilder<PlannedAlertWorker>()
            .setInitialDelay((p.atMs - System.currentTimeMillis()).coerceAtLeast(0), TimeUnit.MILLISECONDS)
            // Input data may not be larger than 10 KB; no phone shows that much text either.
            .setInputData(workDataOf(ID to p.id, AT to p.atMs, TITLE to p.alert.title, TEXT to p.alert.text.take(1000), LINK to p.alert.link))
            .build()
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

    @Synchronized
    override fun plan(alerts: List<PlannedAlert>) {
        val work = WorkManager.getInstance(context)
        val now = System.currentTimeMillis()
        val new = alerts.associateBy { it.id }
        // One whose time has come may still be waiting for the phone to wake: it is left alone.
        saved.all.forEach { (id, at) -> if (id !in new && (at as Long) > now) work.cancelUniqueWork(PLAN + id) }
        alerts.forEach { work.enqueueUniqueWork(PLAN + it.id, ExistingWorkPolicy.REPLACE, PlannedAlertWorker.request(it)) }
        saved.edit().clear().apply { alerts.forEach { putLong(it.id, it.atMs) } }.apply()
    }

    override fun show(alert: NewsAlert) = NewsAlertWorker.show(context, alert)

    /** What was planned last, by id. */
    private val saved get() = context.getSharedPreferences("planned-alerts", Context.MODE_PRIVATE)

    private companion object {
        const val NAME = "news-alerts"
        const val PLAN = "plan-"
    }
}
