package app.kestelim.web.source

import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.resources.Res
import app.kestelim.resources.web_alert_announcement
import app.kestelim.resources.web_alert_many
import app.kestelim.resources.web_alert_news
import kotlin.time.Clock
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.jetbrains.compose.resources.getString

/** The phone's own scheduler for work in the background: WorkManager on Android, BGTaskScheduler on iOS. */
interface AlertScheduler {
    /** Also called at every start of the app while alerts are on, so it must not begin the wait anew. */
    fun start()
    fun stop()
}

object NoAlertScheduler : AlertScheduler {
    override fun start() = Unit
    override fun stop() = Unit
}

/** A notification ready to be shown; [link] is the kestelim:// address its tap opens. */
data class NewsAlert(val title: String, val text: String, val link: String)

/**
 * "Bildirimler" (K-203): the phone itself looks at the site's news and announcements a few times a day and says when
 * there is something new. No server, no account, no token. Off until the user turns it on.
 */
class NewsAlerts(
    private val content: KestelWebContent,
    private val store: KeyValueStore,
    private val clock: Clock,
    private val scheduler: AlertScheduler,
) {
    internal data class Entry(val title: String, val url: String, val isNews: Boolean)

    private val _on = MutableStateFlow(store.getString(KEY) == "1")
    val on: StateFlow<Boolean> = _on.asStateFlow()

    init {
        if (_on.value) scheduler.start()
    }

    fun turn(on: Boolean) {
        if (on) store.putString(KEY, "1") else store.remove(KEY)
        _on.value = on
        if (on) scheduler.start() else scheduler.stop()
    }

    /** Called in the background. Null when there is nothing to say. */
    suspend fun check(): NewsAlert? {
        val found = findNew()
        val first = found.firstOrNull() ?: return null
        if (found.size == 1) {
            return NewsAlert(getString(if (first.isNews) Res.string.web_alert_news else Res.string.web_alert_announcement), first.title, linkTo(first))
        }
        val list = if (found.any { it.isNews }) "haberler" else "duyurular"
        return NewsAlert(getString(Res.string.web_alert_many, found.size.toString()), found.take(MAX_LINES).joinToString("\n") { "• ${it.title}" }, PAGE + list)
    }

    /** What appeared since the lists were last read, by this check or by the user. */
    internal suspend fun findNew(): List<Entry> {
        // Nobody wants a phone to ring at night, and a later check finds the same entries.
        if (!_on.value || KestelTime.local(clock.now()).hour !in HOURS) return emptyList()
        val before = content.marks.new.value
        // The app then opens with who is on duty and the prayer times already there (K-291).
        content.dutyPharmacies()
        content.prayerTimes()
        val entries = content.announcements().value.orEmpty().map { Entry(it.title, it.url, isNews = false) } +
            content.news().value.orEmpty().map { Entry(it.title, it.url, isNews = true) }
        val added = content.marks.new.value - before
        return entries.filter { it.url in added }
    }

    internal companion object {
        private const val KEY = "web.alerts"
        private const val PAGE = "${DeepLinks.SCHEME}://page/"
        private const val MAX_LINES = 4
        private val HOURS = 8..20

        /** The entry itself, or its list when the address has a form that links do not accept. */
        fun linkTo(entry: Entry): String =
            (PAGE + entry.url.removePrefix(WebParsers.BASE + "/")).takeIf { DeepLinks.fromUri(it) != null } ?: (PAGE + if (entry.isNews) "haberler" else "duyurular")
    }
}
