package app.kestelim.web.source

/**
 * Minimal, dependency-free HTML scanner for the public kestel.bel.tr pages (K-184). It is not a general HTML
 * parser: it finds elements by tag and class token, matches nested same-name tags, and turns fragments into
 * plain text. Anything it cannot find simply yields an empty result so that the repository can keep the last
 * good copy instead of showing broken content.
 */
internal class HtmlElement(val tag: String, val openTag: String, val inner: String) {
    fun attr(name: String): String? = HtmlScan.attr(openTag, name)
    val text: String get() = HtmlScan.text(inner)
}

internal object HtmlScan {
    private val voidTags = setOf("br", "img", "input", "hr", "meta", "link")

    /** All elements named [tag] whose `class` contains the token [cls] (or all when [cls] is null), in document order. */
    fun elements(html: String, tag: String, cls: String? = null): List<HtmlElement> = find(html, tag, cls, Int.MAX_VALUE)

    private fun find(html: String, tag: String, cls: String?, limit: Int): List<HtmlElement> {
        val result = mutableListOf<HtmlElement>()
        val open = Regex("<$tag(\\s[^>]*)?>", RegexOption.IGNORE_CASE)
        var from = 0
        val token by lazy(LazyThreadSafetyMode.NONE) { Regex("<(/?)$tag(\\s[^>]*)?>", RegexOption.IGNORE_CASE) }
        val closes by lazy(LazyThreadSafetyMode.NONE) { closes(html, tag, token, from) }
        var walked = false
        while (result.size < limit) {
            val m = open.find(html, from) ?: break
            val openTag = m.value
            if (cls != null && !hasClass(openTag, cls)) {
                from = m.range.last + 1
                continue
            }
            val innerStart = m.range.last + 1
            if (tag.lowercase() in voidTags) {
                result += HtmlElement(tag, openTag, "")
                from = innerStart
                continue
            }
            // The first one is looked for directly; from the second on, one walk over the page answers for all of them.
            val end = if (!walked || openTag.endsWith("/>")) matchingClose(html, tag, token, innerStart) else closes[innerStart] ?: -1
            walked = true
            if (end < 0) {
                from = innerStart
                continue
            }
            result += HtmlElement(tag, openTag, html.substring(innerStart, end))
            // Continue after the opening tag so nested matches (rare) are still found.
            from = innerStart
        }
        return result
    }

    fun first(html: String, tag: String, cls: String? = null): HtmlElement? = find(html, tag, cls, 1).firstOrNull()

    fun attr(openTag: String, name: String): String? =
        // The site sometimes forgets the space between two attributes: style="…"href="…".
        (ATTRIBUTES[name] ?: attribute(name)).find(openTag)
            ?.let { (it.groups[2]?.value ?: it.groups[3]?.value)?.let(::decode) }

    private fun hasClass(openTag: String, cls: String): Boolean =
        attr(openTag, "class")?.split(SPACES)?.contains(cls) == true

    /**
     * Where each element that opens after [from] is closed. Looking for every end anew costs the square of the number of tags:
     * a page of twenty thousand unclosed `<li>` held the app for minutes (K-266).
     */
    private fun closes(html: String, tag: String, token: Regex, from: Int): Map<Int, Int> {
        val result = HashMap<Int, Int>()
        val waiting = ArrayDeque<Int>()
        var m = token.find(html, from)
        while (m != null) {
            if (m.groupValues[1] == "/") waiting.removeLastOrNull()?.let { result[it] = m!!.range.first }
            else if (!m.value.endsWith("/>")) waiting.addLast(m.range.last + 1)
            m = token.find(html, m.range.last + 1)
        }
        return result
    }

    /** Index of the `</tag>` that closes an element whose content starts at [from], or -1. */
    private fun matchingClose(html: String, tag: String, token: Regex, from: Int): Int {
        var depth = 1
        var pos = from
        while (true) {
            val m = token.find(html, pos) ?: return -1
            if (m.groupValues[1] == "/") {
                depth--
                if (depth == 0) return m.range.first
            } else if (tag !in voidTags && !m.value.endsWith("/>")) {
                depth++
            }
            pos = m.range.last + 1
        }
    }

    /** Plain text of a fragment: tags removed, `<br>`/block ends become line breaks, entities decoded, spaces collapsed. */
    fun text(fragment: String): String {
        var s = fragment
        s = CODE.replace(s, "")
        s = LINE_ENDS.replace(s, "\n")
        s = BULLETS.replace(s, "• ")
        s = TAGS.replace(s, "")
        s = decode(s)
        return s.lines().map { it.replace('\u00A0', ' ').replace(BLANKS, " ").trim() }
            .joinToString("\n").replace(EMPTY_LINES, "\n\n").trim()
    }

    /** Single-line variant for titles and labels. */
    fun line(fragment: String): String = text(fragment).replace(SPACES, " ").trim()

    fun decode(s: String): String {
        if ('&' !in s) return s
        var out = s
        out = HEX_ENTITY.replace(out) { codePoint(it.groupValues[1].toIntOrNull(16)) }
        out = NUMBER_ENTITY.replace(out) { codePoint(it.groupValues[1].toIntOrNull()) }
        if ('&' !in out) return out
        for ((k, v) in NAMED) if (k in out) out = out.replace(k, v)
        return out.replace("&amp;", "&")
    }

    /** A number that is no character (a mistake on the page) yields nothing. Emoji stand above 0xFFFF, as two halves. */
    private fun codePoint(cp: Int?): String = when (cp) {
        null -> ""
        in 0..0xFFFF -> cp.toChar().toString()
        in 0x10000..0x10FFFF -> charArrayOf(((cp - 0x10000) shr 10 or 0xD800).toChar(), ((cp - 0x10000) and 0x3FF or 0xDC00).toChar()).concatToString()
        else -> ""
    }

    // Built once: a page has thousands of tags, and building a pattern costs more than using it.
    private fun attribute(name: String) = Regex("[\\s\"']$name\\s*=\\s*(\"([^\"]*)\"|'([^']*)')", RegexOption.IGNORE_CASE)
    private val ATTRIBUTES = listOf("class", "href", "src", "data-src", "alt", "style", "title", "id").associateWith(::attribute)
    private val SPACES = Regex("\\s+")
    private val BLANKS = Regex("[ \\t]+")
    private val EMPTY_LINES = Regex("\n{3,}")
    private val CODE = Regex("<(script|style)[\\s\\S]*?</\\1>", RegexOption.IGNORE_CASE)
    private val LINE_ENDS = Regex("<br\\s*/?>|</(p|div|li|tr|h[1-6])>", RegexOption.IGNORE_CASE)
    private val BULLETS = Regex("<li[^>]*>", RegexOption.IGNORE_CASE)
    private val TAGS = Regex("<[^>]+>")
    private val HEX_ENTITY = Regex("&#x([0-9a-fA-F]+);")
    private val NUMBER_ENTITY = Regex("&#([0-9]+);")
    private val NAMED = mapOf(
        "&nbsp;" to " ", "&quot;" to "\"", "&apos;" to "'", "&lt;" to "<", "&gt;" to ">",
            "&rsquo;" to "’", "&lsquo;" to "‘", "&rdquo;" to "”", "&ldquo;" to "“", "&ndash;" to "–", "&mdash;" to "—",
            "&hellip;" to "…", "&bull;" to "•", "&middot;" to "·", "&deg;" to "°", "&sup2;" to "²", "&shy;" to "",
            "&laquo;" to "«", "&raquo;" to "»", "&euro;" to "€", "&copy;" to "©", "&reg;" to "®", "&times;" to "×",
            "&ccedil;" to "ç", "&Ccedil;" to "Ç", "&ouml;" to "ö", "&Ouml;" to "Ö", "&uuml;" to "ü", "&Uuml;" to "Ü",
            "&acirc;" to "â", "&Acirc;" to "Â", "&icirc;" to "î", "&Icirc;" to "Î", "&ucirc;" to "û", "&Ucirc;" to "Û",
        )
}
