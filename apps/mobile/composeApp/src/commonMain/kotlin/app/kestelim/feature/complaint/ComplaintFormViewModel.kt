package app.kestelim.feature.complaint

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.complaint.CategoryDto
import app.kestelim.data.complaint.ComplaintRepository
import app.kestelim.data.complaint.CreateComplaintBody
import app.kestelim.data.complaint.SubmitOutcome
import app.kestelim.data.remote.ApiError
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class ComplaintKind { COMPLAINT, REQUEST, SUGGESTION }

object ComplaintRules {
    val TITLE = 5..120
    val DESCRIPTION = 10..2000
    const val ADDRESS_MAX = 300

    fun titleOk(text: String) = text.trim().length in TITLE
    fun descriptionOk(text: String) = text.trim().length in DESCRIPTION
}

/** Why the server refused a complaint (docs/API.md). */
enum class ComplaintProblem {
    REDIRECTED, RATE_LIMITED, CATEGORY_INVALID, LOGIN, KVKK, OUTBOX_FULL, OTHER;

    companion object {
        fun from(error: ApiError): ComplaintProblem = when (error.code) {
            "COMPLAINT_CATEGORY_REDIRECTED" -> REDIRECTED
            "COMPLAINT_RATE_LIMITED" -> RATE_LIMITED
            "COMPLAINT_CATEGORY_INVALID" -> CATEGORY_INVALID
            "KVKK_CONSENT_REQUIRED" -> KVKK
            ApiError.UNAUTHENTICATED -> LOGIN
            else -> OTHER
        }
    }
}

data class ComplaintFormUiState(
    val isLoading: Boolean = true,
    val loadError: ApiError? = null,
    /** From the API; the built-in 112 box is shown regardless (K-024). */
    val emergencyNotice: String? = null,
    val categories: List<CategoryDto> = emptyList(),
    val kind: ComplaintKind = ComplaintKind.COMPLAINT,
    val category: CategoryDto? = null,
    val title: String = "",
    val description: String = "",
    val addressText: String = "",
    val showErrors: Boolean = false,
    val isSubmitting: Boolean = false,
    val problem: ComplaintProblem? = null,
    val problemError: ApiError? = null,
    /** Tracking number after a successful submission. */
    val sentTrackingNo: String? = null,
    /** True when it was saved on the phone to be sent later. */
    val queued: Boolean = false,
) {
    val titleInvalid: Boolean get() = showErrors && !ComplaintRules.titleOk(title)
    val descriptionInvalid: Boolean get() = showErrors && !ComplaintRules.descriptionOk(description)
    val categoryMissing: Boolean get() = showErrors && category == null

    /** A category of another agency: the form is replaced by who to call (CLAUDE.md §6.4). */
    val isRedirected: Boolean get() = category?.redirect != null || category?.acceptsSubmissions == false
    val isFinished: Boolean get() = sentTrackingNo != null || queued
}

@OptIn(ExperimentalUuidApi::class)
class ComplaintFormViewModel(
    private val repository: ComplaintRepository,
    private val newKey: () -> String = { Uuid.random().toString() },
) : ViewModel() {

    private val _state = MutableStateFlow(ComplaintFormUiState())
    val state: StateFlow<ComplaintFormUiState> = _state.asStateFlow()

    init {
        loadCategories()
    }

    fun loadCategories() {
        _state.update { it.copy(isLoading = true, loadError = null) }
        viewModelScope.launch {
            val r = repository.categories()
            val list = r.value
            _state.update {
                if (list == null) {
                    it.copy(isLoading = false, loadError = r.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(isLoading = false, categories = list.categories, emergencyNotice = list.emergencyNotice)
                }
            }
        }
    }

    fun setKind(kind: ComplaintKind) = _state.update { it.copy(kind = kind) }
    fun selectCategory(category: CategoryDto) = _state.update { it.copy(category = category, problem = null) }
    fun onTitle(value: String) = _state.update { it.copy(title = value.take(ComplaintRules.TITLE.last)) }
    fun onDescription(value: String) = _state.update { it.copy(description = value.take(ComplaintRules.DESCRIPTION.last)) }
    fun onAddress(value: String) = _state.update { it.copy(addressText = value.take(ComplaintRules.ADDRESS_MAX)) }

    fun submit() {
        val s = _state.value
        if (s.isSubmitting || s.isFinished) return
        val category = s.category
        if (category == null || !ComplaintRules.titleOk(s.title) || !ComplaintRules.descriptionOk(s.description)) {
            _state.update { it.copy(showErrors = true) }
            return
        }
        if (s.isRedirected) return
        val body = CreateComplaintBody(
            kind = s.kind.name,
            categoryId = category.id,
            title = s.title.trim(),
            description = s.description.trim(),
            addressText = s.addressText.trim().ifEmpty { null },
        )
        _state.update { it.copy(isSubmitting = true, problem = null, problemError = null) }
        viewModelScope.launch {
            // A new key per attempt: a network failure keeps this key in the outbox; a refusal means
            // the user will change something, which is a different submission.
            when (val outcome = repository.submit(body, newKey())) {
                is SubmitOutcome.Sent -> _state.update { it.copy(isSubmitting = false, sentTrackingNo = outcome.detail.complaint.trackingNo) }
                SubmitOutcome.Queued -> _state.update { it.copy(isSubmitting = false, queued = true) }
                SubmitOutcome.OutboxFull -> _state.update { it.copy(isSubmitting = false, problem = ComplaintProblem.OUTBOX_FULL) }
                is SubmitOutcome.Rejected -> _state.update {
                    it.copy(isSubmitting = false, problem = ComplaintProblem.from(outcome.error), problemError = outcome.error)
                }
            }
        }
    }
}
