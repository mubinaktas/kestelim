package app.kestelim.web.source

import kotlinx.serialization.Serializable

/**
 * Records read from kestel.bel.tr (K-184). Every record carries the page it came from and when it was read, so a
 * screen can always show "Kaynak: kestel.bel.tr" with the original link. Text is exactly what the site publishes;
 * nothing is invented or normalised beyond whitespace.
 */
@Serializable
data class NewsItem(
    val title: String,
    val summary: String,
    val url: String,
    val imageUrl: String?,
    /** As published, e.g. "20 Aralık 2026". */
    val dateText: String,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

/** Announcement, tender category or zoning-plan entry: a titled link, optionally dated. */
@Serializable
data class LinkItem(
    val title: String,
    val url: String,
    val dateText: String?,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

@Serializable
data class MukhtarItem(
    val name: String,
    val neighborhood: String,
    /** As published on the site (e.g. "02240000000"). */
    val phone: String?,
    val photoUrl: String?,
    val url: String,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

@Serializable
data class PhoneEntry(
    val name: String,
    val phones: List<String>,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

@Serializable
data class FaqItem(
    val question: String,
    val answer: String,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

/** A table exactly as published (AFAD assembly areas); values are not reinterpreted. */
@Serializable
data class TableContent(
    val headers: List<String>,
    val rows: List<List<String>>,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

/** One paragraph of a page; [heading] when the whole paragraph is bold on the site. */
@Serializable
data class TextBlock(val text: String, val heading: Boolean = false)

/** A link card of a page: another page of the site or a document. [note] is the line under it (tender status). */
@Serializable
data class PageLink(val title: String, val url: String, val note: String? = null) {
    val isDocument: Boolean get() = DOCUMENT.containsMatchIn(url)

    /** The title to show: where the site only has a file's name, that name as words (K-202). */
    val label: String get() {
        val name = title.trim()
        if (!isDocument || ' ' in name || !FILE_NAME.containsMatchIn(name)) return name
        // "i" and a separate dot, as some file names spell the Turkish i. A dash between years stays.
        return name.replace("i\u0307", "i").replace(FILE_NAME, "").replace(FILE_DASH, " ").trim().replaceFirstChar { if (it == 'i') "İ" else it.uppercase() }
    }
}

private val FILE_NAME = Regex("\\.(pdf|docx?|xlsx?|zip|rar)$", RegexOption.IGNORE_CASE)
private val FILE_DASH = Regex("_+|-{2,}|(?<!\\d)-|-(?!\\d)")

private val DOCUMENT = Regex("\\.(pdf|docx?|xlsx?|zip|rar)(\\?|$)", RegexOption.IGNORE_CASE)

/** A person card: council member, vice mayor, former mayor, director. */
@Serializable
data class PagePerson(val name: String, val detail: String?, val photoUrl: String?)

/** A photo card leading to its own page: places to see, photo albums. */
@Serializable
data class PagePlace(val title: String, val imageUrl: String?, val url: String)

/** A table as published. [headers] is empty when the page does not make clear what the columns are. */
@Serializable
data class PageTable(val headers: List<String>, val rows: List<List<String>>)

/** One entry that opens and closes on the site: a council meeting with its decisions. */
@Serializable
data class PageFold(val title: String, val blocks: List<TextBlock>, val tables: List<PageTable>)

/** One result of the site's own search (K-193): its full title, the section the site names under it, and its page. */
data class SearchHit(val title: String, val section: String, val url: String, val imageUrl: String?)

/** Any content page of the site, split into the few building blocks its pages are made of (K-190, K-192). */
@Serializable
data class SitePage(
    val title: String,
    val images: List<String>,
    val blocks: List<TextBlock>,
    val people: List<PagePerson>,
    val places: List<PagePlace>,
    val links: List<PageLink>,
    val tables: List<PageTable>,
    val folds: List<PageFold>,
    /** The following page of a list the site splits into numbered pages. */
    val nextUrl: String?,
    val sourceUrl: String,
    val fetchedAtMs: Long,
) {
    /** The site has the page, but nothing on it. */
    val isEmpty: Boolean get() = images.isEmpty() && blocks.isEmpty() && people.isEmpty() && places.isEmpty() && links.isEmpty() && tables.isEmpty() && folds.isEmpty()
}
