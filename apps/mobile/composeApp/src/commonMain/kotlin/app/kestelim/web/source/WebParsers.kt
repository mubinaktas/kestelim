package app.kestelim.web.source

/**
 * One parser per page type of kestel.bel.tr (docs/KESTEL-WEB-ANALIZ.md §2). A parser never guesses: a field that
 * is not on the page is null/omitted, and an entry without its essential fields (title, link) is dropped.
 * Parsers return an empty list when the page layout is not recognised; [KestelWebContent] treats that as
 * "the site changed" and keeps the last good copy.
 */
internal object WebParsers {
    const val BASE = "https://www.kestel.bel.tr"

    fun news(html: String, sourceUrl: String, fetchedAtMs: Long): List<NewsItem> =
        HtmlScan.elements(html, "div", "haberkategori").mapNotNull { card ->
            val img = HtmlScan.first(card.inner, "img")
            val link = HtmlScan.first(card.inner, "a")?.attr("href")?.let(::absolute) ?: return@mapNotNull null
            // The card's own heading is shortened with "..."; the image alt holds the full title.
            val title = (img?.attr("alt")?.takeIf { it.isNotBlank() }
                ?: HtmlScan.first(card.inner, "h3")?.text)?.let { HtmlScan.line(it) }
                ?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            NewsItem(
                title = title,
                summary = HtmlScan.first(card.inner, "p", "post-inner-content")?.text.orEmpty(),
                url = link,
                imageUrl = img?.attr("data-src")?.takeIf { it.isNotBlank() }?.let(::absolute),
                dateText = HtmlScan.first(card.inner, "div", "post-date")?.text.orEmpty(),
                sourceUrl = sourceUrl,
                fetchedAtMs = fetchedAtMs,
            )
        }

    /** Announcements and zoning plans: cards with a link, a title and (for announcements) a date. */
    fun titledCards(html: String, sourceUrl: String, fetchedAtMs: Long): List<LinkItem> =
        HtmlScan.elements(html, "div", "duyurugrid").mapNotNull { card ->
            val url = HtmlScan.first(card.inner, "a")?.attr("href")?.let(::absolute) ?: return@mapNotNull null
            val title = HtmlScan.first(card.inner, "div", "duyurubaslik")?.text?.let { HtmlScan.line(it) }
                ?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            val date = HtmlScan.elements(card.inner, "span").lastOrNull()?.text?.takeIf { it.isNotBlank() }
            LinkItem(title, url, date, sourceUrl, fetchedAtMs)
        }

    /** Directorates and tender categories: full-width arrow links. */
    fun linkList(html: String, sourceUrl: String, fetchedAtMs: Long): List<LinkItem> =
        HtmlScan.elements(html, "a", "mlink").mapNotNull { a ->
            val url = a.attr("href")?.let(::absolute) ?: return@mapNotNull null
            val title = HtmlScan.line(a.inner).takeIf { it.isNotBlank() } ?: return@mapNotNull null
            LinkItem(title, url, null, sourceUrl, fetchedAtMs)
        }

    fun mukhtars(html: String, sourceUrl: String, fetchedAtMs: Long): List<MukhtarItem> =
        HtmlScan.elements(html, "div", "muhtarlik-buyuk-kutu").mapNotNull { box ->
            val url = HtmlScan.first(box.inner, "a")?.attr("href")?.let(::absolute) ?: return@mapNotNull null
            val paragraphs = HtmlScan.elements(box.inner, "p").map { HtmlScan.line(it.inner) }
            val name = paragraphs.firstOrNull { it.isNotBlank() && !it.startsWith("Mahalle:") && !it.startsWith("Telefon:") }
                ?: return@mapNotNull null
            val hood = paragraphs.firstOrNull { it.startsWith("Mahalle:") }?.removePrefix("Mahalle:")?.trim()
                ?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            MukhtarItem(
                name = name,
                neighborhood = hood,
                phone = paragraphs.firstOrNull { it.startsWith("Telefon:") }?.removePrefix("Telefon:")?.trim()
                    ?.takeIf { it.isNotBlank() },
                photoUrl = HtmlScan.first(box.inner, "img")?.attr("data-src")?.takeIf { it.isNotBlank() }?.let(::absolute),
                url = url,
                sourceUrl = sourceUrl,
                fetchedAtMs = fetchedAtMs,
            )
        }

    fun phoneDirectory(html: String, sourceUrl: String, fetchedAtMs: Long): List<PhoneEntry> {
        val table = HtmlScan.first(html, "table") ?: return emptyList()
        return HtmlScan.elements(table.inner, "tr").mapNotNull { row ->
            val cells = cells(row.inner)
            if (cells.size != 2) return@mapNotNull null
            val name = HtmlScan.line(cells[0]).takeIf { it.isNotBlank() } ?: return@mapNotNull null
            if (name == "Kurum Adı") return@mapNotNull null
            val phones = HtmlScan.text(cells[1]).lines().map { it.trim() }.filter { it.any(Char::isDigit) }
            if (phones.isEmpty()) return@mapNotNull null
            PhoneEntry(name, phones, sourceUrl, fetchedAtMs)
        }
    }

    fun faq(html: String, sourceUrl: String, fetchedAtMs: Long): List<FaqItem> =
        HtmlScan.elements(html, "div", "accordion-item").mapNotNull { item ->
            val q = HtmlScan.first(item.inner, "button")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() }
                ?: return@mapNotNull null
            val a = HtmlScan.first(item.inner, "div", "accordion-body")?.text?.takeIf { it.isNotBlank() }
                ?: return@mapNotNull null
            FaqItem(q, a, sourceUrl, fetchedAtMs)
        }

    /** First table of the main content as published (AFAD assembly areas). */
    fun table(html: String, sourceUrl: String, fetchedAtMs: Long): TableContent? {
        val table = HtmlScan.first(html, "table") ?: return null
        val rows = HtmlScan.elements(table.inner, "tr").map { r -> cells(r.inner).map { HtmlScan.line(it) } }
            .filter { row -> row.any { it.isNotBlank() } }
        if (rows.size < 2) return null
        return TableContent(headers = rows.first(), rows = rows.drop(1), sourceUrl = sourceUrl, fetchedAtMs = fetchedAtMs)
    }

    fun pageText(html: String, sourceUrl: String, fetchedAtMs: Long): PageText? {
        val body = HtmlScan.first(html, "div", "entry-content")?.text?.takeIf { it.isNotBlank() } ?: return null
        val title = HtmlScan.first(html, "div", "icsayfa-ic-baslik")?.let { HtmlScan.line(it.inner) }.orEmpty()
        return PageText(title, body, sourceUrl, fetchedAtMs)
    }

    /**
     * Detail page of a news item (`div.entry-content`) or of an announcement / zoning plan (`div.post-detail`).
     * Text keeps the site's paragraphs; "other announcements", share buttons and the print frame are left out.
     * Null when neither container is there or it holds neither text, picture nor document.
     */
    fun article(html: String, sourceUrl: String, fetchedAtMs: Long): Article? {
        val page = HtmlScan.first(html, "div", "icerik-sayfa-content")?.inner ?: return null
        val body = (HtmlScan.first(page, "div", "entry-content") ?: HtmlScan.first(page, "div", "post-detail"))?.inner
            ?.let(::beforeRelated) ?: return null
        val title = HtmlScan.first(page, "div", "icsayfa-ic-baslik")?.let { HtmlScan.line(it.inner) }
            ?.takeIf { it.isNotBlank() } ?: return null
        val image = HtmlScan.elements(beforeRelated(page), "img").mapNotNull { it.attr("src") }
            .firstOrNull { "/upload/" in it }?.let(::absolute)
        val blocks = body.split(BLOCK_END).mapNotNull { chunk ->
            val text = HtmlScan.line(chunk).takeIf { it.isNotBlank() } ?: return@mapNotNull null
            val bold = (HtmlScan.elements(chunk, "strong") + HtmlScan.elements(chunk, "b")).joinToString(" ") { HtmlScan.line(it.inner) }
            ArticleBlock(text, heading = text.length <= MAX_HEADING && bold.isNotBlank() && bold == text)
        }
        val documents = HtmlScan.elements(body, "a").mapNotNull { a ->
            val url = a.attr("href")?.let(::absolute)?.takeIf { DOCUMENT.containsMatchIn(it) } ?: return@mapNotNull null
            ArticleLink(HtmlScan.line(a.inner).ifBlank { url.substringAfterLast('/').substringBefore('?') }, url)
        }.distinctBy { it.url }
        if (blocks.isEmpty() && image == null && documents.isEmpty()) return null
        return Article(title, image, blocks, documents, sourceUrl, fetchedAtMs)
    }

    /**
     * Address of the municipality's online payment page, as linked from the home page. Read when needed instead of
     * being written into the app: the link carries an identifier that the municipality may change.
     */
    fun paymentUrl(html: String): String? = HtmlScan.elements(html, "a").firstNotNullOfOrNull { a ->
        a.attr("href")?.takeIf { it.startsWith("https://canli.belediye.gov.tr/") }
    }

    private fun beforeRelated(fragment: String): String =
        RELATED.find(fragment)?.let { fragment.substring(0, it.range.first) } ?: fragment

    private const val MAX_HEADING = 160
    private val RELATED = Regex("<iframe|<div[^>]*class=\"[^\"]*share|DİĞER (HABER|DUYURU|İMAR)", RegexOption.IGNORE_CASE)
    private val BLOCK_END = Regex("</(p|div|li|tr|h[1-6])>|(<br\\s*/?>\\s*){2,}", RegexOption.IGNORE_CASE)
    private val DOCUMENT = Regex("\\.(pdf|docx?|xlsx?|zip|rar)(\\?|$)", RegexOption.IGNORE_CASE)

    // The site mixes <td> and <th> for data cells; treat both as cells.
    private fun cells(rowHtml: String): List<String> {
        val unified = rowHtml.replace(Regex("<th(\\s|>)", RegexOption.IGNORE_CASE), "<td$1")
            .replace(Regex("</th>", RegexOption.IGNORE_CASE), "</td>")
        return HtmlScan.elements(unified, "td").map { it.inner }
    }

    internal fun absolute(href: String): String = when {
        href.startsWith("http://") || href.startsWith("https://") -> href
        href.startsWith("//") -> "https:$href"
        href.startsWith("/") -> BASE + href
        else -> "$BASE/$href"
    }
}
