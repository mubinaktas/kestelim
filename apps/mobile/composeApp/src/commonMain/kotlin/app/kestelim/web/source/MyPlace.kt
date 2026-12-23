package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.web.ui.SearchText
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.serializer

/** The neighbourhood the user calls their own, chosen by hand and kept on this phone only (K-226). */
class MyPlace(private val cache: JsonCache) {
    private val _place = MutableStateFlow(cache.read(KEY, String.serializer())?.value?.let(::named))
    val place: StateFlow<MapPlace?> = _place.asStateFlow()

    /** Null: none. */
    fun set(place: MapPlace?) {
        if (place == null) cache.remove(KEY) else cache.write(KEY, String.serializer(), place.name)
        _place.value = place
    }

    companion object {
        private const val KEY = "web.place"

        /** What can be chosen: every place with a mukhtar of its own. */
        val CHOICES = TourismMap.ALL.filter { it.name != "Kestel Merkez" }

        private fun named(name: String) = CHOICES.firstOrNull { it.name == name }

        /** Whether a title is about [place]: its name with "Mah." or "Mahallesi" after it, as "Kale" alone is also the castle. */
        fun isAbout(title: String, place: MapPlace): Boolean {
            val name = place.name.removeSuffix(" Mahalle")
            return listOf("$name Mah", "${name}köy Mah").any { SearchText.fold(it) in SearchText.fold(title) }
        }
    }
}
