package app.kestelim.feature.waste

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.time.KestelTime
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.remote.ApiError
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.data.waste.WasteRepository
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class WasteUiState(
    /** Still finding out which neighbourhood to show (saved choice, then profile). */
    val resolving: Boolean = true,
    val neighborhood: NeighborhoodRef? = null,
    val options: List<NeighborhoodRef> = emptyList(),
    val isLoading: Boolean = false,
    val calendar: WasteCalendar? = null,
    val now: Instant? = null,
    val offlineSavedAt: Instant? = null,
    /** Set only when there is no calendar to show. */
    val error: ApiError? = null,
)

/**
 * "Mahallemde çöp ne zaman toplanıyor?" (CLAUDE.md §6.7, §17, K-131). Shows the neighbourhood chosen
 * on the phone; the first time it falls back to the profile's neighbourhood, otherwise asks.
 */
class WasteViewModel(
    private val repository: WasteRepository,
    private val myNeighborhood: MyNeighborhood,
    private val loadNeighborhoods: suspend () -> CachedResult<List<NeighborhoodDto>>,
    private val profileNeighborhood: suspend () -> NeighborhoodRef?,
    private val clock: Clock,
) : ViewModel() {

    private val _state = MutableStateFlow(WasteUiState())
    val state: StateFlow<WasteUiState> = _state.asStateFlow()
    private var loadJob: Job? = null

    init {
        viewModelScope.launch {
            val options = loadNeighborhoods().value.orEmpty().map { NeighborhoodRef(it.id, it.name) }
            _state.update { it.copy(options = options) }
        }
        viewModelScope.launch {
            val chosen = myNeighborhood.state.value ?: profileNeighborhood()?.also(myNeighborhood::set)
            _state.update { it.copy(resolving = false, neighborhood = chosen, now = clock.now()) }
            chosen?.let { load(it.id) }
        }
    }

    fun select(neighborhood: NeighborhoodRef) {
        myNeighborhood.set(neighborhood)
        _state.update { it.copy(neighborhood = neighborhood, calendar = null, offlineSavedAt = null, error = null) }
        load(neighborhood.id)
    }

    fun refresh() {
        _state.value.neighborhood?.let { load(it.id) }
    }

    private fun load(neighborhoodId: String) {
        loadJob?.cancel()
        _state.update { it.copy(isLoading = true, error = null) }
        loadJob = viewModelScope.launch {
            val result = repository.calendar(neighborhoodId)
            val now = clock.now()
            val calendar = result.value?.let { runCatching { WasteRules.upcoming(it, KestelTime.date(now)) }.getOrNull() }
            _state.update {
                if (calendar == null) {
                    it.copy(isLoading = false, now = now, calendar = null, error = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(
                        isLoading = false,
                        now = now,
                        calendar = calendar,
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
            }
        }
    }
}
