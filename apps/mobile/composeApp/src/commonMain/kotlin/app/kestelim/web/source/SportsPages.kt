package app.kestelim.web.source

import kotlinx.serialization.Serializable

/** A sports hall of Kestel Belediyespor, as its own site describes it. */
@Serializable
data class SportsCentre(val name: String, val hours: String?, val address: String?, val phone: String?, val services: List<String>, val imageUrl: String?)

/** Reader for the sports club's site (K-211). */
internal object SportsPages {
    const val SITE = "https://www.kestelbelediyespor.com"
    const val REGISTER = "$SITE/kayit-ol.html"

    fun centres(html: String): List<SportsCentre> = HtmlScan.elements(html, "div", "facility-card").mapNotNull { card ->
        val name = HtmlScan.first(card.inner, "h3", "facility-name")?.let { HtmlScan.line(it.inner) }?.ifBlank { null } ?: return@mapNotNull null
        val facts = HtmlScan.elements(card.inner, "div", "facility-info-box").associate { box ->
            HtmlScan.first(box.inner, "div", "facility-info-title")?.let { HtmlScan.line(it.inner) }.orEmpty() to
                HtmlScan.first(box.inner, "p")?.let { HtmlScan.text(it.inner).lines().map(String::trim).filter(String::isNotEmpty).joinToString("\n") }?.ifBlank { null }
        }
        SportsCentre(
            name, facts["Çalışma Saatleri"], facts["Adres"], facts["İletişim"]?.takeIf { it.count(Char::isDigit) >= 10 },
            HtmlScan.elements(card.inner, "span", "service-tag").map { HtmlScan.line(it.inner) }.filter { it.isNotBlank() }.distinct(),
            HtmlScan.first(card.inner, "img")?.attr("src")?.takeIf { it.startsWith("https://") },
        )
    }.distinctBy { it.name }
}
