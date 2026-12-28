package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.web.request.Report
import app.kestelim.web.request.ReportStanding
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer

/** One message to the municipality as it is remembered here (K-256): without the writer's name and number, without the photos. */
@Serializable
data class SentReport(
    val id: Int,
    val topic: String,
    val neighbourhood: String,
    val where: String,
    val spot: String,
    val text: String,
    /** The day it was handed to the mail app or WhatsApp. */
    val day: LocalDate,
    val done: Boolean = false,
    /** Sent straight to the municipality's panel (K-279): its number there, the key that opens its standing, and what was last heard. */
    val trackingNo: String = "",
    val key: String = "",
    val status: String = "",
    val answers: List<String> = emptyList(),
) {
    /** Where it stands is read from the municipality, not marked by the user. */
    val direct: Boolean get() = key.isNotEmpty()

    fun daysWaiting(today: LocalDate): Int = day.daysUntil(today).coerceAtLeast(0)

    val subject: String get() = "Başvurumun sonucu: $topic – $neighbourhood"

    /** Asks what became of it; in Turkish whatever the phone's language: the municipality reads it. */
    fun reminder(dayText: String): String = buildString {
        appendLine("Kestel Belediyesi’ne,")
        appendLine()
        appendLine("$dayText tarihinde aşağıdaki başvuruyu göndermiştim. Sonucu hakkında bilgi verilmesini rica ederim.")
        appendLine()
        appendLine("Konu: $topic")
        appendLine("Mahalle: $neighbourhood")
        if (where.isNotEmpty()) appendLine("Yer tarifi: $where")
        if (spot.isNotEmpty()) appendLine("Haritadaki yeri: ${Report.mapAddress(spot)}")
        appendLine()
        appendLine(text)
    }.trimEnd()
}

/** A message begun and left (K-269): like [SentReport] without the writer's name, number and photos. */
@Serializable
data class ReportDraft(val topic: String = "", val neighbourhood: String = "", val where: String = "", val text: String = "", val spot: String = "") {
    /** A subject alone, or the user's own neighbourhood, is chosen again in a moment. */
    val worthKeeping: Boolean get() = where.isNotBlank() || text.isNotBlank()
}

/** "Başvurularım" (K-256): what the user wrote to the municipality, newest first, on this phone only. */
class SentReports(private val cache: JsonCache) {
    private val serializer = ListSerializer(SentReport.serializer())
    private val _items = MutableStateFlow(cache.read(KEY, serializer)?.value.orEmpty())
    val items: StateFlow<List<SentReport>> = _items.asStateFlow()

    val draft: ReportDraft? get() = cache.read(DRAFT, ReportDraft.serializer())?.value

    fun keepDraft(draft: ReportDraft) {
        val handedOver = _items.value.any { !it.done && it.topic == draft.topic && it.neighbourhood == draft.neighbourhood.trim() && it.text == draft.text.trim() }
        if (draft.worthKeeping && !handedOver) cache.write(DRAFT, ReportDraft.serializer(), draft) else cache.remove(DRAFT)
    }

    /** The same message handed over again (first by mail, then on WhatsApp) stays one entry. */
    fun add(report: Report, today: LocalDate, key: String = "", standing: ReportStanding? = null) {
        cache.remove(DRAFT)
        val now = _items.value
        val new = SentReport(
            (now.maxOfOrNull { it.id } ?: 0) + 1, report.topic, report.neighbourhood.trim(), report.where.trim(), report.spot, report.text.trim(), today,
        ).let { if (standing == null) it else it.heard(standing).copy(key = key) }
        if (now.any { it.copy(id = new.id) == new }) return
        set((listOf(new) + now).take(MAX))
    }

    /** What the municipality's panel says now. */
    fun hear(id: Int, standing: ReportStanding) = set(_items.value.map { if (it.id == id) it.heard(standing) else it })

    private fun SentReport.heard(s: ReportStanding) = copy(trackingNo = s.trackingNo, status = s.status, answers = s.answers, done = s.status in FINISHED)

    fun setDone(id: Int, done: Boolean) = set(_items.value.map { if (it.id == id) it.copy(done = done) else it })

    fun remove(id: Int) = set(_items.value.filter { it.id != id })

    internal fun clear() {
        cache.remove(DRAFT)
        set(emptyList())
    }

    private fun set(items: List<SentReport>) {
        _items.value = items
        if (items.isEmpty()) cache.remove(KEY) else cache.write(KEY, serializer, items)
    }

    companion object {
        private const val KEY = "web.reports"
        private const val DRAFT = "web.reports.draft"
        private const val MAX = 100
        private val FINISHED = setOf("RESOLVED", "CLOSED", "REJECTED")

        /** Law no. 3071, article 7: a petition is answered within thirty days at the latest. */
        const val ANSWER_DAYS = 30
    }
}
