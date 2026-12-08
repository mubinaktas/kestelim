package app.kestelim.feature.complaint

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.complaint.ComplaintDetailDto
import app.kestelim.data.complaint.ComplaintDto
import app.kestelim.data.complaint.ComplaintRepository
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.resources.Res
import app.kestelim.resources.cstatus_assigned
import app.kestelim.resources.cstatus_closed
import app.kestelim.resources.cstatus_in_progress
import app.kestelim.resources.cstatus_received
import app.kestelim.resources.cstatus_rejected
import app.kestelim.resources.cstatus_reopened
import app.kestelim.resources.cstatus_resolved
import app.kestelim.resources.cstatus_triaged
import app.kestelim.ui.components.StatusTone
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.StringResource

/** RECEIVED → TRIAGED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED (+ REJECTED, REOPENED), CLAUDE.md §4. */
enum class ComplaintStatus(val label: StringResource, val tone: StatusTone) {
    RECEIVED(Res.string.cstatus_received, StatusTone.INFO),
    TRIAGED(Res.string.cstatus_triaged, StatusTone.INFO),
    ASSIGNED(Res.string.cstatus_assigned, StatusTone.INFO),
    IN_PROGRESS(Res.string.cstatus_in_progress, StatusTone.WARNING),
    RESOLVED(Res.string.cstatus_resolved, StatusTone.SUCCESS),
    CLOSED(Res.string.cstatus_closed, StatusTone.NEUTRAL),
    REJECTED(Res.string.cstatus_rejected, StatusTone.ERROR),
    REOPENED(Res.string.cstatus_reopened, StatusTone.WARNING),
    ;

    companion object {
        fun from(value: String?): ComplaintStatus? = entries.firstOrNull { it.name == value }
    }
}

object ComplaintLimits {
    val COMMENT = 2..2000
    val REOPEN_REASON = 5..1000
    const val RATE_NOTE_MAX = 1000
    val SCORE = 1..5
}

data class MyComplaintsUiState(
    val loggedIn: Boolean = false,
    val isLoading: Boolean = false,
    val items: List<ComplaintDto>? = null,
    val total: Int = 0,
    val page: Int = 0,
    val error: ApiError? = null,
) {
    val canLoadMore: Boolean get() = items != null && items.size < total && !isLoading
}

class MyComplaintsViewModel(tokenStore: TokenStore, private val repository: ComplaintRepository) : ViewModel() {
    private val _state = MutableStateFlow(MyComplaintsUiState())
    val state: StateFlow<MyComplaintsUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                _state.value = MyComplaintsUiState(loggedIn = loggedIn)
                if (loggedIn) refresh()
            }
        }
    }

    fun refresh() = load(page = 1)

    fun loadMore() {
        if (_state.value.canLoadMore) load(_state.value.page + 1)
    }

    private fun load(page: Int) {
        if (!_state.value.loggedIn) return
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.mine(page)) {
                is ApiResult.Success -> _state.update {
                    val known = if (page == 1) emptyList() else it.items.orEmpty()
                    val ids = known.map { c -> c.id }.toSet()
                    it.copy(isLoading = false, items = known + r.value.items.filterNot { c -> c.id in ids }, total = r.value.total, page = page)
                }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, error = r.error) }
            }
        }
    }
}

enum class TrackingAction { COMMENT, RATE, REOPEN }

/** Why an action was refused (docs/API.md). */
enum class TrackingProblem {
    STATE_CHANGED, REOPEN_EXPIRED, REOPEN_LIMIT, OTHER;

    companion object {
        fun from(error: ApiError): TrackingProblem = when (error.code) {
            "COMPLAINT_STATE_INVALID" -> STATE_CHANGED
            "COMPLAINT_REOPEN_EXPIRED" -> REOPEN_EXPIRED
            "COMPLAINT_REOPEN_LIMIT" -> REOPEN_LIMIT
            else -> OTHER
        }
    }
}

data class ComplaintDetailUiState(
    val isLoading: Boolean = true,
    val detail: ComplaintDetailDto? = null,
    val error: ApiError? = null,
    val commentText: String = "",
    val score: Int = 0,
    val rateNote: String = "",
    val reopenReason: String = "",
    val sending: TrackingAction? = null,
    val done: TrackingAction? = null,
    val problem: TrackingProblem? = null,
    val problemError: ApiError? = null,
) {
    val status: ComplaintStatus? get() = ComplaintStatus.from(detail?.complaint?.status)
    val canSendComment: Boolean get() = sending == null && commentText.trim().length in ComplaintLimits.COMMENT
    val canRate: Boolean get() = sending == null && score in ComplaintLimits.SCORE
    val canReopen: Boolean get() = sending == null && reopenReason.trim().length in ComplaintLimits.REOPEN_REASON
}

/** Tracking screen (CLAUDE.md §6.4): timeline, add information, rate 1–5, "not solved, reopen". */
class ComplaintDetailViewModel(private val repository: ComplaintRepository, private val trackingNo: String) : ViewModel() {
    private val _state = MutableStateFlow(ComplaintDetailUiState())
    val state: StateFlow<ComplaintDetailUiState> = _state.asStateFlow()

    init {
        load()
    }

    fun load() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val r = repository.detail(trackingNo)) {
                is ApiResult.Success -> _state.update { it.copy(isLoading = false, detail = r.value) }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, error = r.error) }
            }
        }
    }

    fun onComment(v: String) = _state.update { it.copy(commentText = v.take(ComplaintLimits.COMMENT.last), done = null) }
    fun onScore(v: Int) = _state.update { it.copy(score = v.coerceIn(0, ComplaintLimits.SCORE.last), done = null) }
    fun onRateNote(v: String) = _state.update { it.copy(rateNote = v.take(ComplaintLimits.RATE_NOTE_MAX)) }
    fun onReopenReason(v: String) = _state.update { it.copy(reopenReason = v.take(ComplaintLimits.REOPEN_REASON.last), done = null) }

    fun sendComment() {
        val s = _state.value
        if (!s.canSendComment) return
        run(TrackingAction.COMMENT) { id -> repository.comment(id, s.commentText) }
    }

    fun rate() {
        val s = _state.value
        if (!s.canRate || s.detail?.actions?.canRate != true) return
        run(TrackingAction.RATE) { id -> repository.rate(id, s.score, s.rateNote) }
    }

    fun reopen() {
        val s = _state.value
        if (!s.canReopen || s.detail?.actions?.canReopen != true) return
        run(TrackingAction.REOPEN) { id -> repository.reopen(id, s.reopenReason) }
    }

    private fun run(action: TrackingAction, call: suspend (String) -> ApiResult<ComplaintDetailDto>) {
        val id = _state.value.detail?.complaint?.id ?: return
        _state.update { it.copy(sending = action, problem = null, problemError = null, done = null) }
        viewModelScope.launch {
            when (val r = call(id)) {
                is ApiResult.Success -> _state.update {
                    it.copy(
                        sending = null,
                        done = action,
                        detail = r.value,
                        commentText = if (action == TrackingAction.COMMENT) "" else it.commentText,
                        reopenReason = if (action == TrackingAction.REOPEN) "" else it.reopenReason,
                    )
                }
                is ApiResult.Failure -> {
                    val problem = TrackingProblem.from(r.error)
                    _state.update { it.copy(sending = null, problem = problem, problemError = r.error) }
                    // Someone (e.g. the unit) changed it meanwhile: show the current state.
                    if (problem == TrackingProblem.STATE_CHANGED) load()
                }
            }
        }
    }
}
