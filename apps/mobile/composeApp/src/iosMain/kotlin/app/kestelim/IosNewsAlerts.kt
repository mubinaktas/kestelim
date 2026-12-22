package app.kestelim

import app.kestelim.web.source.AlertScheduler
import app.kestelim.web.source.NewsAlert
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch
import platform.BackgroundTasks.BGAppRefreshTaskRequest
import platform.BackgroundTasks.BGTask
import platform.BackgroundTasks.BGTaskScheduler
import platform.Foundation.NSDate
import platform.Foundation.dateWithTimeIntervalSinceNow
import platform.UserNotifications.UNMutableNotificationContent
import platform.UserNotifications.UNNotification
import platform.UserNotifications.UNNotificationPresentationOptionBanner
import platform.UserNotifications.UNNotificationPresentationOptionList
import platform.UserNotifications.UNNotificationPresentationOptions
import platform.UserNotifications.UNNotificationRequest
import platform.UserNotifications.UNNotificationResponse
import platform.UserNotifications.UNNotificationSound
import platform.UserNotifications.UNUserNotificationCenter
import platform.UserNotifications.UNUserNotificationCenterDelegateProtocol
import platform.darwin.NSObject

/**
 * K-203 on iOS: the system wakes the app when it thinks fit (BGAppRefreshTask, never more often than [EVERY]), the
 * shared code looks at the site, and a local notification tells what is new. No push server and no entitlement.
 */
@OptIn(ExperimentalForeignApi::class)
object IosNewsAlerts : AlertScheduler {
    /** Also in Info.plist, BGTaskSchedulerPermittedIdentifiers. */
    private const val TASK = "app.kestelim.news"
    private const val EVERY = 6 * 60 * 60.0
    private const val LINK = "link"

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var apiBaseUrl = ""

    private val taps = object : NSObject(), UNUserNotificationCenterDelegateProtocol {
        override fun userNotificationCenter(
            center: UNUserNotificationCenter,
            didReceiveNotificationResponse: UNNotificationResponse,
            withCompletionHandler: () -> Unit,
        ) {
            (didReceiveNotificationResponse.notification.request.content.userInfo[LINK] as? String)?.let(IosDeepLinks::openUrl)
            withCompletionHandler()
        }

        override fun userNotificationCenter(
            center: UNUserNotificationCenter,
            willPresentNotification: UNNotification,
            withCompletionHandler: (UNNotificationPresentationOptions) -> Unit,
        ) = withCompletionHandler(UNNotificationPresentationOptionBanner or UNNotificationPresentationOptionList)
    }

    /** From `application(_:didFinishLaunchingWithOptions:)`: iOS accepts neither the task nor the tap handler later. */
    fun launch(apiBaseUrl: String) {
        this.apiBaseUrl = apiBaseUrl
        UNUserNotificationCenter.currentNotificationCenter().delegate = taps
        BGTaskScheduler.sharedScheduler.registerForTaskWithIdentifier(TASK, usingQueue = null) { task -> task?.let(::run) }
    }

    private fun run(task: BGTask) {
        val work = scope.launch {
            val alerts = iosContainer(apiBaseUrl).newsAlerts
            // One request brings one wake-up: ask for the next before anything can go wrong.
            if (alerts.on.value) submit()
            val alert = runCatching { alerts.check() }.getOrNull()
            // Out of time: the expiration handler has already said so.
            ensureActive()
            if (alert != null) show(alert)
            task.setTaskCompletedWithSuccess(true)
        }
        task.expirationHandler = {
            work.cancel()
            task.setTaskCompletedWithSuccess(false)
        }
    }

    /** Leaves a waiting request alone; a new one would start the six hours again each time the app is opened. */
    override fun start() = BGTaskScheduler.sharedScheduler.getPendingTaskRequestsWithCompletionHandler { waiting ->
        if (waiting.orEmpty().isEmpty()) submit()
    }

    override fun stop() = BGTaskScheduler.sharedScheduler.cancelTaskRequestWithIdentifier(TASK)

    private fun submit() {
        val request = BGAppRefreshTaskRequest(TASK)
        request.earliestBeginDate = NSDate.dateWithTimeIntervalSinceNow(EVERY)
        BGTaskScheduler.sharedScheduler.submitTaskRequest(request, null)
    }

    private fun show(alert: NewsAlert) {
        val content = UNMutableNotificationContent()
        content.setTitle(alert.title)
        content.setBody(alert.text)
        content.setSound(UNNotificationSound.defaultSound)
        content.setUserInfo(mapOf<Any?, Any?>(LINK to alert.link))
        // Same identifier: a newer one takes the place of one not read yet.
        val request = UNNotificationRequest.requestWithIdentifier(TASK, content, null)
        UNUserNotificationCenter.currentNotificationCenter().addNotificationRequest(request, null)
    }
}
