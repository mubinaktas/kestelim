package app.kestelim.feature.survey

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.survey.SurveyResultsDto
import app.kestelim.data.survey.SurveyRepository
import app.kestelim.data.survey.VoteAnswerDto
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class SurveysUiState(
    val isLoading: Boolean = true,
    val items: List<SurveySummary>? = null,
    /** Surveys this account already voted in (empty for guests). */
    val voted: Set<String> = emptySet(),
    val now: Instant? = null,
    val offlineSavedAt: Instant? = null,
    val error: ApiError? = null,
)

/** Anketler (CLAUDE.md §6.7, K-133): Mahallem's and district-wide surveys, open ones first. */
class SurveysViewModel(
    private val repository: SurveyRepository,
    private val tokenStore: TokenStore,
    private val myNeighborhood: MyNeighborhood,
    private val clock: Clock,
) : ViewModel() {
    private val _state = MutableStateFlow(SurveysUiState())
    val state: StateFlow<SurveysUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val result = repository.surveys(myNeighborhood.state.value?.id)
            val now = clock.now()
            val items = result.value?.mapNotNull { runCatching { it.toDomain() }.getOrNull() }
            val voted = if (tokenStore.isLoggedIn.value && result.error == null) {
                (repository.myVotes() as? ApiResult.Success)?.value?.map { it.surveyId }?.toSet()
            } else {
                null
            }
            _state.update {
                if (items == null) {
                    it.copy(isLoading = false, now = now, error = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(
                        isLoading = false,
                        now = now,
                        items = SurveyRules.sorted(items, now),
                        voted = voted ?: it.voted,
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
            }
        }
    }
}

/** Why a ballot was not accepted, in words the screen can show. */
enum class VoteProblem { NOT_ELIGIBLE, CLOSED, OTHER }

data class SurveyDetailUiState(
    val isLoading: Boolean = true,
    val survey: SurveyDetail? = null,
    val now: Instant? = null,
    val error: ApiError? = null,
    val loggedIn: Boolean = false,
    val selections: Map<String, Set<String>> = emptyMap(),
    /** Shown only after the first "Gönder" so an untouched form is not all red. */
    val invalid: Set<String> = emptySet(),
    val submitting: Boolean = false,
    val voted: Boolean = false,
    val problem: VoteProblem? = null,
    val submitError: ApiError? = null,
    val results: SurveyResultsDto? = null,
    val resultsError: ApiError? = null,
)

class SurveyDetailViewModel(
    private val repository: SurveyRepository,
    private val tokenStore: TokenStore,
    private val id: String,
    private val clock: Clock,
) : ViewModel() {
    private val _state = MutableStateFlow(SurveyDetailUiState())
    val state: StateFlow<SurveyDetailUiState> = _state.asStateFlow()

    init {
        refresh()
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                _state.update { it.copy(loggedIn = loggedIn) }
                if (loggedIn) checkVoted()
            }
        }
    }

    fun refresh() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val r = repository.survey(id)
            val now = clock.now()
            val survey = (r as? ApiResult.Success)?.value?.let { runCatching { it.toDomain() }.getOrNull() }
            _state.update {
                if (survey == null) {
                    it.copy(isLoading = false, now = now, error = (r as? ApiResult.Failure)?.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(isLoading = false, now = now, survey = survey)
                }
            }
            if (survey?.summary?.resultsAvailable == true) loadResults()
        }
    }

    private suspend fun loadResults() {
        when (val r = repository.results(id)) {
            is ApiResult.Success -> _state.update { it.copy(results = r.value, resultsError = null) }
            is ApiResult.Failure -> _state.update { it.copy(resultsError = r.error) }
        }
    }

    private suspend fun checkVoted() {
        val mine = (repository.myVotes() as? ApiResult.Success)?.value ?: return
        if (mine.any { it.surveyId == id }) _state.update { it.copy(voted = true) }
    }

    fun toggle(questionId: String, optionId: String) {
        val s = _state.value
        if (s.voted || s.submitting) return
        val question = s.survey?.questions?.firstOrNull { it.id == questionId } ?: return
        val next = SurveyRules.toggle(question, s.selections[questionId].orEmpty(), optionId)
        val selections = s.selections + (questionId to next)
        _state.update {
            it.copy(
                selections = selections,
                // Once shown, problems clear as soon as they are fixed.
                invalid = if (it.invalid.isEmpty()) it.invalid else SurveyRules.invalid(s.survey.questions, selections),
            )
        }
    }

    fun submit() {
        val s = _state.value
        val survey = s.survey ?: return
        if (!s.loggedIn || s.voted || s.submitting) return
        val invalid = SurveyRules.invalid(survey.questions, s.selections)
        if (invalid.isNotEmpty()) {
            _state.update { it.copy(invalid = invalid) }
            return
        }
        val answers = survey.questions
            .mapNotNull { q -> s.selections[q.id]?.takeIf { it.isNotEmpty() }?.let { VoteAnswerDto(q.id, q.options.map { o -> o.first }.filter { o -> o in it }) } }
        _state.update { it.copy(submitting = true, invalid = emptySet(), problem = null, submitError = null) }
        viewModelScope.launch {
            when (val r = repository.vote(id, answers)) {
                is ApiResult.Success -> _state.update { it.copy(submitting = false, voted = true) }
                is ApiResult.Failure -> _state.update {
                    when (r.error.code) {
                        // A retry after a lost answer: the first ballot counted.
                        "SURVEY_ALREADY_VOTED" -> it.copy(submitting = false, voted = true)
                        "SURVEY_NOT_ELIGIBLE" -> it.copy(submitting = false, problem = VoteProblem.NOT_ELIGIBLE)
                        "SURVEY_CLOSED" -> it.copy(submitting = false, problem = VoteProblem.CLOSED)
                        else -> it.copy(submitting = false, submitError = r.error)
                    }
                }
            }
        }
    }
}
