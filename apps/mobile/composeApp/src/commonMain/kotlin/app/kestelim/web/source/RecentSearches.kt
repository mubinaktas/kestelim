package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.web.ui.SearchText
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer

/** The last searches that led somewhere, newest first, on this phone only (K-227). */
class RecentSearches(private val cache: JsonCache) {
    private val serializer = ListSerializer(String.serializer())
    private val _words = MutableStateFlow(cache.read(KEY, serializer)?.value.orEmpty())
    val words: StateFlow<List<String>> = _words.asStateFlow()

    /** Called when a result is opened, so half-typed words are not kept. */
    fun add(query: String) {
        val text = query.trim()
        if (text.isEmpty()) return
        val next = (listOf(text) + _words.value.filter { SearchText.fold(it) != SearchText.fold(text) }).take(MAX)
        cache.write(KEY, serializer, next)
        _words.value = next
    }

    fun clear() {
        cache.remove(KEY)
        _words.value = emptyList()
    }

    companion object {
        const val MAX = 5
        private const val KEY = "web.searches"
    }
}
