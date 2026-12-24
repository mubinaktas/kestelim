package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer

/** The villages and neighbourhoods the user has marked as seen, and the best score of the photo game; on this phone only (K-235). */
class Visited(private val cache: JsonCache) {
    private val serializer = ListSerializer(String.serializer())
    private val _names = MutableStateFlow(cache.read(PLACES, serializer)?.value.orEmpty().filter { n -> MyPlace.CHOICES.any { it.name == n } }.toSet())
    val names: StateFlow<Set<String>> = _names.asStateFlow()
    private val _best = MutableStateFlow(cache.read(BEST, Int.serializer())?.value ?: 0)
    val best: StateFlow<Int> = _best.asStateFlow()

    fun toggle(place: MapPlace) {
        val next = if (place.name in _names.value) _names.value - place.name else _names.value + place.name
        cache.write(PLACES, serializer, next.toList())
        _names.value = next
    }

    fun scored(points: Int) {
        if (points <= _best.value) return
        cache.write(BEST, Int.serializer(), points)
        _best.value = points
    }

    fun clear() {
        cache.remove(PLACES)
        cache.remove(BEST)
        _names.value = emptySet()
        _best.value = 0
    }

    private companion object {
        const val PLACES = "web.visited"
        const val BEST = "web.quiz.best"
    }
}
