package app.kestelim.feature.market

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.time.KestelTime
import app.kestelim.data.market.MarketRepository
import app.kestelim.data.remote.ApiError
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MarketUiState(
    val isLoading: Boolean = true,
    val configured: Boolean = true,
    val today: ScheduleDay? = null,
    /** Days after today, within the loaded week. */
    val laterDays: List<ScheduleDay> = emptyList(),
    val now: Instant? = null,
    val offlineSavedAt: Instant? = null,
    val error: ApiError? = null,
    val week: MarketWeek? = null,
) {
    val hasContent: Boolean get() = week != null
}

class MarketViewModel(
    private val repository: MarketRepository,
    private val clock: Clock = Clock.System,
) : ViewModel() {

    private val _state = MutableStateFlow(MarketUiState())
    val state: StateFlow<MarketUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val result = repository.week()
            val week = result.value?.let { runCatching { it.toDomain() }.getOrNull() }
            if (week == null) {
                _state.update { it.copy(isLoading = false, error = result.error ?: ApiError(ApiError.Kind.UNKNOWN)) }
            } else {
                _state.update {
                    it.copy(
                        isLoading = false,
                        week = week,
                        configured = week.configured,
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
                recompute()
            }
        }
    }

    /** Called every minute by the screen: "open now" and the day change at midnight. */
    fun tick() = recompute()

    private fun recompute() {
        val now = clock.now()
        val today = KestelTime.date(now)
        _state.update { s ->
            val week = s.week ?: return@update s.copy(now = now)
            s.copy(
                now = now,
                today = MarketRules.today(week, today),
                laterDays = MarketRules.upcoming(week, today).filter { it.date != today },
            )
        }
    }
}
