package app.kestelim.feature.survey

import app.kestelim.data.survey.SurveyDetailDto
import app.kestelim.data.survey.SurveyQuestionDto
import app.kestelim.data.survey.SurveySummaryDto
import app.kestelim.resources.Res
import app.kestelim.resources.survey_status_closed
import app.kestelim.resources.survey_status_open
import app.kestelim.resources.survey_status_upcoming
import app.kestelim.ui.components.StatusTone
import kotlin.math.roundToInt
import kotlin.time.Instant
import org.jetbrains.compose.resources.StringResource

enum class SurveyStatus(val label: StringResource, val tone: StatusTone) {
    UPCOMING(Res.string.survey_status_upcoming, StatusTone.INFO),
    OPEN(Res.string.survey_status_open, StatusTone.SUCCESS),
    CLOSED(Res.string.survey_status_closed, StatusTone.NEUTRAL),
}

data class SurveySummary(
    val id: String,
    val title: String,
    val description: String,
    val targeted: Boolean,
    val opensAt: Instant,
    val closesAt: Instant,
    val resultsAvailable: Boolean,
) {
    /** Same rule as the API (K-087), recomputed so a saved list closes on time. */
    fun statusAt(now: Instant): SurveyStatus = when {
        now < opensAt -> SurveyStatus.UPCOMING
        now < closesAt -> SurveyStatus.OPEN
        else -> SurveyStatus.CLOSED
    }
}

enum class QuestionKind { SINGLE, MULTI }

data class Question(
    val id: String,
    val text: String,
    val kind: QuestionKind,
    /** MULTI: at most this many; null = every option. */
    val maxChoices: Int?,
    val required: Boolean,
    val options: List<Pair<String, String>>,
) {
    val limit: Int get() = if (kind == QuestionKind.SINGLE) 1 else (maxChoices ?: options.size)
}

data class SurveyDetail(val summary: SurveySummary, val questions: List<Question>)

fun SurveySummaryDto.toDomain() = SurveySummary(
    id = id,
    title = title,
    description = description,
    targeted = neighborhoodIds.isNotEmpty(),
    opensAt = Instant.parse(opensAt),
    closesAt = Instant.parse(closesAt),
    resultsAvailable = resultsAvailable,
)

fun SurveyDetailDto.toDomain() = SurveyDetail(
    summary = SurveySummary(id, title, description, neighborhoodIds.isNotEmpty(), Instant.parse(opensAt), Instant.parse(closesAt), resultsAvailable),
    questions = questions.map { it.toDomain() },
)

private fun SurveyQuestionDto.toDomain() = Question(
    id = id,
    text = text,
    // An unknown kind is treated as single choice: the strictest reading, never more votes than allowed.
    kind = if (kind == "MULTI") QuestionKind.MULTI else QuestionKind.SINGLE,
    maxChoices = maxChoices,
    required = required,
    options = options.map { it.id to it.text },
)

object SurveyRules {
    /**
     * New selection after tapping [optionId]: single choice replaces, multiple choice toggles and
     * refuses to go over the limit (the tap is ignored, the screen says why).
     */
    fun toggle(question: Question, current: Set<String>, optionId: String): Set<String> = when {
        question.kind == QuestionKind.SINGLE -> setOf(optionId)
        optionId in current -> current - optionId
        current.size >= question.limit -> current
        else -> current + optionId
    }

    /** Question ids the server would reject (mirror of `ballotErrors`, K-087): required left empty or over the limit. */
    fun invalid(questions: List<Question>, selections: Map<String, Set<String>>): Set<String> =
        questions.filter { q ->
            val chosen = selections[q.id].orEmpty()
            (q.required && chosen.isEmpty()) || chosen.size > q.limit || chosen.any { id -> q.options.none { it.first == id } }
        }.map { it.id }.toSet()

    /** Open first (closing soonest), then closed (most recently closed first), as the API orders them. */
    fun sorted(items: List<SurveySummary>, now: Instant): List<SurveySummary> {
        val (open, rest) = items.partition { it.statusAt(now) != SurveyStatus.CLOSED }
        return open.sortedBy { it.closesAt } + rest.sortedByDescending { it.closesAt }
    }

    /** "12,5" — one decimal with the Turkish comma, as the API rounds it. */
    fun percentText(percent: Double): String {
        val tenths = (percent * 10).roundToInt()
        return "${tenths / 10},${tenths % 10}"
    }
}
