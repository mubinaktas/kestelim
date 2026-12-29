package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer

/** The home page's boxes as the user arranged them, on this phone only (K-217). Null: the app's own choice. */
class QuickChoice(private val cache: JsonCache) {
    private val serializer = ListSerializer(String.serializer())
    private val _keys = MutableStateFlow(cache.read(KEY, serializer)?.value)
    val keys: StateFlow<List<String>?> = _keys.asStateFlow()

    fun set(keys: List<String>) {
        if (keys.size !in MIN..MAX) return
        cache.write(KEY, serializer, keys)
        _keys.value = keys
    }

    fun clear() {
        cache.remove(KEY)
        _keys.value = null
    }

    companion object {
        const val MIN = 4
        const val MAX = 12
        private const val KEY = "web.quick"
    }
}
