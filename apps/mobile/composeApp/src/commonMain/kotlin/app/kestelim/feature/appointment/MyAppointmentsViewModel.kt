package app.kestelim.feature.appointment

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.appointment.AppointmentRepository
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MyAppointmentsUiState(
    val loggedIn: Boolean = false,
    val showPast: Boolean = false,
    val isLoading: Boolean = false,
    val items: List<Appointment>? = null,
    val error: ApiError? = null,
    val now: Instant? = null,
)

class MyAppointmentsViewModel(
    tokenStore: TokenStore,
    private val repository: AppointmentRepository,
    private val clock: Clock = Clock.System,
) : ViewModel() {

    private val _state = MutableStateFlow(MyAppointmentsUiState())
    val state: StateFlow<MyAppointmentsUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                _state.update { MyAppointmentsUiState(loggedIn = loggedIn, showPast = it.showPast) }
                if (loggedIn) refresh()
            }
        }
    }

    fun showPast(past: Boolean) {
        if (_state.value.showPast == past) return
        _state.update { it.copy(showPast = past, items = null) }
        refresh()
    }

    /** Also called when the tab is shown again, e.g. after booking or cancelling. */
    fun refresh() {
        if (!_state.value.loggedIn) return
        val past = _state.value.showPast
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val result = repository.mine(upcoming = !past)
            if (_state.value.showPast != past) return@launch // the user switched tabs meanwhile
            val items = (result as? ApiResult.Success)?.value?.let { list ->
                runCatching { list.map { it.toDomain() } }.getOrNull()
            }
            _state.update {
                when {
                    items != null -> it.copy(
                        isLoading = false,
                        items = if (past) items.sortedByDescending { a -> a.startsAt } else items.sortedBy { a -> a.startsAt },
                        now = clock.now(),
                    )
                    result is ApiResult.Failure -> it.copy(isLoading = false, error = result.error)
                    else -> it.copy(isLoading = false, error = ApiError(ApiError.Kind.UNKNOWN))
                }
            }
        }
    }
}

/** Why cancelling failed (docs/API.md error codes). */
enum class CancelProblem {
    /** CANCEL_TOO_LATE: the deadline passed; call the unit. */
    TOO_LATE,

    /** APPOINTMENT_NOT_ACTIVE: already cancelled or completed; the screen reloads. */
    NOT_ACTIVE,
    OTHER;

    companion object {
        fun from(error: ApiError): CancelProblem = when (error.code) {
            "CANCEL_TOO_LATE" -> TOO_LATE
            "APPOINTMENT_NOT_ACTIVE" -> NOT_ACTIVE
            else -> OTHER
        }
    }
}

data class AppointmentDetailUiState(
    val isLoading: Boolean = true,
    val appointment: Appointment? = null,
    val error: ApiError? = null,
    val now: Instant? = null,
    val confirmCancel: Boolean = false,
    val isCancelling: Boolean = false,
    val cancelProblem: CancelProblem? = null,
    val cancelError: ApiError? = null,
    val cancelled: Boolean = false,
)

class AppointmentDetailViewModel(
    private val repository: AppointmentRepository,
    private val id: String,
    private val clock: Clock = Clock.System,
) : ViewModel() {

    private val _state = MutableStateFlow(AppointmentDetailUiState())
    val state: StateFlow<AppointmentDetailUiState> = _state.asStateFlow()

    init {
        load()
    }

    fun load() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val result = repository.appointment(id)
            val appointment = (result as? ApiResult.Success)?.value?.let { runCatching { it.toDomain() }.getOrNull() }
            _state.update {
                if (appointment != null) {
                    it.copy(isLoading = false, appointment = appointment, now = clock.now())
                } else {
                    it.copy(isLoading = false, error = (result as? ApiResult.Failure)?.error ?: ApiError(ApiError.Kind.UNKNOWN))
                }
            }
        }
    }

    fun askCancel() = _state.update { it.copy(confirmCancel = true, cancelProblem = null, cancelError = null) }

    fun dismissCancel() = _state.update { it.copy(confirmCancel = false) }

    fun confirmCancel() {
        if (_state.value.isCancelling) return
        _state.update { it.copy(isCancelling = true, cancelProblem = null, cancelError = null) }
        viewModelScope.launch {
            when (val r = repository.cancel(id)) {
                is ApiResult.Success -> {
                    val updated = runCatching { r.value.toDomain() }.getOrNull()
                    _state.update {
                        it.copy(
                            isCancelling = false,
                            confirmCancel = false,
                            cancelled = true,
                            appointment = updated ?: it.appointment,
                            now = clock.now(),
                        )
                    }
                }
                is ApiResult.Failure -> {
                    val problem = CancelProblem.from(r.error)
                    _state.update {
                        it.copy(isCancelling = false, confirmCancel = false, cancelProblem = problem, cancelError = r.error)
                    }
                    if (problem == CancelProblem.NOT_ACTIVE) load()
                }
            }
        }
    }
}
