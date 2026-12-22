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

/** A static page: plain-text paragraphs of its main content. */
@Serializable
data class PageText(
    val title: String,
    val body: String,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)

/** One paragraph of a news item or announcement; [heading] when the whole paragraph is bold on the site. */
@Serializable
data class ArticleBlock(val text: String, val heading: Boolean = false)

/** A document (PDF, Word, Excel) linked from an announcement. */
@Serializable
data class ArticleLink(val title: String, val url: String)

/** Detail page of a news item, announcement or zoning plan, read on demand and shown inside the app (K-190). */
@Serializable
data class Article(
    val title: String,
    val imageUrl: String?,
    val blocks: List<ArticleBlock>,
    val documents: List<ArticleLink>,
    val sourceUrl: String,
    val fetchedAtMs: Long,
)
