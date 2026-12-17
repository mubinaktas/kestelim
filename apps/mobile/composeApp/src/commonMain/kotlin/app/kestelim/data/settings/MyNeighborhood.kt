package app.kestelim.data.settings

import app.kestelim.data.storage.KeyValueStore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class NeighborhoodRef(val id: String, val name: String)

/**
 * "Mahallem" (CLAUDE.md §17): the neighbourhood the citizen's local lists (waste days, outages) are
 * shown for. Kept on the phone so guests can use it too (K-131); a logged-in citizen's profile
 * neighbourhood fills it the first time. Not personal data beyond what the profile already holds.
 */
class MyNeighborhood(private val prefs: KeyValueStore) {
    private val _state = MutableStateFlow(read())
    val state: StateFlow<NeighborhoodRef?> = _state.asStateFlow()

    fun set(value: NeighborhoodRef?) {
        if (value == null) prefs.remove(KEY) else prefs.putString(KEY, Json.encodeToString(NeighborhoodRef.serializer(), value))
        _state.value = value
    }

    private fun read(): NeighborhoodRef? = try {
        prefs.getString(KEY)?.let { Json.decodeFromString(NeighborhoodRef.serializer(), it) }
    } catch (e: Exception) {
        prefs.remove(KEY)
        null
    }

    companion object {
        private const val KEY = "settings.myNeighborhood"
    }
}
