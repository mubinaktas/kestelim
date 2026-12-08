package app.kestelim.feature.announcement

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.localinfo.AnnouncementDto
import app.kestelim.data.localinfo.LocalInfoRepository
import app.kestelim.data.remote.ApiError
import app.kestelim.ui.state.CachedContentViewModel
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AnnouncementsUiState(
    val isLoading: Boolean = true,
    val items: List<Announcement>? = null,
    val total: Int = 0,
    val isLoadingMore: Boolean = false,
    val loadMoreError: ApiError? = null,
    val now: Instant? = null,
    val offlineSavedAt: Instant? = null,
    val error: ApiError? = null,
) {
    /** Paging is online only; the offline copy is the first page. */
    val canLoadMore: Boolean get() = offlineSavedAt == null && items != null && items.size < total && !isLoadingMore
}

class AnnouncementsViewModel(
    private val repository: LocalInfoRepository,
    private val clock: Clock,
    private val neighborhoodId: String? = null,
) : ViewModel() {

    private val _state = MutableStateFlow(AnnouncementsUiState())
    val state: StateFlow<AnnouncementsUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _state.update { it.copy(isLoading = true, error = null, loadMoreError = null) }
        viewModelScope.launch {
            val result = repository.announcements(neighborhoodId, offset = 0)
            val now = clock.now()
            val page = result.value
            val items = page?.let { runCatching { mapActive(it.items, now) }.getOrNull() }
            _state.update {
                if (items == null) {
                    it.copy(isLoading = false, now = now, error = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(
                        isLoading = false,
                        items = items,
                        total = page.total,
                        now = now,
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
            }
        }
    }

    fun loadMore() {
        val current = _state.value
        if (!current.canLoadMore) return
        _state.update { it.copy(isLoadingMore = true, loadMoreError = null) }
        viewModelScope.launch {
            val result = repository.announcements(neighborhoodId, offset = current.items.orEmpty().size)
            val more = result.value?.let { page -> runCatching { mapActive(page.items, clock.now()) }.getOrNull() }
            _state.update { s ->
                if (more == null) {
                    s.copy(isLoadingMore = false, loadMoreError = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    val known = s.items.orEmpty().map { it.id }.toSet()
                    s.copy(
                        isLoadingMore = false,
                        items = s.items.orEmpty() + more.filterNot { it.id in known },
                        total = result.value.total,
                    )
                }
            }
        }
    }

    private fun mapActive(items: List<AnnouncementDto>, now: Instant) = items.map { it.toDomain() }.filter { it.isActiveAt(now) }
}

class AnnouncementDetailViewModel(repository: LocalInfoRepository, clock: Clock, id: String) :
    CachedContentViewModel<AnnouncementDto, Announcement>(
        clock = clock,
        load = { repository.announcement(id) },
        map = { it.toDomain() },
    )
