package app.kestelim.web.source

import app.kestelim.core.time.KestelTime
import app.kestelim.data.network.ApiJson
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.serialization.Serializable

/** A pharmacy on duty. The times are null when the source does not give them exactly. */
@Serializable
data class DutyPharmacy(
    val name: String, val address: String, val phone: String?, val lat: Double?, val lng: Double?, val startMs: Long?, val endMs: Long?,
) {
    fun isOnDuty(nowMs: Long) = startMs != null && endMs != null && nowMs in startMs until endMs
    fun isOver(nowMs: Long) = endMs != null && endMs <= nowMs
}

/**
 * The list of the Chamber of Pharmacists of Bursa, which draws up the duties itself (K-291): out by the morning, with exact hours.
 * One public page for the whole province; only the entries of Kestel are read.
 */
internal object DutyChamber {
    const val URL = "https://www.beo.org.tr/nobetci-eczaneler"

    /** Kestel's number in the page's own list of towns. */
    const val KESTEL = "1285"

    private val head = Regex("""<h4[^>]*>\s*<strong>([^<]*)</strong>\s*-\s*([^<]*)</h4>""")
    private val address = Regex("""fa-home[^>]*>\s*</i>([\s\S]*?)<i[^>]*fa-phone""")
    private val phone = Regex("""href="tel:([^"]*)"""")
    private val place = Regex("""google\.com/maps\?q=(\d+\.\d+),\s*(\d+\.\d+)""")
    private val hours = Regex("""(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d)\s*/\s*(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d)""")

    /** Null when the page is not the list, or has an entry of Kestel that cannot be read: then the other source is asked. */
    fun parse(html: String, nowMs: Long): DutyList? {
        val blocks = html.split("col-md-12 nobetci\"").drop(1)
        if (blocks.isEmpty()) return null
        val ours = blocks.mapNotNull { b -> head.find(b)?.takeIf { it.groupValues[2].trim().startsWith("KESTEL") }?.let { it to b } }
        val read = ours.map { (h, b) -> pharmacy(h.groupValues[1], b) ?: return null }
        return DutyList(published = true, fetchedAtMs = nowMs, pharmacies = read)
    }

    /** The answer to a search by [day]: empty when that day's list is not out yet, null when the page is another one or another day's. */
    fun parseDay(html: String, day: LocalDate): List<DutyPharmacy>? =
        parse(html, 0)?.pharmacies?.takeIf { l -> l.all { KestelTime.date(Instant.fromEpochMilliseconds(it.startMs!!)) == day } }
            ?: emptyList<DutyPharmacy>().takeIf { "name=\"tarih1\"" in html && "col-md-12 nobetci\"" !in html }

    private fun pharmacy(name: String, block: String): DutyPharmacy? {
        val h = hours.find(block)?.groupValues?.drop(1)?.map { it.toInt() } ?: return null
        val start = moment(h[0], h[1], h[2], h[3], h[4]) ?: return null
        val end = moment(h[5], h[6], h[7], h[8], h[9]) ?: return null
        if (end <= start || end - start > 48 * 3_600_000L) return null
        val at = place.find(block)?.groupValues?.drop(1)?.map { it.toDouble() }?.takeIf { it[0] in 39.8..40.6 && it[1] in 28.6..30.0 }
        return DutyPharmacy(
            name = HtmlScan.text(name).trim().ifBlank { return null },
            address = address.find(block)?.groupValues?.get(1)?.let(HtmlScan::text)?.replace(Regex("\\s+"), " ")?.trim().orEmpty(),
            phone = phone.find(block)?.groupValues?.get(1)?.filter(Char::isDigit)?.takeLast(10)?.takeIf { it.length == 10 }?.let { "+90$it" },
            lat = at?.get(0), lng = at?.get(1), startMs = start, endMs = end,
        )
    }

    private fun moment(day: Int, month: Int, year: Int, hour: Int, minute: Int): Long? =
        runCatching { LocalDateTime(year, month, day, hour, minute).toInstant(KestelTime.zone).toEpochMilliseconds() }.getOrNull()
}

/**
 * The Chamber's list on the official tourism site of Bursa (K-304), renewed through the day. It tells weekdays, not dates; they are
 * counted from the day the page says it was renewed, so an old copy is never taken for today's.
 */
internal object DutyVisitBursa {
    const val URL = "https://visitbursa.org.tr/tr/nobetci-eczaneler"
    private val DAYS = listOf("Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar")

    private val renewed = Regex("""Son güncelleme:\s*(\d\d)\.(\d\d)\.(\d{4}) \d\d:\d\d""")
    private val head = Regex("""^[^>]*data-ilce="Kestel\b[^"]*"[^>]*>""")
    private val name = Regex("""<h2[^>]*>([^<]+)</h2>""")
    private val hours = Regex("""(\p{L}+) (\d\d):(\d\d)\s*[–-]\s*(\p{L}+) (\d\d):(\d\d)""")
    private val address = Regex("""<p class="mt-2 break-words"[^>]*>([\s\S]*?)</p>""")
    private val phone = Regex("""href="tel:([^"]*)"""")
    private val place = Regex("""data-enlem="([\d.]+)" data-boylam="([\d.]+)"""")

    /** Null when the page is not the list, or has an entry of Kestel that cannot be read: then the next source is asked. */
    fun parse(html: String, nowMs: Long): DutyList? {
        val d = renewed.find(html)?.groupValues?.drop(1)?.map { it.toInt() } ?: return null
        val day = runCatching { LocalDate(d[2], d[1], d[0]) }.getOrNull() ?: return null
        val blocks = html.split("<li data-eczane").drop(1).ifEmpty { return null }
        val ours = blocks.map { it.substringBefore("</li>") }.filter { head.containsMatchIn(it) }
        return DutyList(published = true, fetchedAtMs = nowMs, pharmacies = ours.map { pharmacy(it, day) ?: return null })
    }

    private fun pharmacy(block: String, day: LocalDate): DutyPharmacy? {
        val h = hours.find(block)?.groupValues?.drop(1) ?: return null
        // A duty that is still on may have begun the day before the page was renewed.
        val first = on(h[0], day.minus(1, DateTimeUnit.DAY)) ?: return null
        val start = moment(first, h[1], h[2]) ?: return null
        val last = on(h[3], first) ?: return null
        val end = moment(last, h[4], h[5]) ?: return null
        if (end <= start || end - start > 48 * 3_600_000L) return null
        val at = place.find(block)?.groupValues?.drop(1)?.mapNotNull { it.toDoubleOrNull() }?.takeIf { it.size == 2 && it[0] in 39.8..40.6 && it[1] in 28.6..30.0 }
        return DutyPharmacy(
            name = name.find(block)?.groupValues?.get(1)?.let(HtmlScan::text)?.trim()?.ifBlank { null } ?: return null,
            address = address.find(block)?.groupValues?.get(1)?.let(HtmlScan::text)?.replace(Regex("\\s+"), " ")?.trim().orEmpty(),
            phone = phone.find(block)?.groupValues?.get(1)?.filter(Char::isDigit)?.takeLast(10)?.takeIf { it.length == 10 }?.let { "+90$it" },
            lat = at?.get(0), lng = at?.get(1), startMs = start, endMs = end,
        )
    }

    /** The first [weekday] from [from] on. */
    private fun on(weekday: String, from: LocalDate): LocalDate? =
        DAYS.indexOf(weekday).takeIf { it >= 0 }?.let { from.plus((it + 1 - from.dayOfWeek.isoDayNumber + 7) % 7, DateTimeUnit.DAY) }

    private fun moment(day: LocalDate, hour: String, minute: String): Long? =
        runCatching { LocalDateTime(day, LocalTime(hour.toInt(), minute.toInt())).toInstant(KestelTime.zone).toEpochMilliseconds() }.getOrNull()
}

/** [published] is false while the day's official list has not been read yet: then an empty list does not mean "none". */
@Serializable
data class DutyList(val published: Boolean, val fetchedAtMs: Long?, val pharmacies: List<DutyPharmacy>)

/**
 * The last source of the pharmacies on duty (K-210), for when [DutyChamber] cannot be read. This service publishes the state's own list (e-Devlet / TİTCK) for use in apps, under CC BY 4.0: its name must
 * stand on the screen. Nothing of the user's is sent, not even the location.
 */
internal object DutyPharmacies {
    const val URL = "https://eczaneadresi.com/api/public/v1/duty-pharmacies?city=bursa&district=kestel"

    fun parse(json: String): DutyList? {
        val answer = try {
            ApiJson.decodeFromString(Answer.serializer(), json)
        } catch (e: IllegalArgumentException) {
            return null
        }
        return DutyList(
            published = answer.published != false && answer.status != "pending",
            fetchedAtMs = answer.dataSource?.fetchedAt.toMs(),
            pharmacies = answer.pharmacies.filter { it.name.isNotBlank() }.map { p ->
                val exact = p.timePrecision == "exact"
                DutyPharmacy(
                    p.name.trim(), p.address.orEmpty().trim(), (p.phoneE164 ?: p.phone)?.takeIf { it.count(Char::isDigit) >= 10 },
                    p.lat?.takeIf { it in 39.8..40.6 }, p.lng?.takeIf { it in 28.6..30.0 },
                    p.dutyStart.takeIf { exact }.toMs(), p.dutyEnd.takeIf { exact }.toMs(),
                )
            },
        )
    }

    /** After midnight the source may already list the coming evening; the one still on duty is kept until its end. */
    fun merge(new: DutyList, old: DutyList?, nowMs: Long): DutyList {
        val kept = old?.pharmacies.orEmpty().filter { o -> o.isOnDuty(nowMs) && new.pharmacies.none { Pharmacies.same(it.name, o.name) && it.startMs == o.startMs } }
        return new.copy(pharmacies = kept + new.pharmacies)
    }

    /** Whether [list] says who is open now or, by day, who will be in the coming night. */
    fun answers(list: DutyList?, nowMs: Long): Boolean {
        val all = list?.pharmacies.orEmpty()
        val byDay = KestelTime.local(Instant.fromEpochMilliseconds(nowMs)).hour in 9..17
        return all.any { it.isOnDuty(nowMs) } || byDay && all.any { it.startMs != null && it.startMs > nowMs && it.startMs - nowMs < 24 * 3_600_000L }
    }

    /** What two sources say together; the same pharmacy of the same day stands once. */
    fun join(a: DutyList, b: DutyList) =
        a.copy(published = a.published || b.published, pharmacies = a.pharmacies + b.pharmacies.filter { n -> a.pharmacies.none { Pharmacies.same(it.name, n.name) && (it.startMs == n.startMs || n.startMs == null) } })

    private fun String?.toMs(): Long? = this?.let { runCatching { Instant.parse(it).toEpochMilliseconds() }.getOrNull() }

    @Serializable
    private data class Answer(val status: String? = null, val published: Boolean? = null, val dataSource: Source? = null, val pharmacies: List<Entry>)

    @Serializable
    private data class Source(val fetchedAt: String? = null)

    @Serializable
    private data class Entry(
        val name: String = "", val address: String? = null, val phone: String? = null, val phoneE164: String? = null, val lat: Double? = null, val lng: Double? = null,
        val dutyStart: String? = null, val dutyEnd: String? = null, val timePrecision: String? = null,
    )
}
