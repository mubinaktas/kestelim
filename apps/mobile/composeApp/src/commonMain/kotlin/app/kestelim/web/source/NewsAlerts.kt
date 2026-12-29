package app.kestelim.web.source

import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.resources.Res
import app.kestelim.resources.web_alert_announcement
import app.kestelim.resources.web_alert_many
import app.kestelim.resources.web_alert_news
import app.kestelim.resources.web_alert_try_text
import app.kestelim.resources.web_alert_try_title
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

    /** False where no notification can come: the page then says so. */
    val delivers: Boolean get() = true

    /** The whole of what is to come: takes the place of an earlier plan. The phone shows each at its time, also offline. */
    fun plan(alerts: List<PlannedAlert>) = Unit
    fun show(alert: NewsAlert) = Unit
}

object NoAlertScheduler : AlertScheduler {
    override fun start() = Unit
    override fun stop() = Unit
    override val delivers get() = false
}

/** A notification ready to be shown; [link] is the kestelim:// address its tap opens. */
data class NewsAlert(val title: String, val text: String, val link: String)

/** What the user can have notifications about (K-297). The daily ones wait to be asked for. */
enum class AlertTopic(val key: String, val byDefault: Boolean) {
    NEWS("news", true), DUTY("duty", false), MARKETS("markets", false), EVENTS("events", true), WEATHER("weather", true), DAYS("days", true),
}

/** One with a time of its own. [id] stays the same from plan to plan. */
data class PlannedAlert(val id: String, val topic: AlertTopic, val atMs: Long, val alert: NewsAlert)

/**
 * "Bildirimler" (K-203): the phone itself looks at the site's news and announcements a few times a day and says when
 * there is something new. What has a day of its own (K-297: duties, markets, events, weather, important days) is handed to
 * the phone beforehand. No server, no account, no token. Off until the user turns it on.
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

    private val _topics = MutableStateFlow(store.getString(TOPICS)?.split(',')?.let { keys -> AlertTopic.entries.filter { it.key in keys }.toSet() } ?: AlertTopic.entries.filter { it.byDefault }.toSet())
    val topics: StateFlow<Set<AlertTopic>> = _topics.asStateFlow()

    private val _planned = MutableStateFlow<List<PlannedAlert>>(emptyList())
    val planned: StateFlow<List<PlannedAlert>> = _planned.asStateFlow()

    val delivers: Boolean get() = scheduler.delivers

    init {
        if (_on.value) scheduler.start()
    }

    fun turn(on: Boolean) {
        if (on) store.putString(KEY, "1") else store.remove(KEY)
        _on.value = on
        if (on) {
            scheduler.start()
        } else {
            scheduler.stop()
            handOver(emptyList())
        }
    }

    fun choose(topic: AlertTopic, wanted: Boolean) {
        val now = if (wanted) _topics.value + topic else _topics.value - topic
        store.putString(TOPICS, now.joinToString(",") { it.key })
        _topics.value = now
        if (!wanted) handOver(_planned.value.filter { it.topic != topic })
    }

    /** So that the user can see and hear one at once. */
    suspend fun tryOut() = scheduler.show(NewsAlert(getString(Res.string.web_alert_try_title), getString(Res.string.web_alert_try_text), "${DeepLinks.SCHEME}://home"))

    /** Reads what the chosen topics need and hands the coming days to the phone. Called when the app is opened and in the background. */
    suspend fun replan() {
        val topics = _topics.value
        if (!_on.value) return
        val plan = AlertPlan(content, clock.now()).of(topics)
        // The user may have changed their mind while the pages were read.
        if (_on.value && _topics.value == topics) handOver(plan)
    }

    private fun handOver(plan: List<PlannedAlert>) {
        _planned.value = plan
        scheduler.plan(plan)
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
        if (!_on.value || AlertTopic.NEWS !in _topics.value || KestelTime.local(clock.now()).hour !in HOURS) return emptyList()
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
        private const val TOPICS = "web.alerts.topics"
        private const val PAGE = "${DeepLinks.SCHEME}://page/"
        private const val MAX_LINES = 4
        private val HOURS = 8..20

        /** The entry itself, or its list when the address has a form that links do not accept. */
        fun linkTo(entry: Entry): String =
            (PAGE + entry.url.removePrefix(WebParsers.BASE + "/")).takeIf { DeepLinks.fromUri(it) != null } ?: (PAGE + if (entry.isNews) "haberler" else "duyurular")
    }
}
