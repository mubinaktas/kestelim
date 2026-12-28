package app.kestelim.web.source

import app.kestelim.core.time.KestelTime
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.serialization.Serializable

/** One day: İmsak, Güneş, Öğle, İkindi, Akşam, Yatsı, as printed. */
@Serializable
data class PrayerDay(val date: LocalDate, val hijri: String, val times: List<String>) {
    /** Diyanet's own Hijri date says so; the days of Ramadan are never worked out here. */
    val fasting: Boolean get() = hijri.split(' ').getOrNull(1) == "Ramazan"
}

@Serializable
data class PrayerTimes(val days: List<PrayerDay>) {
    fun on(date: LocalDate): PrayerDay? = days.firstOrNull { it.date == date }

    /** What is left of the Ramadan that is on, or the whole of the coming one (K-258). Empty when the table does not reach it. */
    fun ramadan(today: LocalDate): List<PrayerDay> =
        days.filter { it.fasting && it.date >= today }.let { all -> all.filter { it.hijri.substringAfterLast(' ') == all.first().hijri.substringAfterLast(' ') } }

    /** Today's iftar while it is still to come on a day of Ramadan, once İmsak has passed. */
    fun iftar(nowMs: Long): Long? {
        val day = on(KestelTime.date(Instant.fromEpochMilliseconds(nowMs)))?.takeIf { it.fasting } ?: return null
        return at(day.date, day.times[SUNSET]).takeIf { it > nowMs && nowMs >= at(day.date, day.times[0]) }
    }

    /** The next time of the day and when it is; after Yatsı, tomorrow's İmsak. Null once the table has run out. */
    fun next(nowMs: Long): Pair<Int, Long>? {
        val today = KestelTime.date(Instant.fromEpochMilliseconds(nowMs))
        return listOf(today, today.plus(1, DateTimeUnit.DAY)).firstNotNullOfOrNull { d ->
            on(d)?.times?.withIndex()?.map { (i, t) -> i to at(d, t) }?.firstOrNull { it.second > nowMs }
        }
    }

    private fun at(d: LocalDate, t: String) = LocalDateTime(d, LocalTime.parse(t)).toInstant(KestelTime.zone).toEpochMilliseconds()

    companion object {
        const val SUNSET = 4
    }
}

/**
 * Prayer times for Kestel as the Presidency of Religious Affairs (Diyanet) prints them (K-217); never worked out here,
 * since a formula can be minutes off. Its page lists the coming month and the year, so one reading lasts for weeks.
 */
internal object PrayerPage {
    const val URL = "https://namazvakitleri.diyanet.gov.tr/tr-TR/17893/kestel-icin-namaz-vakti"
    private val MONTHS = listOf("Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık")
    private val TIME = Regex("[0-2][0-9]:[0-5][0-9]")

    fun parse(html: String, today: LocalDate): PrayerTimes? {
        val days = HtmlScan.elements(html, "table", "vakit-table").flatMap { HtmlScan.elements(it.inner, "tr") }.mapNotNull { row ->
            val cells = HtmlScan.elements(row.inner, "td").map { HtmlScan.line(it.inner) }
            val times = cells.drop(2)
            // Six times in rising order, or the page is not the one we know.
            if (times.size != 6 || times.any { !TIME.matches(it) } || times != times.sorted()) return@mapNotNull null
            PrayerDay(date(cells[0]) ?: return@mapNotNull null, cells[1], times)
        }
        return PrayerTimes(days.filter { it.date >= today }.distinctBy { it.date }.sortedBy { it.date }).takeIf { it.days.isNotEmpty() }
    }

    /** "23 Aralık 2026 Çarşamba" */
    private fun date(text: String): LocalDate? {
        val (d, m, y) = text.split(' ').takeIf { it.size >= 3 } ?: return null
        return runCatching { LocalDate(y.toInt(), MONTHS.indexOf(m) + 1, d.toInt()) }.getOrNull()
    }
}
