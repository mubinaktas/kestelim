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

    /** The search answer is a bare run of `<li>` rows; no rows is a valid answer ("nothing found"). */
    fun searchHits(html: String): List<SearchHit> = HtmlScan.elements(html, "li").mapNotNull { li ->
        val url = HtmlScan.first(li.inner, "a")?.attr("href")?.let(::absolute) ?: return@mapNotNull null
        val image = HtmlScan.first(li.inner, "img")
        // The heading is cut off with "..."; the picture's text has the whole title.
        val title = image?.attr("alt")?.let(HtmlScan::line)?.takeIf { it.isNotBlank() }
            ?: HtmlScan.first(li.inner, "h3")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
        SearchHit(title, HtmlScan.first(li.inner, "div", "text")?.let { HtmlScan.line(it.inner) }.orEmpty(), url, image?.attr("src")?.takeIf { it.isNotBlank() }?.let(::absolute))
    }.distinctBy { it.url }

    /**
     * Address of the municipality's online payment page, as linked from the home page. Read when needed instead of
     * being written into the app: the link carries an identifier that the municipality may change.
     */
    fun paymentUrl(html: String): String? = HtmlScan.elements(html, "a").firstNotNullOfOrNull { a ->
        a.attr("href")?.takeIf { it.startsWith("https://canli.belediye.gov.tr/") }
    }

    // The site mixes <td> and <th> for data cells; treat both as cells.
    internal fun cells(rowHtml: String): List<String> {
        val unified = rowHtml.replace(Regex("<th(\\s|>)", RegexOption.IGNORE_CASE), "<td$1")
            .replace(Regex("</th>", RegexOption.IGNORE_CASE), "</td>")
        return HtmlScan.elements(unified, "td").map { it.inner }
    }

    internal fun absolute(href: String): String = when {
        href.startsWith("http://") || href.startsWith("https://") -> href
        // mailto:, tel:, javascript: are complete as they are.
        Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:").containsMatchIn(href) -> href
        href.startsWith("//") -> "https:$href"
        href.startsWith("/") -> BASE + href
        // Some pages write "../../upload/x.jpg"; every such path starts at the site's root.
        href.startsWith("../") -> absolute("/" + href.trimStart('.', '/'))
        else -> "$BASE/$href"
    }
}

/** The site's lists carry small copies (370 x 200) of its photos; their address names the full one (K-219). */
internal object SitePhotos {
    fun original(url: String): String? {
        val path = url.substringAfter("?", "").split('&').firstOrNull { it.startsWith("p=") }?.removePrefix("p=")?.replace("%2F", "/", ignoreCase = true) ?: return null
        return if ("/storage/thumbnails/" in url && path.startsWith("/upload/") && ".." !in path) url.substringBefore("/storage/thumbnails/") + path else null
    }
}
