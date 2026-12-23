package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer

/**
 * The picture of each announcement (K-206). The site's list only has a megaphone; the picture stands on the
 * announcement's own page. That page is read once, and the picture's address is remembered on this phone.
 */
class Covers(private val cache: JsonCache, private val page: suspend (String) -> SitePage?) {
    private val serializer = MapSerializer(String.serializer(), String.serializer())

    /** The picture's address, "" for a page without one, null when its page has not been read yet. */
    fun known(url: String): String? = read()[url]

    /** As [known], but reads the page when needed; null when that is not possible now. */
    suspend fun find(url: String): String? = known(url) ?: page(url)?.let { p ->
        p.images.firstOrNull().orEmpty().also { cache.write(KEY, serializer, (listOf(url to it) + read().toList()).take(MAX).toMap()) }
    }

    internal fun clear() = cache.remove(KEY)

    private fun read(): Map<String, String> = cache.read(KEY, serializer)?.value.orEmpty()

    private companion object {
        const val KEY = "web.covers"
        const val MAX = 60
    }
}
