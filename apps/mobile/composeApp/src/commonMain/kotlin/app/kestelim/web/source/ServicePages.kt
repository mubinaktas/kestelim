package app.kestelim.web.source

import kotlin.math.roundToInt
import kotlinx.serialization.Serializable

/** A municipal event. The list gives the day and the month's short name, but no year. */
@Serializable
data class EventItem(val title: String, val day: String, val month: String, val summary: String, val url: String, val imageUrl: String?)

/** A municipal project: the list has only its name and picture. */
@Serializable
data class ProjectItem(val title: String, val url: String, val imageUrl: String?)

/** An animal waiting for a home. */
@Serializable
data class AnimalItem(val name: String, val url: String, val imageUrl: String?)

/** An article on looking after an animal. The site's list cuts long titles short; the article's own page has the whole. */
@Serializable
data class CareItem(val title: String, val summary: String, val url: String, val imageUrl: String?)

/** A book in the municipal library's catalogue. */
data class BookItem(val title: String, val author: String?, val publisher: String?, val url: String)

/** One copy of a book: where it stands, and whether it can be borrowed now, in the library's own words. */
data class BookCopy(val shelf: String?, val callNumber: String?, val status: String, val available: Boolean)

/** Readers for the municipality's other sites: library, events, animals for adoption (K-207). */
internal object ServicePages {
    const val EVENTS = "https://kesteledeger.com"
    const val ANIMALS = "https://sahiplen.kestel.bel.tr"
    const val LIBRARY = "https://kutuphane.kestel.bel.tr"
    const val LIBRARY_DESKS = "$LIBRARY/rezervasyon/"
    const val LIBRARY_RULES = "$LIBRARY/cgi-bin/koha/opac-page.pl?page_id=23"

    /** Most books one search brings; more stand in the catalogue itself. */
    const val MAX_BOOKS = 20

    fun events(html: String): List<EventItem> = HtmlScan.elements(html, "a", "event-list-item").mapNotNull { a ->
        fun part(tag: String, cls: String) = HtmlScan.first(a.inner, tag, cls)?.let { HtmlScan.line(it.inner) }.orEmpty()
        val url = a.attr("href")?.let { on(EVENTS, it) }?.takeIf { it.startsWith("$EVENTS/") } ?: return@mapNotNull null
        val title = part("h3", "event-list-title").ifBlank { return@mapNotNull null }
        EventItem(title, part("span", "event-list-date-day"), part("span", "event-list-date-month"), withoutTitle(part("p", "event-list-desc"), title), url, HtmlScan.first(a.inner, "img")?.attr("src")?.let { on(EVENTS, it) })
    }.distinctBy { it.url }

    /** Many summaries on the site begin with the title once more, run into the next word. */
    private fun withoutTitle(summary: String, title: String) = summary.removePrefix(title).trimStart(' ', '.', ':', '-', '–').ifBlank { summary }

    fun projects(html: String): List<ProjectItem> = HtmlScan.elements(html, "a", "proje-karti").mapNotNull { a ->
        val url = a.attr("href")?.let { on(EVENTS, it) }?.takeIf(::isProject) ?: return@mapNotNull null
        val title = HtmlScan.first(a.inner, "h3", "proje-baslik")?.let { HtmlScan.line(it.inner) }?.ifBlank { null } ?: return@mapNotNull null
        ProjectItem(title, url, HtmlScan.first(a.inner, "img")?.attr("src")?.let { on(EVENTS, it) })
    }.distinctBy { it.url }

    /** The category pages list only animals without a home; the adopted ones have a page of their own. */
    fun animals(html: String): List<AnimalItem> = HtmlScan.elements(html, "div", "single-products-box").mapNotNull { box ->
        val url = HtmlScan.first(box.inner, "a")?.attr("href")?.takeIf { it.startsWith("$ANIMALS/") } ?: return@mapNotNull null
        val name = HtmlScan.first(box.inner, "h3")?.let { HtmlScan.line(it.inner) }?.ifBlank { null } ?: return@mapNotNull null
        AnimalItem(name, url, HtmlScan.first(box.inner, "img")?.attr("src")?.let { on(ANIMALS, it) })
    }.distinctBy { it.url }

    fun care(html: String): List<CareItem> = HtmlScan.elements(html, "div", "single-blog-post").mapNotNull { box ->
        val link = HtmlScan.first(box.inner, "a", "category") ?: return@mapNotNull null
        val url = link.attr("href")?.let { on(ANIMALS, it) }?.takeIf(::isCare) ?: return@mapNotNull null
        val title = HtmlScan.line(link.inner).ifBlank { return@mapNotNull null }
        // The summary's paragraph is opened twice, so it is read from what follows the title.
        val summary = HtmlScan.line(box.inner.substringAfter("class=\"category\"", "").substringAfter("</a>", ""))
        CareItem(title, summary, url, HtmlScan.first(box.inner, "img")?.attr("src")?.let { on(ANIMALS, it) })
    }.distinctBy { it.url }

    /** How full the library is now, in per cent, as its booking page says. */
    fun libraryUse(html: String): Int? =
        Regex("""class="barrate"\s+style="width:\s*(\d+(?:\.\d+)?)%""").find(html)?.groupValues?.get(1)?.toDoubleOrNull()?.takeIf { it in 0.0..100.0 }?.roundToInt()

    /** The catalogue's search answer (RSS). No books is a valid answer; anything but a channel is not. */
    fun books(xml: String): List<BookItem>? {
        if ("<channel>" !in xml) return null
        return HtmlScan.elements(xml, "item").mapNotNull { item ->
            val url = HtmlScan.first(item.inner, "guid")?.let { HtmlScan.decode(it.inner).trim() }?.takeIf { it.startsWith("$LIBRARY/") } ?: return@mapNotNull null
            val title = HtmlScan.first(item.inner, "title")?.let { HtmlScan.line(it.inner) }?.ifBlank { null } ?: return@mapNotNull null
            val lines = HtmlScan.first(item.inner, "p")?.inner.orEmpty().lines().map(HtmlScan::line).filter { it.isNotBlank() }
            val author = lines.firstOrNull()?.takeIf { it.startsWith("By ") }?.removePrefix("By ")?.trim()?.removeSuffix(".")
            // "Place Publisher Year"; the lines after it (pages, size, ISBN) start with a mark or a digit.
            val publisher = lines.drop(if (author == null) 0 else 1).firstOrNull()?.takeIf { it.first().isLetter() }
            BookItem(title, author?.ifBlank { null }, publisher, url)
        }.distinctBy { it.url }
    }

    /** The copies on a book's page; null when the page is not a book's. */
    fun copies(html: String): List<BookCopy>? {
        val record = HtmlScan.first(html, "h1", "title") ?: return null
        if (record.inner.isBlank()) return null
        return HtmlScan.elements(HtmlScan.first(html, "table", "table-striped")?.inner.orEmpty(), "tr").mapNotNull { row ->
            fun cell(cls: String) = HtmlScan.first(row.inner, "td", cls)?.inner
            val status = cell("status")?.let(HtmlScan::line)?.removePrefix("•")?.trim()?.ifBlank { null } ?: return@mapNotNull null
            BookCopy(
                HtmlScan.first(row.inner, "span", "shelvingloc")?.let { HtmlScan.line(it.inner) }?.ifBlank { null },
                cell("call_no")?.substringBefore('(')?.let(HtmlScan::line)?.ifBlank { null },
                status, available = HtmlScan.first(cell("status").orEmpty(), "span", "available") != null,
            )
        }
    }

    /** An event, a project, an animal, a care article or the library's rules as a page like those of the main site; null for any other address. */
    fun page(html: String, url: String, at: Long): SitePage? {
        fun page(title: String?, images: List<String>, text: String?): SitePage? {
            val blocks = SitePageParser.blocks(text.orEmpty())
            if (title.isNullOrBlank() || (blocks.isEmpty() && images.isEmpty())) return null
            return SitePage(title, images, blocks, emptyList(), emptyList(), emptyList(), emptyList(), emptyList(), null, url, at)
        }
        return when {
            isEvent(url) || isProject(url) -> {
                val image = HtmlScan.first(html, "figure", "mb-6")?.let { HtmlScan.first(it.inner, "img") }?.attr("src")?.let { on(EVENTS, it) }
                page(HtmlScan.first(html, "h1")?.let { HtmlScan.line(it.inner) }, listOfNotNull(image), HtmlScan.first(html, "div", "post-content")?.inner)
            }
            isAnimal(url) -> {
                val box = HtmlScan.first(html, "div", "products-details-desc")?.inner ?: return null
                val name = HtmlScan.first(box, "h3")
                val images = HtmlScan.elements(html, "a", "detail-photo").mapNotNull { a -> a.attr("href")?.let { on(ANIMALS, it) } }.distinct()
                // Each line of the description is a fact of its own: age, neutered, sex.
                page(name?.let { HtmlScan.line(it.inner) }, images, box.substringAfter("</h3>").replace(BREAK, "</p>"))
            }
            isCare(url) -> {
                val image = HtmlScan.first(html, "img", "blogimagesnew")?.attr("src")?.let { on(ANIMALS, it) }
                page(HtmlScan.first(html, "h1", "blogs-title")?.let { HtmlScan.line(it.inner) }, listOfNotNull(image), HtmlScan.first(html, "div", "blogs-post-text")?.inner)
            }
            url == LIBRARY_RULES -> {
                val text = HtmlScan.first(html, "div", "page_content")?.inner?.replace(COMMENT, "")?.replace(CODE, "") ?: return null
                page(HtmlScan.elements(text, "h1").firstOrNull()?.let { HtmlScan.line(it.inner) } ?: "Kütüphane Kuralları", emptyList(), text)
            }
            else -> null
        }
    }

    fun isEvent(url: String) = url.startsWith("$EVENTS/tr/etkinlik/")
    fun isProject(url: String) = url.startsWith("$EVENTS/tr/proje/")
    fun isAnimal(url: String) = url.startsWith("$ANIMALS/tr/urun-detay/")

    fun isCare(url: String) = url.startsWith("$ANIMALS/tr/bilgilendirmeler/")

    private fun on(site: String, href: String) = when {
        href.startsWith("https://") -> href
        href.startsWith("/") && !href.startsWith("//") -> site + href
        else -> null
    }

    private val BREAK = Regex("<br\\s*/?>", RegexOption.IGNORE_CASE)
    private val COMMENT = Regex("<!--[\\s\\S]*?-->")
    private val CODE = Regex("<(style|script)[\\s\\S]*?</(style|script)>", RegexOption.IGNORE_CASE)
}
