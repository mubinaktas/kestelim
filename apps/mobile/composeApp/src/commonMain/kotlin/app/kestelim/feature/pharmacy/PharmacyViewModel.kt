package app.kestelim.feature.pharmacy

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.data.pharmacy.PharmacyRepository
import app.kestelim.feature.places.NearestState
import app.kestelim.data.remote.ApiError
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class PharmacyUiState(
    val isLoading: Boolean = true,
    val listing: DutyListing? = null,
    /** Not-yet-ended shifts at [now], on-duty first. */
    val visible: List<DutyPharmacy> = emptyList(),
    val now: Instant? = null,
    /** Yellow warning: data older than 24 h or flagged by the server (CLAUDE.md §6.5). */
    val isStale: Boolean = false,
    /** Set when the list is the copy saved on the phone because the network call failed. */
    val offlineSavedAt: Instant? = null,
    /** Set only when there is nothing to show at all. */
    val error: ApiError? = null,
    /** "Bana en yakın": the one-shot position, never sent anywhere (K-136). */
    val origin: GeoPoint? = null,
    val nearest: NearestState = NearestState.OFF,
)

class PharmacyViewModel(
    private val repository: PharmacyRepository,
    private val clock: Clock = Clock.System,
) : ViewModel() {

    private val _state = MutableStateFlow(PharmacyUiState())
    val state: StateFlow<PharmacyUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val result = repository.dutyNow()
            val listing = result.value?.let { runCatching { it.toDomain() }.getOrNull() }
            if (listing == null) {
                _state.update {
                    it.copy(isLoading = false, error = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                }
            } else {
                _state.update {
                    it.copy(
                        isLoading = false,
                        listing = listing,
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
                recompute()
            }
        }
    }

    /** One position on request; refusal keeps the normal order (K-065, K-136). */
    fun findNearest(provider: LocationProvider) {
        if (_state.value.nearest == NearestState.LOCATING) return
        _state.update { it.copy(nearest = NearestState.LOCATING) }
        viewModelScope.launch {
            val result = provider.current()
            _state.update {
                when (result) {
                    is LocationResult.Found -> it.copy(origin = result.point, nearest = NearestState.ON)
                    LocationResult.Denied -> it.copy(origin = null, nearest = NearestState.DENIED)
                    LocationResult.Unavailable -> it.copy(origin = null, nearest = NearestState.UNAVAILABLE)
                }
            }
            recompute()
        }
    }

    fun stopNearest() {
        _state.update { it.copy(origin = null, nearest = NearestState.OFF) }
        recompute()
    }

    /** Called every minute by the screen so "on duty now" flips at the shift boundary. */
    fun tick() = recompute()

    private fun recompute() {
        val now = clock.now()
        _state.update { s ->
            val listing = s.listing ?: return@update s.copy(now = now)
            s.copy(
                now = now,
                visible = DutyRules.visible(listing.pharmacies, now).let { v ->
                    s.origin?.let { NearestPharmacy.sort(v, it, now) } ?: v
                },
                isStale = DutyRules.isStale(listing, now),
            )
        }
    }
}
