package app.kestelim.feature.library

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.time.KestelTime
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.library.AvailableResourceDto
import app.kestelim.data.library.LibraryRepository
import app.kestelim.data.library.LibraryReservationDto
import app.kestelim.data.library.LibraryUnit
import app.kestelim.data.library.OccupancyDto
import app.kestelim.data.library.ReserveBody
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

data class LibraryUiState(
    val isLoading: Boolean = true,
    val loadError: ApiError? = null,
    val libraries: List<LibraryUnit> = emptyList(),
    val unit: LibraryUnit? = null,
    val occupancy: OccupancyDto? = null,
    val now: Instant? = null,
    val days: List<LocalDate> = emptyList(),
    val date: LocalDate? = null,
    val startMinute: Int? = null,
    val durationMinutes: Int = LibraryTimes.DURATIONS[1],
    val isLoadingMap: Boolean = false,
    val mapError: ApiError? = null,
    val resources: List<AvailableResourceDto>? = null,
    /** Null = "bana en uygun masa" (the server chooses). */
    val selectedId: String? = null,
    val needsPower: Boolean = false,
    val isReserving: Boolean = false,
    val problem: LibraryProblem? = null,
    val problemError: ApiError? = null,
    val booked: LibraryReservationDto? = null,
    val loggedIn: Boolean = false,
    val mine: List<LibraryReservationDto> = emptyList(),
    val releasingId: String? = null,
) {
    /** Door check-in hint for one of [mine] at [now] (K-069). */
    fun checkInPhase(r: LibraryReservationDto): CheckInPhase? {
        val at = now ?: return null
        val starts = runCatching { Instant.parse(r.startsAt) }.getOrNull() ?: return null
        val checkedIn = r.checkedInAt?.let { runCatching { Instant.parse(it) }.getOrNull() }
        return CheckInPhase.of(ReservationStatus.from(r.status), starts, checkedIn, at)
    }

    /** While a scan is due (or just missed) the list is refreshed so the card follows the desk. */
    val needsLiveRefresh: Boolean
        get() = mine.any { checkInPhase(it).let { p -> p is CheckInPhase.Open || p == CheckInPhase.Missed } }

    val startOptions: List<Int> get() = date?.let { d -> now?.let { LibraryTimes.startMinutes(d, it) } }.orEmpty()
    val durationOptions: List<Int> get() = startMinute?.let(LibraryTimes::durationsFrom).orEmpty()
    val endMinute: Int? get() = startMinute?.let { it + durationMinutes }
    val freeCount: Int get() = resources?.count { it.free } ?: 0
}

/** Library desk/room booking with the seat map (CLAUDE.md §6.3.1). */
@OptIn(ExperimentalUuidApi::class)
class LibraryViewModel(
    tokenStore: TokenStore,
    private val repository: LibraryRepository,
    private val clock: Clock = Clock.System,
    private val newKey: () -> String = { Uuid.random().toString() },
) : ViewModel() {

    private val _state = MutableStateFlow(LibraryUiState())
    val state: StateFlow<LibraryUiState> = _state.asStateFlow()

    /** Same key for retries of the same choice; a new choice is a new reservation. */
    private var key: String? = null

    init {
        load()
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                _state.update { it.copy(loggedIn = loggedIn, mine = if (loggedIn) it.mine else emptyList()) }
                if (loggedIn) refreshMine()
            }
        }
    }

    fun load() {
        _state.update { it.copy(isLoading = true, loadError = null) }
        viewModelScope.launch {
            when (val r = repository.libraries()) {
                is ApiResult.Success -> {
                    val now = clock.now()
                    val days = LibraryTimes.days(KestelTime.date(now))
                    _state.update { it.copy(isLoading = false, libraries = r.value, now = now, days = days) }
                    r.value.firstOrNull()?.let(::selectUnit)
                }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, loadError = r.error) }
            }
        }
    }

    fun selectUnit(unit: LibraryUnit) {
        _state.update { it.copy(unit = unit, occupancy = null, resources = null, selectedId = null) }
        viewModelScope.launch {
            (repository.occupancy(unit.id) as? ApiResult.Success)?.let { r -> _state.update { it.copy(occupancy = r.value) } }
        }
        val first = _state.value.days.firstOrNull() ?: return
        selectDate(first)
    }

    fun selectDate(date: LocalDate) {
        _state.update { it.copy(date = date, now = clock.now()) }
        val start = _state.value.startOptions.firstOrNull()
        _state.update { it.copy(startMinute = start) }
        fixDurationAndReload()
    }

    fun selectStart(minute: Int) {
        _state.update { it.copy(startMinute = minute) }
        fixDurationAndReload()
    }

    fun selectDuration(minutes: Int) {
        _state.update { it.copy(durationMinutes = minutes) }
        reloadMap()
    }

    fun select(resourceId: String?) {
        val free = resourceId == null || _state.value.resources?.any { it.id == resourceId && it.free } == true
        if (!free) return
        key = null
        _state.update { it.copy(selectedId = resourceId, problem = null) }
    }

    fun setNeedsPower(on: Boolean) = _state.update { it.copy(needsPower = on) }

    fun reserve() {
        val s = _state.value
        val unit = s.unit ?: return
        val date = s.date ?: return
        val start = s.startMinute ?: return
        if (s.isReserving) return
        val k = key ?: newKey().also { key = it }
        val body = ReserveBody(
            unitId = unit.id,
            resourceId = s.selectedId,
            date = date.toString(),
            startMinute = start,
            endMinute = start + s.durationMinutes,
            features = if (s.selectedId == null && s.needsPower) listOf(POWER) else null,
        )
        _state.update { it.copy(isReserving = true, problem = null, problemError = null) }
        viewModelScope.launch {
            when (val r = repository.reserve(body, k)) {
                is ApiResult.Success -> {
                    key = null
                    _state.update { it.copy(isReserving = false, booked = r.value) }
                    refreshMine()
                    reloadMap()
                }
                is ApiResult.Failure -> {
                    val problem = if (r.error.kind == ApiError.Kind.SERVER) LibraryProblem.from(r.error.code) else LibraryProblem.OTHER
                    if (problem == LibraryProblem.TAKEN) key = null
                    _state.update { it.copy(isReserving = false, problem = problem, problemError = r.error) }
                    if (problem == LibraryProblem.TAKEN) reloadMap()
                }
            }
        }
    }

    fun dismissBooked() = _state.update { it.copy(booked = null, selectedId = null) }

    fun release(id: String) {
        if (_state.value.releasingId != null) return
        _state.update { it.copy(releasingId = id) }
        viewModelScope.launch {
            repository.release(id)
            _state.update { it.copy(releasingId = null) }
            refreshMine()
            reloadMap()
        }
    }

    /** Called by the screen every [TICK_MS]: moves the check-in hints on and follows the desk's scan. */
    fun tick() {
        _state.update { it.copy(now = clock.now()) }
        if (_state.value.needsLiveRefresh) refreshMine()
    }

    fun refreshMine() {
        if (!_state.value.loggedIn) return
        viewModelScope.launch {
            (repository.mine() as? ApiResult.Success)?.let { r -> _state.update { it.copy(mine = r.value) } }
        }
    }

    private fun fixDurationAndReload() {
        val options = _state.value.durationOptions
        if (options.isNotEmpty() && _state.value.durationMinutes !in options) _state.update { it.copy(durationMinutes = options.last()) }
        reloadMap()
    }

    private fun reloadMap() {
        val s = _state.value
        val unit = s.unit ?: return
        val date = s.date ?: return
        val start = s.startMinute
        if (start == null) {
            _state.update { it.copy(resources = emptyList(), selectedId = null) }
            return
        }
        key = null
        _state.update { it.copy(isLoadingMap = true, mapError = null) }
        viewModelScope.launch {
            when (val r = repository.availability(unit.id, date.toString(), start, start + s.durationMinutes)) {
                is ApiResult.Success -> _state.update { st ->
                    val keep = st.selectedId?.takeIf { id -> r.value.resources.any { it.id == id && it.free } }
                    st.copy(isLoadingMap = false, resources = r.value.resources, selectedId = keep)
                }
                is ApiResult.Failure -> _state.update { it.copy(isLoadingMap = false, mapError = r.error) }
            }
        }
    }

    companion object {
        /** Feature tag for a desk with a power socket (server's resource features). */
        const val POWER = "POWER"

        /** Check-in hints move on and a desk scan shows up within half a minute. */
        const val TICK_MS = 30_000L
    }
}
