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

    /**
     * A news or announcement page. News keep the text in `.entry-content` with the lead picture and a gallery;
     * announcements keep picture and text in `.post-detail`. Returns null when the page is not recognised.
     */
    fun article(html: String, sourceUrl: String, fetchedAtMs: Long): Article? {
        val title = HtmlScan.first(html, "div", "icsayfa-ic-baslik")?.let { HtmlScan.line(it.inner) }
            ?.takeIf { it.isNotBlank() } ?: return null
        val newsBody = HtmlScan.first(html, "div", "entry-content")
        val body: String
        val image: String?
        if (newsBody != null) {
            body = newsBody.inner
            val lead = HtmlScan.first(html, "div", "entry-image")?.inner.orEmpty()
            image = HtmlScan.first(lead, "img")?.attr("src")
        } else {
            val detail = HtmlScan.first(html, "div", "post-detail")?.inner ?: return null
            // What follows the text on announcement pages (share buttons, other announcements) is not the article.
            body = detail.substringBefore("<iframe name=\"print_frame\"").substringBefore("class=\"share-wrap")
            image = HtmlScan.first(body, "a", "fancy")?.attr("href")
        }
        val documents = HtmlScan.elements(body, "a").mapNotNull { a ->
            val url = a.attr("href")?.let(::absolute)?.takeIf { isSiteFile(it) && DOCUMENT.containsMatchIn(it) }
                ?: return@mapNotNull null
            a to Attachment(HtmlScan.line(a.inner).ifBlank { url.substringAfterLast('/') }, url)
        }
        // A document link is listed once, as an attachment, not repeated in the text.
        val prose = documents.fold(body) { text, (a, _) -> text.replace(a.openTag + a.inner + "</a>", "") }
        // Line breaks of the HTML source are not paragraph breaks.
        val paragraphs = HtmlScan.text(prose.replace(Regex("\\s*\n\\s*"), " ")).lines().filter { it.isNotBlank() }
        val imageUrl = image?.let(::absolute)?.takeIf(::isSiteFile)
        if (paragraphs.isEmpty() && imageUrl == null) return null
        return Article(
            title = title,
            paragraphs = paragraphs,
            imageUrl = imageUrl,
            gallery = HtmlScan.elements(html, "a", "galleryitem").mapNotNull { it.attr("href")?.let(::absolute) }
                .filter(::isSiteFile).distinct(),
            attachments = documents.map { it.second },
            sourceUrl = sourceUrl,
            fetchedAtMs = fetchedAtMs,
        )
    }

    private val DOCUMENT = Regex("\\.(pdf|docx?|xlsx?)$", RegexOption.IGNORE_CASE)

    private fun isSiteFile(url: String): Boolean =
        url.startsWith("$BASE/") || url.startsWith("https://kestel.bel.tr/")

    /** The site's search answer: a list of `<li>` rows. An empty list is a valid answer ("nothing found"). */
    fun searchHits(html: String, sourceUrl: String, fetchedAtMs: Long): List<SearchHit> =
        HtmlScan.elements(html, "li").mapNotNull { li ->
            val url = HtmlScan.first(li.inner, "a")?.attr("href")?.let(::absolute) ?: return@mapNotNull null
            val img = HtmlScan.first(li.inner, "img")
            val title = (img?.attr("alt")?.takeIf { it.isNotBlank() } ?: HtmlScan.first(li.inner, "h3")?.text)
                ?.let { HtmlScan.line(it) }?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            SearchHit(
                title = title,
                category = HtmlScan.first(li.inner, "div", "text")?.let { HtmlScan.line(it.inner) }.orEmpty(),
                url = url,
                imageUrl = img?.attr("src")?.takeIf { it.isNotBlank() }?.let(::absolute),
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
