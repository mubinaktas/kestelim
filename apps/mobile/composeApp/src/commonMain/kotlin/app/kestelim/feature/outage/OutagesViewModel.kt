package app.kestelim.feature.outage

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.outage.OutageDto
import app.kestelim.data.outage.OutageRepository
import app.kestelim.data.remote.ApiError
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.ui.state.CachedContentViewModel
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class OutagesUiState(
    /** "Mahallem" when set; then only district-wide outages and those of this neighbourhood. */
    val neighborhood: NeighborhoodRef? = null,
    /** The citizen chose to see every neighbourhood. */
    val showAll: Boolean = false,
    val options: List<NeighborhoodRef> = emptyList(),
    val isLoading: Boolean = true,
    val items: List<Outage>? = null,
    val now: Instant? = null,
    val offlineSavedAt: Instant? = null,
    val error: ApiError? = null,
)

/** Kesintiler (CLAUDE.md §6.7, K-132). */
class OutagesViewModel(
    private val repository: OutageRepository,
    private val myNeighborhood: MyNeighborhood,
    private val loadNeighborhoods: suspend () -> CachedResult<List<NeighborhoodDto>>,
    private val clock: Clock,
) : ViewModel() {
    private val _state = MutableStateFlow(OutagesUiState(neighborhood = myNeighborhood.state.value))
    val state: StateFlow<OutagesUiState> = _state.asStateFlow()
    private var job: Job? = null

    init {
        viewModelScope.launch {
            val options = loadNeighborhoods().value.orEmpty().map { NeighborhoodRef(it.id, it.name) }
            _state.update { it.copy(options = options) }
        }
        refresh()
    }

    /** Changes Mahallem for every screen (K-131) and shows that neighbourhood. */
    fun selectNeighborhood(neighborhood: NeighborhoodRef) {
        myNeighborhood.set(neighborhood)
        _state.update { it.copy(neighborhood = neighborhood, showAll = false, items = null, offlineSavedAt = null) }
        refresh()
    }

    fun setShowAll(all: Boolean) {
        if (_state.value.showAll == all) return
        _state.update { it.copy(showAll = all, items = null, offlineSavedAt = null) }
        refresh()
    }

    fun refresh() {
        job?.cancel()
        _state.update { it.copy(isLoading = true, error = null) }
        val s = _state.value
        val neighborhoodId = if (s.showAll) null else s.neighborhood?.id
        job = viewModelScope.launch {
            val result = repository.outages(neighborhoodId)
            val now = clock.now()
            val items = result.value?.items?.mapNotNull { runCatching { it.toDomain() }.getOrNull() }
            _state.update {
                if (items == null) {
                    it.copy(isLoading = false, now = now, error = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(
                        isLoading = false,
                        now = now,
                        items = OutageRules.sorted(items, now),
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
            }
        }
    }
}

class OutageDetailViewModel(repository: OutageRepository, clock: Clock, id: String) :
    CachedContentViewModel<OutageDto, Outage>(clock = clock, load = { repository.outage(id) }, map = { it.toDomain() })
