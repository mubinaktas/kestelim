package app.kestelim.web.source

import kotlinx.serialization.Serializable

/** A sports hall of Kestel Belediyespor, as its own site describes it. */
@Serializable
data class SportsCentre(
    val name: String, val hours: String?, val address: String?, val phone: String?, val services: List<String>, val imageUrl: String?,
    /** What is taught there and what it is good for (K-242). */
    val branches: List<SportsBranch> = emptyList(),
)

@Serializable
data class SportsBranch(val name: String, val about: String)

/** Reader for the sports club's site (K-211). */
internal object SportsPages {
    const val SITE = "https://www.kestelbelediyespor.com"
    const val REGISTER = "$SITE/kayit-ol.html"
    const val BUY = "$SITE/satin-al.html"
    /** The members' own page, linked from the club's site. */
    const val MEMBER = "https://iot.bulutgym.com/d/1214"

    private val branch = Regex("""data-col="(service\d+)_title"[^>]*>([^<]*)<.*?data-col="\1_text"[^>]*>([^<]*)<.*?class="facility-badge"[^>]*>(.*?)</span>""", RegexOption.DOT_MATCHES_ALL)

    /** The branches of each centre; the site shortens the centre's name there ("15 Temmuz Şehitleri K.S.S."). */
    private fun branches(html: String): List<Pair<String, SportsBranch>> = branch.findAll(html).mapNotNull { m ->
        val name = HtmlScan.line(m.groupValues[2]).split(' ').joinToString(" ", transform = ::capitalised)
        val about = HtmlScan.line(m.groupValues[3])
        if (name.isBlank() || about.isBlank()) null else HtmlScan.line(m.groupValues[4]) to SportsBranch(name, about)
    }.toList()

    private fun start(centre: String) = centre.split(' ').take(2).joinToString(" ")

    /** "FİTNESS" as "Fitness", by the Turkish letters whatever the phone's language is. */
    private fun capitalised(word: String): String {
        val first = word.indexOfFirst(Char::isLetter)
        if (first < 0) return word
        return word.take(first + 1) + word.drop(first + 1).map { if (it == 'I') 'ı' else if (it == 'İ') 'i' else it.lowercaseChar() }.joinToString("")
    }

    fun centres(html: String): List<SportsCentre> = branches(html).let { all -> HtmlScan.elements(html, "div", "facility-card").mapNotNull { card ->
        val name = HtmlScan.first(card.inner, "h3", "facility-name")?.let { HtmlScan.line(it.inner) }?.ifBlank { null } ?: return@mapNotNull null
        val facts = HtmlScan.elements(card.inner, "div", "facility-info-box").associate { box ->
            HtmlScan.first(box.inner, "div", "facility-info-title")?.let { HtmlScan.line(it.inner) }.orEmpty() to
                HtmlScan.first(box.inner, "p")?.let { HtmlScan.text(it.inner).lines().map(String::trim).filter(String::isNotEmpty).joinToString("\n") }?.ifBlank { null }
        }
        SportsCentre(
            name, facts["Çalışma Saatleri"], facts["Adres"], facts["İletişim"]?.takeIf { it.count(Char::isDigit) >= 10 },
            HtmlScan.elements(card.inner, "span", "service-tag").map { HtmlScan.line(it.inner) }.filter { it.isNotBlank() }.distinct(),
            HtmlScan.first(card.inner, "img")?.attr("src")?.takeIf { it.startsWith("https://") },
            all.filter { (centre, _) -> start(centre) == start(name) }.map { it.second },
        )
    }.distinctBy { it.name } }
}
