package app.kestelim.feature.appointment

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.time.KestelTime
import app.kestelim.data.appointment.AppointmentDto
import app.kestelim.data.appointment.AppointmentRepository
import app.kestelim.data.appointment.ServiceDto
import app.kestelim.data.appointment.UnitDto
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import kotlin.time.Clock
import kotlin.time.Instant
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate

/** Unit → service (documents shown) → day → time → confirm → code (CLAUDE.md §6.3, ≤ 5 taps). */
enum class BookingStep { UNIT, SERVICE, DAY, TIME, CONFIRM, DONE }

data class BookingUiState(
    val step: BookingStep = BookingStep.UNIT,
    val isLoading: Boolean = false,
    /** Loading failed for the current step; the screen offers "Tekrar dene". */
    val loadError: ApiError? = null,
    val units: List<UnitDto> = emptyList(),
    val unit: UnitDto? = null,
    val services: List<ServiceDto> = emptyList(),
    val service: ServiceDto? = null,
    val days: List<BookingDay> = emptyList(),
    val date: LocalDate? = null,
    val slot: Slot? = null,
    val note: String = "",
    val isBooking: Boolean = false,
    val problem: BookingProblem? = null,
    val problemError: ApiError? = null,
    val booked: AppointmentDto? = null,
    val now: Instant? = null,
) {
    val daySlots: List<Slot> get() = days.firstOrNull { it.date == date }?.slots.orEmpty()
}

@OptIn(ExperimentalUuidApi::class)
class BookingViewModel(
    private val repository: AppointmentRepository,
    private val clock: Clock = Clock.System,
    private val newIdempotencyKey: () -> String = { Uuid.random().toString() },
) : ViewModel() {

    private val _state = MutableStateFlow(BookingUiState())
    val state: StateFlow<BookingUiState> = _state.asStateFlow()

    /** Kept for every retry of the same slot, so a double tap or a lost answer never books twice. */
    private var idempotencyKey: String? = null

    init {
        loadUnits()
    }

    fun retry() = when (_state.value.step) {
        BookingStep.UNIT -> loadUnits()
        BookingStep.SERVICE -> _state.value.unit?.let(::selectUnit)
        BookingStep.DAY, BookingStep.TIME -> loadSlots()
        else -> Unit
    }

    fun selectUnit(unit: UnitDto) {
        _state.update { it.copy(step = BookingStep.SERVICE, unit = unit, services = emptyList(), service = null, isLoading = true, loadError = null) }
        viewModelScope.launch {
            when (val r = repository.services(unit.id)) {
                is ApiResult.Success -> _state.update { it.copy(isLoading = false, services = r.value) }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, loadError = r.error) }
            }
        }
    }

    /** Shows the service's required documents with the days (CLAUDE.md §6.3, §17 "belge kontrol listesi"). */
    fun selectService(service: ServiceDto) {
        _state.update { it.copy(step = BookingStep.DAY, service = service, date = null, slot = null) }
        loadSlots()
    }

    fun selectDay(date: LocalDate) {
        val day = _state.value.days.firstOrNull { it.date == date } ?: return
        if (day.status != DayStatus.OPEN) return
        _state.update { it.copy(step = BookingStep.TIME, date = date, slot = null) }
    }

    fun selectSlot(slot: Slot) {
        if (!slot.isBookableAt(clock.now())) return
        if (_state.value.slot?.id != slot.id) idempotencyKey = null
        _state.update { it.copy(step = BookingStep.CONFIRM, slot = slot, problem = null, problemError = null) }
    }

    fun onNoteChange(value: String) = _state.update { it.copy(note = value.take(NOTE_MAX)) }

    fun confirm() {
        val s = _state.value
        val slot = s.slot ?: return
        if (s.isBooking || s.step != BookingStep.CONFIRM) return
        val key = idempotencyKey ?: newIdempotencyKey().also { idempotencyKey = it }
        _state.update { it.copy(isBooking = true, problem = null, problemError = null) }
        viewModelScope.launch {
            when (val r = repository.book(slot.id, s.note.trim().ifEmpty { null }, key)) {
                is ApiResult.Success -> {
                    idempotencyKey = null
                    _state.update { it.copy(isBooking = false, step = BookingStep.DONE, booked = r.value) }
                }
                is ApiResult.Failure -> {
                    val problem = if (r.error.kind == ApiError.Kind.SERVER) BookingProblem.from(r.error.code) else BookingProblem.OTHER
                    _state.update { it.copy(isBooking = false, problem = problem, problemError = r.error) }
                    // The slot is gone: a new attempt is a new booking, and the times must be refreshed.
                    if (problem == BookingProblem.SLOT_TAKEN) {
                        idempotencyKey = null
                        _state.update { it.copy(step = BookingStep.TIME, slot = null) }
                        loadSlots(keepProblem = true)
                    }
                }
            }
        }
    }

    /** One step back; returns false on the first step so the screen can leave the flow. */
    fun back(): Boolean {
        val s = _state.value
        val previous = when (s.step) {
            BookingStep.UNIT, BookingStep.DONE -> return false
            BookingStep.SERVICE -> BookingStep.UNIT
            BookingStep.DAY -> BookingStep.SERVICE
            BookingStep.TIME -> BookingStep.DAY
            BookingStep.CONFIRM -> BookingStep.TIME
        }
        _state.update { it.copy(step = previous, loadError = null, problem = null, problemError = null) }
        return true
    }

    private fun loadUnits() {
        _state.update { it.copy(isLoading = true, loadError = null) }
        viewModelScope.launch {
            when (val r = repository.units()) {
                is ApiResult.Success -> _state.update { it.copy(isLoading = false, units = r.value) }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, loadError = r.error) }
            }
        }
    }

    private fun loadSlots(keepProblem: Boolean = false) {
        val service = _state.value.service ?: return
        val now = clock.now()
        val (from, to) = SlotRules.range(KestelTime.date(now), service.bookAheadDays)
        _state.update {
            it.copy(isLoading = true, loadError = null, problem = if (keepProblem) it.problem else null, now = now)
        }
        viewModelScope.launch {
            when (val r = repository.slots(service.id, from.toString(), to.toString())) {
                is ApiResult.Success -> {
                    val slots = runCatching { r.value.map { it.toDomain() } }.getOrNull()
                    if (slots == null) {
                        _state.update { it.copy(isLoading = false, loadError = ApiError(ApiError.Kind.UNKNOWN)) }
                    } else {
                        _state.update { it.copy(isLoading = false, days = SlotRules.days(slots, from, to, now)) }
                    }
                }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, loadError = r.error) }
            }
        }
    }

    companion object {
        const val NOTE_MAX = 500
    }
}
