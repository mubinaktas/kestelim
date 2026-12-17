package app.kestelim.feature.waste

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.my_neighborhood_label
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.waste_empty
import app.kestelim.resources.waste_intro
import app.kestelim.resources.waste_not_configured
import app.kestelim.resources.waste_pick_first
import app.kestelim.resources.waste_reason
import app.kestelim.resources.waste_status_cancelled
import app.kestelim.resources.waste_status_moved_away
import app.kestelim.resources.waste_status_moved_here
import app.kestelim.resources.waste_status_scheduled
import app.kestelim.resources.waste_title
import app.kestelim.resources.waste_today
import app.kestelim.resources.waste_tomorrow
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.NeighborhoodPicker
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.dayLabel
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Spacing
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.plus
import org.jetbrains.compose.resources.stringResource

/** Waste collection and street cleaning days for "Mahallem" (CLAUDE.md §6.7, K-131); works offline. */
@Composable
fun WasteScreen(viewModel: WasteViewModel, onBack: (() -> Unit)?, onCallAlternative: (() -> Unit)?) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.waste_title), onBack = onBack) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            item { Text(stringResource(Res.string.waste_intro), style = MaterialTheme.typography.bodyLarge) }
            item {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    Text(stringResource(Res.string.my_neighborhood_label), style = MaterialTheme.typography.titleSmall)
                    NeighborhoodPicker(state.neighborhood, state.options, viewModel::select, Modifier.fillMaxWidth())
                }
            }
            val calendar = state.calendar
            val now = state.now
            when {
                state.resolving -> item { LoadingState() }
                state.neighborhood == null -> item { EmptyState(stringResource(Res.string.waste_pick_first)) }
                calendar != null && now != null -> {
                    state.offlineSavedAt?.let { savedAt ->
                        item {
                            InfoBanner(
                                title = stringResource(Res.string.offline_saved_title),
                                body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                                tone = StatusTone.INFO,
                            )
                        }
                    }
                    if (!calendar.configured) {
                        item { InfoBanner(title = stringResource(Res.string.waste_not_configured), tone = StatusTone.INFO) }
                    } else if (calendar.days.isEmpty()) {
                        item { EmptyState(stringResource(Res.string.waste_empty)) }
                    }
                    val today = KestelTime.date(now)
                    items(calendar.days, key = { it.date.toString() }) { WasteDayCard(it, today) }
                }
                state.isLoading -> item { LoadingState() }
                else -> state.error?.let { error ->
                    item { ErrorState(apiErrorMessage(error), viewModel::refresh, onCallAlternative = onCallAlternative) }
                }
            }
        }
    }
}

@Composable
private fun WasteDayCard(day: WasteDay, today: LocalDate) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            val title = when (day.date) {
                today -> stringResource(Res.string.waste_today, dayLabel(day.date))
                today.plus(DatePeriod(days = 1)) -> stringResource(Res.string.waste_tomorrow, dayLabel(day.date))
                else -> dayLabel(day.date)
            }
            Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.semantics { heading() })
            day.items.forEachIndexed { i, item ->
                if (i > 0) HorizontalDivider()
                WasteItemRow(item)
            }
        }
    }
}

@Composable
private fun WasteItemRow(item: WasteItem) {
    Column(modifier = Modifier.semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        Text(stringResource(item.type.label), style = MaterialTheme.typography.bodyLarge)
        val other = item.otherDate?.let { dayLabel(it) }.orEmpty()
        when (item.status) {
            WasteStatus.SCHEDULED -> StatusBadge(stringResource(Res.string.waste_status_scheduled), StatusTone.SUCCESS)
            WasteStatus.CANCELLED -> StatusBadge(stringResource(Res.string.waste_status_cancelled), StatusTone.ERROR)
            WasteStatus.MOVED_AWAY -> StatusBadge(stringResource(Res.string.waste_status_moved_away, other), StatusTone.WARNING)
            WasteStatus.MOVED_HERE -> StatusBadge(stringResource(Res.string.waste_status_moved_here, other), StatusTone.INFO)
        }
        item.timeNote?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
        item.note?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        item.reason?.let { Text(stringResource(Res.string.waste_reason, it), style = MaterialTheme.typography.bodyMedium) }
    }
}
