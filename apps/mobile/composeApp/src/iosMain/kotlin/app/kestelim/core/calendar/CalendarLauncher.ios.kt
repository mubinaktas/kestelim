package app.kestelim.core.calendar

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlin.coroutines.resume
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import platform.EventKit.EKAlarm
import platform.EventKit.EKEntityType
import platform.EventKit.EKEvent
import platform.EventKit.EKEventStore
import platform.EventKitUI.EKEventEditViewAction
import platform.EventKitUI.EKEventEditViewController
import platform.EventKitUI.EKEventEditViewDelegateProtocol
import platform.Foundation.NSDate
import platform.Foundation.dateWithTimeIntervalSince1970
import platform.UIKit.UIApplication
import platform.UIKit.UIDevice
import platform.UIKit.UIViewController
import platform.darwin.NSObject

@Composable
actual fun rememberCalendarLauncher(): CalendarLauncher = remember { IosCalendarLauncher() }

/**
 * EKEventEditViewController: the user reviews and saves the event. iOS 17+ shows it without any
 * calendar permission; iOS 15–16 ask first (Info.plist NSCalendarsUsageDescription).
 */
private class IosCalendarLauncher : CalendarLauncher {
    private val store = EKEventStore()
    private var delegate: EditDelegate? = null

    override suspend fun add(event: CalendarEvent): Boolean = withContext(Dispatchers.Main) {
        if (!requestAccessIfNeeded()) return@withContext false
        val presenter = topViewController() ?: return@withContext false
        val ekEvent = EKEvent.eventWithEventStore(store).apply {
            title = event.title
            startDate = event.startsAt.toNsDate()
            endDate = event.endsAt.toNsDate()
            location = event.location
            notes = event.notes
            calendar = store.defaultCalendarForNewEvents
            addAlarm(EKAlarm.alarmWithRelativeOffset(-REMINDER_MINUTES_BEFORE * 60.0))
        }
        val editor = EKEventEditViewController()
        editor.eventStore = store
        editor.event = ekEvent
        val d = EditDelegate { delegate = null }
        delegate = d
        editor.editViewDelegate = d
        presenter.presentViewController(editor, animated = true, completion = null)
        true
    }

    @Suppress("DEPRECATION") // requestAccessToEntityType is the iOS 15–16 API; iOS 17+ needs no access for the editor.
    private suspend fun requestAccessIfNeeded(): Boolean {
        val major = UIDevice.currentDevice.systemVersion.substringBefore('.').toIntOrNull() ?: 0
        if (major >= 17) return true // the editor runs outside the app; asking would request *full* access
        return suspendCancellableCoroutine { cont ->
            store.requestAccessToEntityType(EKEntityType.EKEntityTypeEvent) { granted, _ ->
                if (cont.isActive) cont.resume(granted)
            }
        }
    }

    private fun topViewController(): UIViewController? {
        var vc = UIApplication.sharedApplication.keyWindow?.rootViewController
        while (vc?.presentedViewController != null) vc = vc.presentedViewController
        return vc
    }
}

private class EditDelegate(private val onDone: () -> Unit) : NSObject(), EKEventEditViewDelegateProtocol {
    override fun eventEditViewController(controller: EKEventEditViewController, didCompleteWithAction: EKEventEditViewAction) {
        controller.dismissViewControllerAnimated(true, completion = null)
        onDone()
    }
}

private fun kotlin.time.Instant.toNsDate(): NSDate = NSDate.dateWithTimeIntervalSince1970(toEpochMilliseconds() / 1000.0)
