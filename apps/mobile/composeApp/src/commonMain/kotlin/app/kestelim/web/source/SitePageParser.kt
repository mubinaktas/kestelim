package app.kestelim.web.source

/**
 * Reads any content page of the site (K-190, K-192). The site builds all of them from the same few parts, so one
 * parser serves news, announcements, tenders, council pages, regulations, reports and places. Each kind of part is
 * taken out in turn; what is left is running text. Nothing is guessed: a page with none of these parts gives null,
 * and the screen then offers the municipality's own page.
 */
internal object SitePageParser {
    fun parse(html: String, sourceUrl: String, fetchedAtMs: Long): SitePage? {
        if (!sourceUrl.startsWith(WebParsers.BASE)) return ServicePages.page(html, sourceUrl, fetchedAtMs)
        val page = HtmlScan.first(html, "div", "icerik-sayfa-content")?.inner ?: return null
        val title = HtmlScan.first(page, "div", "icsayfa-ic-baslik")?.let { HtmlScan.line(it.inner) }
            ?.takeIf { it.isNotBlank() } ?: return null
        val body = (HtmlScan.first(page, "div", "sayfaicerigi") ?: HtmlScan.first(page, "div", "entry-content")
            ?: HtmlScan.first(page, "div", "post-detail"))?.inner ?: return null
        val nextUrl = nextPage(body, sourceUrl)
        val rest = Remainder(COMMENT.replace(body.substringBeforeMatch(RELATED), ""))
        listOf("script", "style", "select", "label", "iframe").forEach { rest.take(it) }
        rest.take("div", "icsayfa-ic-baslik")
        rest.take("ul", "pager")

        val folds = rest.take("div", "accordion-item").mapNotNull(::fold)
        val people = rest.take("div", "baskan-yardimcisi").mapNotNull(::person) + rest.take("div", "muduricerik").mapNotNull(::director)
        val places = rest.take("li", "gallery-card").mapNotNull(::place)
        val cards = rest.take("div", "duyurugrid").mapNotNull(::card)
        val tables = rest.take("table").mapNotNull(::table)
        // Images before links: a link around a picture is only the site's "enlarge" button.
        // A news item's own picture stands in a box before the text.
        val lead = HtmlScan.elements(page, "div", "entry-image").flatMap { HtmlScan.elements(it.inner, "img") }
        val images = (lead + HtmlScan.elements(rest.html, "img")).mapNotNull(::picture).distinct()
        val links = rest.links()
        // A paragraph that is nothing but a link is already in the list of links.
        val blocks = blocks(rest.html).filter { b -> links.none { it.title == b.text.removePrefix("• ") } }

        val known = folds.size + people.size + places.size + cards.size + tables.size + images.size + links.size + blocks.size
        // A page the municipality has not filled is an answer (the duty list of the municipal police); one we cannot read is not (K-230).
        if (known == 0 && (FRAME.containsMatchIn(body) || HtmlScan.line(rest.html).isNotBlank())) return null
        return SitePage(title, images, blocks, people, places, (cards + links).distinctBy { it.url }, tables, folds, nextUrl, sourceUrl, fetchedAtMs)
    }

    private fun nextPage(html: String, sourceUrl: String): String? {
        fun number(url: String) = PAGE.find(url)?.groupValues?.get(1)?.toIntOrNull()
        val next = (number(sourceUrl) ?: 1) + 1
        val exists = HtmlScan.elements(html, "ul", "pager").flatMap { HtmlScan.elements(it.inner, "a") }
            .any { a -> (a.attr("href")?.let(::number) ?: 0) >= next }
        return if (exists) sourceUrl.substringBefore('?') + "?page=$next" else null
    }

    /** The page's HTML, from which recognised parts are removed one kind after another. */
    private class Remainder(var html: String) {
        fun take(tag: String, cls: String? = null): List<HtmlElement> {
            val found = HtmlScan.elements(html, tag, cls)
            found.forEach(::remove)
            return found
        }

        fun links(): List<PageLink> = HtmlScan.elements(html, "a").mapNotNull { a ->
            val card = a.attr("class").orEmpty().split(' ').any { it == "d-block" || it == "mlink" }
            val url = a.attr("href")?.takeIf { it.isNotBlank() && !it.startsWith("#") }?.let(WebParsers::absolute)
            val text = HtmlScan.line(a.inner)
            // The words of an inline link belong to its sentence and stay in the text.
            if (card) remove(a)
            if (url == null || !official(url) || IMAGE.containsMatchIn(url)) return@mapNotNull null
            PageLink(text.ifBlank { return@mapNotNull null }, url)
        }

        private fun remove(e: HtmlElement) {
            html = html.replaceFirst(Regex(Regex.escape(e.openTag + e.inner) + "</${e.tag}\\s*>", RegexOption.IGNORE_CASE), "</p>")
        }
    }

    private fun fold(item: HtmlElement): PageFold? {
        val title = HtmlScan.first(item.inner, "button")?.let { EMPTY_NUMBER.replace(HtmlScan.line(it.inner), "") }?.takeIf { it.isNotBlank() } ?: return null
        val rest = Remainder(HtmlScan.first(item.inner, "div", "accordion-body")?.inner ?: return null)
        val tables = rest.take("table").mapNotNull(::table)
        val blocks = blocks(rest.html)
        return PageFold(title, blocks, tables).takeIf { blocks.isNotEmpty() || tables.isNotEmpty() }
    }

    private fun person(card: HtmlElement): PagePerson? {
        val name = HtmlScan.first(card.inner, "div", "bold")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return null
        val detail = HtmlScan.first(card.inner, "div", "fs12")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() }
        return PagePerson(name, detail, HtmlScan.first(card.inner, "img")?.let(::source))
    }

    private fun director(box: HtmlElement): PagePerson? {
        val name = HtmlScan.first(box.inner, "h2")?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return null
        val detail = HtmlScan.elements(box.inner, "p").map { HtmlScan.line(it.inner) }.filter { it.isNotBlank() }.joinToString("\n")
        return PagePerson(name, detail.ifBlank { null }, HtmlScan.first(box.inner, "img")?.let(::source))
    }

    private fun place(card: HtmlElement): PagePlace? {
        val url = HtmlScan.first(card.inner, "a")?.attr("href")?.let(WebParsers::absolute)?.takeIf(::official) ?: return null
        val image = HtmlScan.first(card.inner, "img")
        val title = HtmlScan.line(card.inner).ifBlank { image?.attr("alt").orEmpty() }.ifBlank { return null }
        return PagePlace(title, image?.let(::source)?.let(::uncropped), url)
    }

    /** Tender, announcement or plan card. */
    private fun card(box: HtmlElement): PageLink? {
        val url = HtmlScan.first(box.inner, "a")?.attr("href")?.let(WebParsers::absolute)?.takeIf(::official) ?: return null
        val title = (HtmlScan.first(box.inner, "div", "ihalebaslik") ?: HtmlScan.first(box.inner, "div", "duyurubaslik"))
            ?.let { HtmlScan.line(it.inner) }?.takeIf { it.isNotBlank() } ?: return null
        val status = HtmlScan.first(box.inner, "div", "ihaledurum")?.let { HtmlScan.line(it.inner).trimEnd(' ', '-') }
        return PageLink(title, url, status?.ifBlank { null })
    }

    /**
     * Headers come from `thead`, or from a first row without digits. They are used only when every row has as many
     * cells: with merged cells a label could land on the wrong value (a price under "Ada"), so then rows stay bare.
     */
    private fun table(table: HtmlElement): PageTable? {
        fun line(cells: List<String>) = cells.map(HtmlScan::line)
        val head = HtmlScan.first(table.inner, "thead")?.let { line(WebParsers.cells(it.inner)) }.orEmpty()
        val inHead = HtmlScan.first(table.inner, "thead")?.inner.orEmpty()
        val all = HtmlScan.elements(table.inner.replace(inHead.ifEmpty { "\u0000" }, ""), "tr").map { line(WebParsers.cells(it.inner)) }
            .filter { row -> row.any { it.isNotBlank() } }
        val firstIsHead = head.isEmpty() && all.size > 1 && all.first().size > 1 && all.first().none { c -> c.isBlank() || c.any(Char::isDigit) }
        val headers = if (firstIsHead) all.first() else head
        val rows = if (firstIsHead) all.drop(1) else all
        if (rows.isEmpty()) return null
        val regular = headers.isNotEmpty() && !SPAN.containsMatchIn(table.inner) && rows.all { it.size == headers.size }
        return if (regular) PageTable(headers, rows) else PageTable(emptyList(), if (head.isEmpty()) all else listOf(head) + all)
    }

    internal fun blocks(html: String): List<TextBlock> = html.split(BLOCK_END).mapNotNull { chunk ->
        val text = HtmlScan.line(chunk).takeIf { it.isNotBlank() && it != "•" } ?: return@mapNotNull null
        val bold = (HtmlScan.elements(chunk, "strong") + HtmlScan.elements(chunk, "b")).joinToString(" ") { HtmlScan.line(it.inner) }
        TextBlock(text, heading = text.length <= MAX_HEADING && bold.isNotBlank() && bold == text)
    }

    /** Lazy images keep their address in `data-src`; `src` is then the site's loading animation. */
    private fun source(img: HtmlElement): String? =
        listOf("data-src", "src").firstNotNullOfOrNull { a -> img.attr(a)?.takeIf { it.isNotBlank() && "yukleniyor" !in it } }
            ?.let(WebParsers::absolute)?.takeIf(::official)

    private fun picture(img: HtmlElement): String? = source(img)?.takeIf { "/upload/" in it || "/storage/" in it }?.let(::uncropped)

    /** The site shows small cut-outs that name their picture ("…?crop=370x200&p=%2Fupload%2F…"): the picture itself is sharp (K-215). */
    internal fun uncropped(url: String): String =
        THUMB.find(url)?.let { WebParsers.absolute(it.groupValues[1].replace("%2F", "/")) } ?: url

    /** Only the municipality's own addresses are offered as links (K-186). */
    private fun official(url: String): Boolean =
        Regex("^https://([a-z0-9-]+\\.)*kestel\\.bel\\.tr(:\\d+)?(/|$)").containsMatchIn(url)

    /** Cuts before the tag the match stands in, so that no half tag is left behind as text. */
    private fun String.substringBeforeMatch(end: Regex): String =
        end.find(this)?.let { substring(0, lastIndexOf('<', it.range.first).coerceAtLeast(0)) } ?: this

    private val FRAME = Regex("<(iframe|img|form|input|object|embed|video|script)\\b", RegexOption.IGNORE_CASE)
    private const val MAX_HEADING = 160
    /** Council meetings are published with an empty decision number; their date is already in the title. */
    private val EMPTY_NUMBER = Regex("\\s*-\\s*KARAR NO:\\s*-\\s*-\\s*TARİH:\\S+$")
    private val PAGE = Regex("[?&]page=(\\d+)")
    private val THUMB = Regex("/thumbnails/[^?]*\\?(?:.*&)?p=(%2Fupload%2F[A-Za-z0-9_.%-]+)")
    private val COMMENT = Regex("<!--[\\s\\S]*?-->")
    // Case matters: "DİĞER İHALELER" is the site's heading, "diğer ihaleler" may be part of a sentence.
    private val RELATED = Regex("<div[^>]*class=\"[^\"]*share|>\\s*DİĞER [A-ZÇĞİÖŞÜ]+")
    private val BLOCK_END = Regex("</(p|div|li|tr|h[1-6])>|(<br\\s*/?>\\s*){2,}", RegexOption.IGNORE_CASE)
    private val IMAGE = Regex("\\.(jpe?g|png|webp|gif|svg)(\\?|$)", RegexOption.IGNORE_CASE)
    private val SPAN = Regex("(row|col)span\\s*=\\s*[\"']?([2-9]|1\\d)", RegexOption.IGNORE_CASE)
}
