package app.kestelim.feature.places

import androidx.lifecycle.viewModelScope
import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.data.poi.MapItemDto
import app.kestelim.data.poi.MapPageDto
import app.kestelim.data.poi.PoiRepository
import app.kestelim.ui.state.CachedContentViewModel
import kotlin.time.Clock
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class PlaceList(val configured: Boolean, val places: List<Place>)

/** Location for "Bana en yakın": asked only when the user taps it, once (CLAUDE.md §10.1, K-065). */
enum class NearestState { OFF, LOCATING, ON, DENIED, UNAVAILABLE }

data class PlaceFilterState(
    val category: PlaceCategory? = null,
    val origin: GeoPoint? = null,
    val nearest: NearestState = NearestState.OFF,
)

class PlacesViewModel(repository: PoiRepository, clock: Clock) :
    CachedContentViewModel<MapPageDto, PlaceList>(
        clock = clock,
        load = { repository.map() },
        // One malformed row is skipped instead of hiding the whole map.
        map = { page -> PlaceList(page.configured, page.items.mapNotNull { runCatching { it.toDomain() }.getOrNull() }) },
    ) {

    private val _filter = MutableStateFlow(PlaceFilterState())
    val filter: StateFlow<PlaceFilterState> = _filter.asStateFlow()

    fun selectCategory(category: PlaceCategory?) = _filter.update { it.copy(category = category) }

    /** One position from [provider]; a refusal leaves the list usable in its normal order. */
    fun findNearest(provider: LocationProvider) {
        if (_filter.value.nearest == NearestState.LOCATING) return
        _filter.update { it.copy(nearest = NearestState.LOCATING) }
        viewModelScope.launch { onLocation(provider.current()) }
    }

    private fun onLocation(result: LocationResult) = _filter.update {
        when (result) {
            is LocationResult.Found -> it.copy(origin = result.point, nearest = NearestState.ON)
            LocationResult.Denied -> it.copy(origin = null, nearest = NearestState.DENIED)
            LocationResult.Unavailable -> it.copy(origin = null, nearest = NearestState.UNAVAILABLE)
        }
    }

    /** Back to the alphabetical list; the position is forgotten. */
    fun stopNearest() = _filter.update { it.copy(origin = null, nearest = NearestState.OFF) }
}

class PlaceDetailViewModel(repository: PoiRepository, clock: Clock, id: String) :
    CachedContentViewModel<MapItemDto, Place>(
        clock = clock,
        load = { repository.place(id) },
        map = { it.toDomain() },
    )
