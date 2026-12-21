package app.kestelim.feature.complaint

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.time.KestelTime
import app.kestelim.data.complaint.ComplaintDto
import app.kestelim.data.complaint.ComplaintEventDto
import app.kestelim.resources.Res
import app.kestelim.resources.action_load_more
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.cauthor_citizen
import app.kestelim.resources.cauthor_municipality
import app.kestelim.resources.cauthor_system
import app.kestelim.resources.cdetail_add_info
import app.kestelim.resources.cdetail_add_info_label
import app.kestelim.resources.cdetail_done
import app.kestelim.resources.cdetail_expected
import app.kestelim.resources.cdetail_problem_reopen_expired
import app.kestelim.resources.cdetail_problem_reopen_limit
import app.kestelim.resources.cdetail_problem_state
import app.kestelim.resources.cdetail_rate_note
import app.kestelim.resources.cdetail_rate_send
import app.kestelim.resources.cdetail_rate_title
import app.kestelim.resources.cdetail_reopen_label
import app.kestelim.resources.cdetail_reopen_send
import app.kestelim.resources.cdetail_reopen_title
import app.kestelim.resources.cdetail_satisfaction
import app.kestelim.resources.cdetail_send
import app.kestelim.resources.cdetail_score_chosen
import app.kestelim.resources.cdetail_star_cd
import app.kestelim.resources.cdetail_timeline
import app.kestelim.resources.cdetail_title
import app.kestelim.resources.cdetail_tracking
import app.kestelim.resources.cdetail_unit
import app.kestelim.resources.cevent_score
import app.kestelim.resources.cevent_status
import app.kestelim.resources.cmine_empty
import app.kestelim.resources.cmine_login
import app.kestelim.resources.cmine_title
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.dayLabel
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

@Composable
private fun dateTime(iso: String?): String? {
    val instant = iso?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return null
    return dayLabel(KestelTime.date(instant)) + " " + KestelTime.hhmm(instant)
}

/** "Bildirimlerim" inside the Şikayet tab. */
@Composable
fun MyComplaintsSection(viewModel: MyComplaintsViewModel, onOpen: (String) -> Unit, onLogin: () -> Unit) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    SectionHeader(stringResource(Res.string.cmine_title))
    if (!state.loggedIn) {
        Text(stringResource(Res.string.cmine_login), style = MaterialTheme.typography.bodyLarge)
        SecondaryButton(text = stringResource(Res.string.booking_go_login), onClick = onLogin, modifier = Modifier.fillMaxWidth())
        return
    }
    val items = state.items
    when {
        items != null -> {
            if (items.isEmpty()) EmptyState(stringResource(Res.string.cmine_empty))
            items.forEach { c -> ComplaintRow(c, onClick = { onOpen(c.trackingNo) }) }
            if (state.canLoadMore) {
                SecondaryButton(stringResource(Res.string.action_load_more), viewModel::loadMore, Modifier.fillMaxWidth())
            }
        }
        state.isLoading -> LoadingState(Modifier.heightIn(max = Sizes.buttonHeight * 2))
        else -> state.error?.let { ErrorState(message = apiErrorMessage(it), onRetry = viewModel::refresh) }
    }
}

@Composable
private fun ComplaintRow(c: ComplaintDto, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            ComplaintStatus.from(c.status)?.let { StatusBadge(stringResource(it.label), it.tone) }
            Text(c.title, style = MaterialTheme.typography.titleMedium)
            Text(stringResource(Res.string.cdetail_tracking, c.trackingNo), style = MaterialTheme.typography.bodyMedium)
            dateTime(c.createdAt)?.let {
                Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

/** Tracking screen (CLAUDE.md §6.4): status, timeline, municipality replies and the citizen's actions. */
@Composable
fun ComplaintDetailScreen(viewModel: ComplaintDetailViewModel, onBack: () -> Unit, onCallAlternative: (() -> Unit)?) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.cdetail_title), onBack = onBack) { padding ->
        val detail = state.detail
        when {
            detail != null -> Column(
                modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                val c = detail.complaint
                state.status?.let { StatusBadge(stringResource(it.label), it.tone) }
                Text(c.title, style = MaterialTheme.typography.headlineSmall)
                Text(stringResource(Res.string.cdetail_tracking, c.trackingNo), style = MaterialTheme.typography.titleSmall)
                Text(c.category.name, style = MaterialTheme.typography.bodyMedium)
                c.unitName?.let { Text(stringResource(Res.string.cdetail_unit, it), style = MaterialTheme.typography.bodyMedium) }
                dateTime(c.expectedBy)?.let { Text(stringResource(Res.string.cdetail_expected, it), style = MaterialTheme.typography.bodyMedium) }
                Text(c.description, style = MaterialTheme.typography.bodyLarge)
                c.addressText?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                c.moderationNotice?.let { InfoBanner(title = it, tone = StatusTone.WARNING) }
                c.satisfaction?.let { InfoBanner(title = stringResource(Res.string.cdetail_satisfaction, it.score), body = it.note, tone = StatusTone.INFO) }

                if (state.done != null) InfoBanner(title = stringResource(Res.string.cdetail_done), tone = StatusTone.SUCCESS)
                state.problem?.let { problem ->
                    InfoBanner(
                        title = when (problem) {
                            TrackingProblem.STATE_CHANGED -> stringResource(Res.string.cdetail_problem_state)
                            TrackingProblem.REOPEN_EXPIRED -> stringResource(Res.string.cdetail_problem_reopen_expired)
                            TrackingProblem.REOPEN_LIMIT -> stringResource(Res.string.cdetail_problem_reopen_limit)
                            TrackingProblem.OTHER -> state.problemError?.let { apiErrorMessage(it) }.orEmpty()
                        },
                        tone = StatusTone.ERROR,
                    )
                }

                if (detail.actions.canRate) RateSection(state, viewModel)
                if (detail.actions.canReopen) {
                    SectionHeader(stringResource(Res.string.cdetail_reopen_title))
                    OutlinedTextField(
                        value = state.reopenReason,
                        onValueChange = viewModel::onReopenReason,
                        label = { Text(stringResource(Res.string.cdetail_reopen_label)) },
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    SecondaryButton(stringResource(Res.string.cdetail_reopen_send), viewModel::reopen, Modifier.fillMaxWidth(), enabled = state.canReopen)
                }
                if (detail.actions.canComment) {
                    SectionHeader(stringResource(Res.string.cdetail_add_info))
                    OutlinedTextField(
                        value = state.commentText,
                        onValueChange = viewModel::onComment,
                        label = { Text(stringResource(Res.string.cdetail_add_info_label)) },
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    SecondaryButton(stringResource(Res.string.cdetail_send), viewModel::sendComment, Modifier.fillMaxWidth(), enabled = state.canSendComment)
                }
                if (state.sending != null) LoadingState()

                SectionHeader(stringResource(Res.string.cdetail_timeline))
                detail.timeline.forEach { TimelineRow(it) }
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let {
                ErrorState(message = apiErrorMessage(it), onRetry = viewModel::load, onCallAlternative = onCallAlternative, modifier = Modifier.padding(padding), fullScreen = true)
            }
        }
    }
}

@Composable
private fun RateSection(state: ComplaintDetailUiState, viewModel: ComplaintDetailViewModel) {
    SectionHeader(stringResource(Res.string.cdetail_rate_title))
    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        ComplaintLimits.SCORE.forEach { star ->
            val label = stringResource(Res.string.cdetail_star_cd, star)
            Icon(
                Icons.Filled.Star,
                contentDescription = null,
                tint = if (star <= state.score) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant,
                modifier = Modifier
                    .size(Sizes.minTouchTarget)
                    .selectable(selected = state.score == star, role = Role.RadioButton, onClick = { viewModel.onScore(star) })
                    .semantics { contentDescription = label },
            )
        }
    }
    // The chosen score is also written out; filled vs. empty stars differ by colour only.
    if (state.score > 0) {
        Text(stringResource(Res.string.cdetail_score_chosen, state.score, ComplaintLimits.SCORE.last), style = MaterialTheme.typography.bodyMedium)
    }
    OutlinedTextField(
        value = state.rateNote,
        onValueChange = viewModel::onRateNote,
        label = { Text(stringResource(Res.string.cdetail_rate_note)) },
        modifier = Modifier.fillMaxWidth(),
    )
    PrimaryButton(stringResource(Res.string.cdetail_rate_send), viewModel::rate, Modifier.fillMaxWidth(), enabled = state.canRate)
}

@Composable
private fun TimelineRow(e: ComplaintEventDto) {
    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        // FlowRow: author and date go on two lines instead of overflowing at large font sizes.
        FlowRow(
            verticalArrangement = Arrangement.spacedBy(Spacing.xs),
            horizontalArrangement = Arrangement.spacedBy(Spacing.s),
        ) {
            Text(
                stringResource(
                    when (e.author) {
                        "CITIZEN" -> Res.string.cauthor_citizen
                        "MUNICIPALITY" -> Res.string.cauthor_municipality
                        else -> Res.string.cauthor_system
                    },
                ),
                style = MaterialTheme.typography.titleSmall,
            )
            dateTime(e.createdAt)?.let {
                Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        ComplaintStatus.from(e.to)?.let { Text(stringResource(Res.string.cevent_status, stringResource(it.label)), style = MaterialTheme.typography.bodyMedium) }
        e.text?.let { Text(it, style = MaterialTheme.typography.bodyLarge) }
        e.score?.let { Text(stringResource(Res.string.cevent_score, it), style = MaterialTheme.typography.bodyMedium) }
    }
}
