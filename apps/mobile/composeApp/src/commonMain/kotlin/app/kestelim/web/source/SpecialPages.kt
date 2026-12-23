package app.kestelim.web.source

import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

/*
 * Pages of the site that a script draws in the browser (K-198): the data stands in the page's own source, so the
 * app reads it from there. As in WebParsers, nothing is guessed: what cannot be read is left out.
 */

/** A photo with the small version the site shows in its grid. */
@Serializable
data class Photo(val thumbUrl: String, val fullUrl: String)

@Serializable
data class VideoItem(val title: String, val videoId: String, val length: String? = null) {
    /** Its still picture, best first. */
    val pictures: List<String> get() = listOf("maxresdefault", "hqdefault").map { "https://i.ytimg.com/vi/$videoId/$it.jpg" }

    val watchUrl: String get() = "https://www.youtube.com/watch?v=$videoId"
}

/** The "Başkan" panel that opens from the site's main menu. */
@Serializable
data class MayorProfile(
    val name: String,
    val role: String,
    val photoUrl: String?,
    val paragraphs: List<String>,
    val photos: List<Photo>,
    val videos: List<VideoItem>,
)

/** One box of the organisation chart: [name] in its head, [title] under it, as published. */
@Serializable
data class OrgUnit(val name: String, val title: String = "", val children: List<OrgUnit> = emptyList())

/** One entry of a hall's calendar. [kind] is the site's word ("Düğün"); times are "19:00". */
@Serializable
data class HallBooking(val date: LocalDate, val from: String, val to: String, val kind: String)

@Serializable
data class Hall(val name: String, val bookings: List<HallBooking>)

@Serializable
data class HallContact(val title: String, val name: String?, val phone: String?)

@Serializable
data class HallCalendars(val halls: List<Hall>, val contacts: List<HallContact>)

internal object SpecialPages {
    /** The big pictures at the top of the home page. */
    fun slides(html: String): List<String> = SLIDE.findAll(html).map { it.value }.distinct().toList()
    private val SLIDE = Regex("https://www\\.kestel\\.bel\\.tr/upload/slaytlar/[A-Za-z0-9_-]+\\.(webp|jpe?g|png)")

    private val json = Json { ignoreUnknownKeys = true }

    /** The panel is part of every page of the site. */
    fun mayor(html: String): MayorProfile? {
        val panel = HtmlScan.first(html, "div", "tab-mayor")?.inner ?: return null
        val name = HtmlScan.first(panel, "h5", "title")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return null
        val text = HtmlScan.first(panel, "div", "text")?.text.orEmpty().lines().filter { it.isNotBlank() }
        if (text.isEmpty()) return null
        return MayorProfile(
            name = name,
            role = HtmlScan.first(panel, "h4", "rank")?.let { HtmlScan.line(it.inner) }.orEmpty(),
            photoUrl = HtmlScan.first(panel, "div", "modal-mayor__photo")?.let { HtmlScan.first(it.inner, "img") }?.attr("src")?.trim()
                ?.takeIf { it.isNotBlank() }?.let(WebParsers::absolute),
            paragraphs = text,
            photos = HtmlScan.elements(panel, "div", "baskanfotomodal").mapNotNull { box ->
                val full = HtmlScan.first(box.inner, "a")?.attr("href")?.let(WebParsers::absolute) ?: return@mapNotNull null
                val thumb = HtmlScan.first(box.inner, "img")?.attr("data-src")?.takeIf { it.isNotBlank() }?.let(WebParsers::absolute)
                Photo(thumb ?: full, full)
            }.distinctBy { it.fullUrl },
            videos = videos(panel),
        )
    }

    private val embed = Regex("youtube\\.com/embed/([A-Za-z0-9_-]{11})")

    fun videos(html: String): List<VideoItem> = HtmlScan.elements(html, "div", "kutuvideo").mapNotNull { box ->
        val id = HtmlScan.first(box.inner, "iframe")?.attr("src")?.let { embed.find(it) }?.groupValues?.get(1) ?: return@mapNotNull null
        val title = HtmlScan.first(box.inner, "h5")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
        VideoItem(title, id)
    }

    /** `var parentData = {'name': …, 'title': …, 'children': [JSON]};` */
    fun orgChart(html: String): OrgUnit? {
        val data = html.substringAfter("var parentData", "").ifEmpty { return null }
        val head = data.substringBefore("'children'")
        fun field(name: String) = Regex("'$name'\\s*:\\s*'([^']*)'").find(head)?.groupValues?.get(1)?.let(HtmlScan::line)
        val start = data.indexOf('[', startIndex = head.length)
        val end = if (start < 0) -1 else closingBracket(data, start)
        if (end < 0) return null
        val children = try {
            json.decodeFromString<List<OrgUnit>>(data.substring(start, end + 1))
        } catch (e: SerializationException) {
            return null
        }
        return OrgUnit(field("name") ?: return null, field("title").orEmpty(), children).takeIf { children.isNotEmpty() }
    }

    /** Index of the `]` that closes the `[` at [start]; brackets inside texts do not count. */
    private fun closingBracket(s: String, start: Int): Int {
        var depth = 0
        var inText = false
        var i = start
        while (i < s.length) {
            when (val c = s[i]) {
                '\\' -> if (inText) i++
                '"' -> inText = !inText
                '[', ']' -> if (!inText) {
                    depth += if (c == '[') 1 else -1
                    if (depth == 0) return i
                }
            }
            i++
        }
        return -1
    }

    private val event = Regex("title:\\s*'([^']*)'\\s*,\\s*start:\\s*'(\\d{4}-\\d{2}-\\d{2})T(\\d{2}:\\d{2})[^']*'\\s*,\\s*end:\\s*'[^'T]*T(\\d{2}:\\d{2})[^']*'")

    /**
     * Hall calendars, from the first day of [today]'s month on (the page goes back to 2018). The page still carries
     * the calendars of closed halls as comments; those are not read.
     */
    fun halls(html: String, today: LocalDate): HallCalendars? {
        val from = LocalDate(today.year, today.month, 1)
        val live = html.lineSequence().filterNot { it.trimStart().startsWith("//") }.joinToString("\n")
        val scripts = live.split("getElementById('").drop(1).associate { it.substringBefore("'") to it }
        val halls = HtmlScan.elements(live, "div", "accordion-item").mapNotNull { item ->
            val id = Regex("id=\"(\\w+Calendar)\"").find(item.inner)?.groupValues?.get(1) ?: return@mapNotNull null
            val name = HtmlScan.first(item.inner, "button")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            // Without its script a hall would look free on every day.
            val script = scripts[id]?.takeIf { "events:" in it } ?: return@mapNotNull null
            val bookings = event.findAll(script).mapNotNull { m ->
                val (title, date, start, end) = m.destructured
                val day = runCatching { LocalDate.parse(date) }.getOrNull()?.takeIf { it >= from } ?: return@mapNotNull null
                HallBooking(day, start, end, HtmlScan.line(title).substringBefore(" ("))
            }.distinct().sortedWith(compareBy({ it.date }, { it.from })).toList()
            Hall(name, bookings)
        }
        if (halls.isEmpty()) return null
        val contacts = HtmlScan.elements(live, "li", "bilgicubugu").mapNotNull { li ->
            val title = HtmlScan.first(li.inner, "span", "title")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            val links = HtmlScan.elements(li.inner, "a", "text")
            HallContact(
                title,
                name = links.firstOrNull { it.attr("href") == "#" }?.let { HtmlScan.line(it.inner) },
                phone = links.firstOrNull { it.attr("href")?.startsWith("tel:") == true }?.let { HtmlScan.line(it.inner) },
            )
        }
        return HallCalendars(halls, contacts)
    }
}
