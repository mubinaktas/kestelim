package app.kestelim.feature.event

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.event.EventRepository
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.ui.state.CachedContentViewModel
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** Upcoming and ongoing events, soonest first; ended ones drop out even from the offline copy. */
class EventsViewModel(repository: EventRepository, clock: Clock) :
    CachedContentViewModel<app.kestelim.data.event.EventPageDto, List<Event>>(
        clock = clock,
        load = { repository.events() },
        map = { page ->
            val now = clock.now()
            page.items.map { it.toDomain() }
                .filter { it.statusAt(now) != EventStatus.ENDED }
                .sortedBy { it.startsAt }
        },
    )

class EventDetailViewModel(repository: EventRepository, clock: Clock, id: String) :
    CachedContentViewModel<app.kestelim.data.event.EventDto, Event>(
        clock = clock,
        load = { repository.event(id) },
        map = { it.toDomain() },
    )

data class ReminderUiState(
    val loggedIn: Boolean = false,
    val isLoading: Boolean = false,
    /** The citizen's current reminder for this event, if any. */
    val current: ReminderOption? = null,
    val remindAt: Instant? = null,
    val isSaving: Boolean = false,
    val error: ApiError? = null,
)

/** "Hatırlat" (CLAUDE.md §6.7): needs a session; the server sends the push at the chosen time. */
class EventReminderViewModel(
    private val tokenStore: TokenStore,
    private val repository: EventRepository,
    private val eventId: String,
) : ViewModel() {
    private val _state = MutableStateFlow(ReminderUiState())
    val state: StateFlow<ReminderUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                _state.value = ReminderUiState(loggedIn = loggedIn)
                if (loggedIn) load()
            }
        }
    }

    private suspend fun load() {
        _state.update { it.copy(isLoading = true, error = null) }
        when (val r = repository.myReminders()) {
            is ApiResult.Success -> {
                val mine = r.value.firstOrNull { it.eventId == eventId }
                _state.update {
                    it.copy(
                        isLoading = false,
                        current = mine?.let { m -> ReminderOption.from(m.minutesBefore) },
                        remindAt = mine?.let { m -> runCatching { Instant.parse(m.remindAt) }.getOrNull() },
                    )
                }
            }
            is ApiResult.Failure -> _state.update { it.copy(isLoading = false, error = r.error) }
        }
    }

    fun choose(option: ReminderOption) {
        if (_state.value.isSaving || _state.value.current == option) return
        _state.update { it.copy(isSaving = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.setReminder(eventId, option.minutesBefore)) {
                is ApiResult.Success -> _state.update {
                    it.copy(
                        isSaving = false,
                        current = ReminderOption.from(r.value.minutesBefore),
                        remindAt = runCatching { Instant.parse(r.value.remindAt) }.getOrNull(),
                    )
                }
                is ApiResult.Failure -> _state.update { it.copy(isSaving = false, error = r.error) }
            }
        }
    }

    fun remove() {
        if (_state.value.isSaving || _state.value.current == null) return
        _state.update { it.copy(isSaving = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.removeReminder(eventId)) {
                is ApiResult.Success -> _state.update { it.copy(isSaving = false, current = null, remindAt = null) }
                is ApiResult.Failure -> _state.update { it.copy(isSaving = false, error = r.error) }
            }
        }
    }
}
