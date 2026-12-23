package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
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
    suspend fun find(url: String): String? = known(url) ?: oneAtATime.withLock {
        known(url) ?: page(url)?.let { p ->
            p.images.firstOrNull().orEmpty().also { image ->
                all = (listOf(url to image) + read().toList()).take(MAX).toMap()
                cache.write(KEY, serializer, read())
            }
        }
    }

    internal fun clear() {
        all = null
        cache.remove(KEY)
    }

    // Asked for on every drawing of a row: read from the store only once.
    private var all: Map<String, String>? = null
    private fun read(): Map<String, String> = all ?: cache.read(KEY, serializer)?.value.orEmpty().also { all = it }

    /** The site is asked once per second: a page the user opens must not wait behind a queue of pictures (K-209). */
    private val oneAtATime = Mutex()

    private companion object {
        const val KEY = "web.covers"
        const val MAX = 60
    }
}
