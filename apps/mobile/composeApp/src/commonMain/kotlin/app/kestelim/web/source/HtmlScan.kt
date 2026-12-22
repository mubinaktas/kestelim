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
    fun elements(html: String, tag: String, cls: String? = null): List<HtmlElement> {
        val result = mutableListOf<HtmlElement>()
        val open = Regex("<$tag(\\s[^>]*)?>", RegexOption.IGNORE_CASE)
        var from = 0
        while (true) {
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
            val end = matchingClose(html, tag, innerStart)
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

    fun first(html: String, tag: String, cls: String? = null): HtmlElement? = elements(html, tag, cls).firstOrNull()

    fun attr(openTag: String, name: String): String? =
        // The site sometimes forgets the space between two attributes: style="…"href="…".
        Regex("[\\s\"']$name\\s*=\\s*(\"([^\"]*)\"|'([^']*)')", RegexOption.IGNORE_CASE).find(openTag)
            ?.let { (it.groups[2]?.value ?: it.groups[3]?.value)?.let(::decode) }

    private fun hasClass(openTag: String, cls: String): Boolean =
        attr(openTag, "class")?.split(Regex("\\s+"))?.contains(cls) == true

    /** Index of the `</tag>` that closes an element whose content starts at [from], or -1. */
    private fun matchingClose(html: String, tag: String, from: Int): Int {
        val token = Regex("<(/?)$tag(\\s[^>]*)?>", RegexOption.IGNORE_CASE)
        var depth = 1
        var pos = from
        while (true) {
            val m = token.find(html, pos) ?: return -1
            if (m.groups[1]!!.value == "/") {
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
        s = Regex("<(script|style)[\\s\\S]*?</\\1>", RegexOption.IGNORE_CASE).replace(s, "")
        s = Regex("<br\\s*/?>|</(p|div|li|tr|h[1-6])>", RegexOption.IGNORE_CASE).replace(s, "\n")
        s = Regex("<li[^>]*>", RegexOption.IGNORE_CASE).replace(s, "• ")
        s = Regex("<[^>]+>").replace(s, "")
        s = decode(s)
        return s.lines().map { it.replace('\u00A0', ' ').replace(Regex("[ \\t]+"), " ").trim() }
            .joinToString("\n").replace(Regex("\n{3,}"), "\n\n").trim()
    }

    /** Single-line variant for titles and labels. */
    fun line(fragment: String): String = text(fragment).replace(Regex("\\s+"), " ").trim()

    fun decode(s: String): String {
        if ('&' !in s) return s
        var out = s
        out = Regex("&#x([0-9a-fA-F]+);").replace(out) { codePoint(it.groupValues[1].toInt(16)) }
        out = Regex("&#([0-9]+);").replace(out) { codePoint(it.groupValues[1].toInt()) }
        val named = mapOf(
            "&nbsp;" to " ", "&quot;" to "\"", "&apos;" to "'", "&lt;" to "<", "&gt;" to ">",
            "&rsquo;" to "’", "&lsquo;" to "‘", "&rdquo;" to "”", "&ldquo;" to "“", "&ndash;" to "–", "&mdash;" to "—",
            "&hellip;" to "…", "&bull;" to "•", "&middot;" to "·", "&deg;" to "°", "&sup2;" to "²", "&shy;" to "",
            "&laquo;" to "«", "&raquo;" to "»", "&euro;" to "€", "&copy;" to "©", "&reg;" to "®", "&times;" to "×",
            "&ccedil;" to "ç", "&Ccedil;" to "Ç", "&ouml;" to "ö", "&Ouml;" to "Ö", "&uuml;" to "ü", "&Uuml;" to "Ü",
            "&acirc;" to "â", "&Acirc;" to "Â", "&icirc;" to "î", "&Icirc;" to "Î", "&ucirc;" to "û", "&Ucirc;" to "Û",
        )
        for ((k, v) in named) out = out.replace(k, v)
        return out.replace("&amp;", "&")
    }

    private fun codePoint(cp: Int): String =
        if (cp in 0..0xFFFF) cp.toChar().toString() else ""
}
