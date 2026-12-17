package app.kestelim.feature.survey

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.Checkbox
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.data.remote.ApiError
import app.kestelim.data.survey.SurveyResultsDto
import app.kestelim.resources.Res
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.survey_ballots
import app.kestelim.resources.survey_closed_at
import app.kestelim.resources.survey_closes_at
import app.kestelim.resources.survey_empty
import app.kestelim.resources.survey_login
import app.kestelim.resources.survey_max_choices
import app.kestelim.resources.survey_multi_hint
import app.kestelim.resources.survey_no_results
import app.kestelim.resources.survey_optional
import app.kestelim.resources.survey_option_result
import app.kestelim.resources.survey_privacy
import app.kestelim.resources.survey_problem_closed
import app.kestelim.resources.survey_problem_not_eligible
import app.kestelim.resources.survey_question_invalid
import app.kestelim.resources.survey_results_title
import app.kestelim.resources.survey_results_later
import app.kestelim.resources.survey_submit
import app.kestelim.resources.survey_targeted
import app.kestelim.resources.survey_voted
import app.kestelim.resources.survey_voted_badge
import app.kestelim.resources.surveys_title
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/** "Şu parkta ne yapılsın?" — vatandaş katılımı (CLAUDE.md §6.7, K-133). */
@Composable
fun SurveysScreen(
    viewModel: SurveysViewModel,
    onOpen: (String) -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.surveys_title), onBack = onBack) { padding ->
        val items = state.items
        val now = state.now
        when {
            items != null && now != null -> LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                state.offlineSavedAt?.let { savedAt ->
                    item {
                        InfoBanner(
                            title = stringResource(Res.string.offline_saved_title),
                            body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                            tone = StatusTone.INFO,
                        )
                    }
                }
                if (items.isEmpty()) item { EmptyState(stringResource(Res.string.survey_empty)) }
                items(items, key = { it.id }) { s -> SurveyCard(s, s.id in state.voted, now, onClick = { onOpen(s.id) }) }
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(apiErrorMessage(error), viewModel::refresh, Modifier.padding(padding), onCallAlternative)
            }
        }
    }
}

@Composable
private fun SurveyCard(s: SurveySummary, voted: Boolean, now: Instant, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            val status = s.statusAt(now)
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                StatusBadge(stringResource(status.label), status.tone)
                if (voted) StatusBadge(stringResource(Res.string.survey_voted_badge), StatusTone.SUCCESS)
            }
            Text(s.title, style = MaterialTheme.typography.titleMedium)
            Text(
                s.description,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            Text(closingText(s, now), style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun closingText(s: SurveySummary, now: Instant): String =
    if (s.statusAt(now) == SurveyStatus.CLOSED) stringResource(Res.string.survey_closed_at, relativeDateTime(s.closesAt, now))
    else stringResource(Res.string.survey_closes_at, relativeDateTime(s.closesAt, now))

@Composable
fun SurveyDetailScreen(
    viewModel: SurveyDetailViewModel,
    onLogin: () -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.surveys_title), onBack = onBack) { padding ->
        val survey = state.survey
        val now = state.now
        when {
            survey != null && now != null -> Column(
                modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                val s = survey.summary
                val status = s.statusAt(now)
                StatusBadge(stringResource(status.label), status.tone)
                Text(s.title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
                Text(s.description, style = MaterialTheme.typography.bodyLarge)
                Text(closingText(s, now), style = MaterialTheme.typography.bodyMedium)
                if (s.targeted) Text(stringResource(Res.string.survey_targeted), style = MaterialTheme.typography.bodyMedium)
                when {
                    status == SurveyStatus.CLOSED -> Results(state.results, s.resultsAvailable, state.resultsError, viewModel::refresh)
                    state.voted -> {
                        InfoBanner(title = stringResource(Res.string.survey_voted), tone = StatusTone.SUCCESS)
                        Text(stringResource(Res.string.survey_results_later), style = MaterialTheme.typography.bodyMedium)
                    }
                    status == SurveyStatus.OPEN -> Ballot(state, survey, viewModel, onLogin)
                    else -> Unit
                }
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(apiErrorMessage(error), viewModel::refresh, Modifier.padding(padding), onCallAlternative)
            }
        }
    }
}

@Composable
private fun Ballot(state: SurveyDetailUiState, survey: SurveyDetail, viewModel: SurveyDetailViewModel, onLogin: () -> Unit) {
    survey.questions.forEachIndexed { index, q ->
        SectionHeader("${index + 1}. ${q.text}")
        val hint = when {
            !q.required -> stringResource(Res.string.survey_optional)
            q.kind == QuestionKind.MULTI && q.maxChoices != null -> stringResource(Res.string.survey_max_choices, q.limit)
            q.kind == QuestionKind.MULTI -> stringResource(Res.string.survey_multi_hint)
            else -> null
        }
        hint?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        val chosen = state.selections[q.id].orEmpty()
        q.options.forEach { (optionId, text) ->
            val selected = optionId in chosen
            val rowModifier = Modifier.fillMaxWidth().heightIn(min = Sizes.minTouchTarget)
            val enabled = state.loggedIn && !state.submitting
            Row(
                modifier = if (q.kind == QuestionKind.SINGLE) {
                    rowModifier.selectable(selected = selected, enabled = enabled, role = Role.RadioButton) { viewModel.toggle(q.id, optionId) }
                } else {
                    rowModifier.toggleable(value = selected, enabled = enabled, role = Role.Checkbox) { viewModel.toggle(q.id, optionId) }
                },
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                if (q.kind == QuestionKind.SINGLE) RadioButton(selected = selected, onClick = null, enabled = enabled)
                else Checkbox(checked = selected, onCheckedChange = null, enabled = enabled)
                Text(text, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            }
        }
        if (q.id in state.invalid) InfoBanner(title = stringResource(Res.string.survey_question_invalid), tone = StatusTone.ERROR)
    }
    Text(stringResource(Res.string.survey_privacy), style = MaterialTheme.typography.bodyMedium)
    when (state.problem) {
        VoteProblem.NOT_ELIGIBLE -> InfoBanner(title = stringResource(Res.string.survey_problem_not_eligible), tone = StatusTone.WARNING)
        VoteProblem.CLOSED -> InfoBanner(title = stringResource(Res.string.survey_problem_closed), tone = StatusTone.WARNING)
        else -> Unit
    }
    state.submitError?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) }
    if (state.loggedIn) {
        PrimaryButton(
            text = stringResource(Res.string.survey_submit),
            onClick = viewModel::submit,
            enabled = !state.submitting && state.problem == null,
            modifier = Modifier.fillMaxWidth(),
        )
        if (state.submitting) LoadingState(Modifier.heightIn(max = Sizes.buttonHeight))
    } else {
        Text(stringResource(Res.string.survey_login), style = MaterialTheme.typography.bodyMedium)
        PrimaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
    }
}

@Composable
private fun Results(results: SurveyResultsDto?, available: Boolean, error: ApiError?, onRetry: () -> Unit) {
    SectionHeader(stringResource(Res.string.survey_results_title))
    if (!available) {
        Text(stringResource(Res.string.survey_no_results), style = MaterialTheme.typography.bodyLarge)
        return
    }
    if (results == null) {
        if (error != null) ErrorState(apiErrorMessage(error), onRetry) else LoadingState()
        return
    }
    Text(stringResource(Res.string.survey_ballots, results.ballots), style = MaterialTheme.typography.bodyLarge)
    results.questions.forEachIndexed { index, q ->
        Text("${index + 1}. ${q.text}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.semantics { heading() })
        q.options.forEach { o ->
            Column(modifier = Modifier.semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(
                    stringResource(Res.string.survey_option_result, o.text, o.count, SurveyRules.percentText(o.percent)),
                    style = MaterialTheme.typography.bodyLarge,
                )
                // The bar repeats the number in the text above; screen readers skip it.
                LinearProgressIndicator(
                    progress = { (o.percent / 100).toFloat().coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth().clearAndSetSemantics { },
                )
            }
        }
    }
}
