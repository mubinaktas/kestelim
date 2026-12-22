package app.kestelim.web.source

/** The two kinds of detail page the app shows itself; [segment] is the site's own path segment. */
enum class ArticleKind(val segment: String) { NEWS("haberler"), ANNOUNCEMENT("duyurular") }

/**
 * A detail page on the official site. Built only from an exact `https://www.kestel.bel.tr/haberler/<slug>` or
 * `/duyurular/<slug>` address, so nothing else (another host, a list page, a path trick) is ever fetched.
 */
data class ArticleRef(val kind: ArticleKind, val slug: String) {
    val path: String get() = "/${kind.segment}/$slug"

    companion object {
        private val SLUG = Regex("[A-Za-z0-9_-]+")
        private val URL = Regex("https://(?:www\\.)?kestel\\.bel\\.tr/(haberler|duyurular)/([A-Za-z0-9_-]+)/?")

        fun from(url: String): ArticleRef? = URL.matchEntire(url)?.let { of(it.groupValues[1], it.groupValues[2]) }

        fun of(segment: String, slug: String): ArticleRef? {
            val kind = ArticleKind.entries.firstOrNull { it.segment == segment } ?: return null
            return if (SLUG.matches(slug)) ArticleRef(kind, slug) else null
        }
    }
}
