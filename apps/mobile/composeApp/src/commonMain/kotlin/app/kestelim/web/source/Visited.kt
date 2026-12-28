package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer

/** The villages and neighbourhoods the user has marked as seen; on this phone only (K-235). */
class Visited(private val cache: JsonCache) {
    private val serializer = ListSerializer(String.serializer())
    private val _names = MutableStateFlow(cache.read(PLACES, serializer)?.value.orEmpty().map(MyPlace::today).filter { n -> MyPlace.CHOICES.any { it.name == n } }.toSet())
    val names: StateFlow<Set<String>> = _names.asStateFlow()

    fun toggle(place: MapPlace) {
        val next = if (place.name in _names.value) _names.value - place.name else _names.value + place.name
        cache.write(PLACES, serializer, next.toList())
        _names.value = next
    }

    fun clear() {
        cache.remove(PLACES)
        _names.value = emptySet()
    }

    private companion object {
        const val PLACES = "web.visited"
    }
}
