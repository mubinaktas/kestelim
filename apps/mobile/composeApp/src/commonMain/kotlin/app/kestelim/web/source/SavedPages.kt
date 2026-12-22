package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer

/** A news item, announcement, tender or plan the user kept, with its text so it opens without internet (K-199). */
@Serializable
data class SavedPage(val title: String, val dateText: String?, val page: SitePage) {
    val url: String get() = page.sourceUrl
}

/** "Kaydettiklerim": kept on this phone only, newest first, at most [MAX]. */
class SavedPages(private val cache: JsonCache) {
    private val serializer = ListSerializer(SavedPage.serializer())
    private val _items = MutableStateFlow(cache.read(KEY, serializer)?.value.orEmpty())
    val items: StateFlow<List<SavedPage>> = _items.asStateFlow()

    /** Keeps the page, or lets it go when it is already kept. */
    fun toggle(item: SavedPage) {
        val now = _items.value
        set(if (now.any { it.url == item.url }) now.filter { it.url != item.url } else (listOf(item) + now).take(MAX))
    }

    internal fun clear() = set(emptyList())

    fun find(url: String): SitePage? = _items.value.firstOrNull { it.url == url }?.page

    /** A kept page follows the site: when it is read again, the kept text is the new one. */
    internal fun refresh(page: SitePage) {
        if (find(page.sourceUrl) != null) set(_items.value.map { if (it.url == page.sourceUrl) it.copy(page = page) else it })
    }

    private fun set(items: List<SavedPage>) {
        _items.value = items
        cache.write(KEY, serializer, items)
    }

    private companion object {
        const val KEY = "web.saved"
        const val MAX = 100
    }
}
