package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer

/** The papers the user has ticked as ready in the guide; on this phone only (K-271). */
class Papers(private val cache: JsonCache) {
    private val serializer = ListSerializer(String.serializer())
    private val _ready = MutableStateFlow(cache.read(READY, serializer)?.value.orEmpty().toSet())
    val ready: StateFlow<Set<String>> = _ready.asStateFlow()

    fun toggle(paper: String) {
        val next = if (paper in _ready.value) _ready.value - paper else _ready.value + paper
        cache.write(READY, serializer, next.toList())
        _ready.value = next
    }

    fun clear() {
        cache.remove(READY)
        _ready.value = emptySet()
    }

    private companion object {
        const val READY = "web.papers"
    }
}
