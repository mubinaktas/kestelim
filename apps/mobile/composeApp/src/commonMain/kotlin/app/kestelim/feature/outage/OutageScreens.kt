package app.kestelim.feature.outage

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
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.my_neighborhood_label
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.outage_area
import app.kestelim.resources.outage_call_provider
import app.kestelim.resources.outage_district_wide
import app.kestelim.resources.outage_empty
import app.kestelim.resources.outage_empty_neighborhood
import app.kestelim.resources.outage_from
import app.kestelim.resources.outage_from_to
import app.kestelim.resources.outage_no_neighborhood
import app.kestelim.resources.outage_provider
import app.kestelim.resources.outage_resolved_at
import app.kestelim.resources.outage_show_all
import app.kestelim.resources.outage_source_note
import app.kestelim.resources.outage_urgent
import app.kestelim.resources.outages_title
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.NeighborhoodPicker
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/** "Su ne zaman gelecek?" — outages for Mahallem or the whole district (CLAUDE.md §6.7, K-132). */
@Composable
fun OutagesScreen(
    viewModel: OutagesViewModel,
    onOpen: (String) -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.outages_title), onBack = onBack) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    Text(stringResource(Res.string.my_neighborhood_label), style = MaterialTheme.typography.titleSmall)
                    NeighborhoodPicker(state.neighborhood, state.options, viewModel::selectNeighborhood, Modifier.fillMaxWidth())
                    val chosen = state.neighborhood
                    if (chosen == null) {
                        Text(stringResource(Res.string.outage_no_neighborhood), style = MaterialTheme.typography.bodyMedium)
                    } else {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = Sizes.minTouchTarget)
                                .toggleable(value = state.showAll, role = Role.Switch, onValueChange = viewModel::setShowAll),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                        ) {
                            Text(
                                stringResource(Res.string.outage_show_all, chosen.name),
                                style = MaterialTheme.typography.bodyLarge,
                                modifier = Modifier.weight(1f),
                            )
                            Switch(checked = state.showAll, onCheckedChange = null)
                        }
                    }
                }
            }
            val items = state.items
            val now = state.now
            when {
                items != null && now != null -> {
                    state.offlineSavedAt?.let { savedAt ->
                        item {
                            InfoBanner(
                                title = stringResource(Res.string.offline_saved_title),
                                body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                                tone = StatusTone.INFO,
                            )
                        }
                    }
                    if (items.isEmpty()) {
                        item {
                            EmptyState(
                                if (state.neighborhood != null && !state.showAll) stringResource(Res.string.outage_empty_neighborhood)
                                else stringResource(Res.string.outage_empty),
                            )
                        }
                    }
                    items(items, key = { it.id }) { OutageCard(it, now, onClick = { onOpen(it.id) }) }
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
private fun OutageCard(o: Outage, now: Instant, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            val status = o.statusAt(now)
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                StatusBadge(stringResource(status.label), status.tone)
                StatusBadge(stringResource(o.utility.label), StatusTone.NEUTRAL)
            }
            Text(o.title, style = MaterialTheme.typography.titleMedium)
            Text(timeRange(o, now), style = MaterialTheme.typography.bodyLarge)
            Text(
                areaText(o),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/** "bugün 09:00 – bugün 17:00", or "… itibaren" without a known end. */
@Composable
internal fun timeRange(o: Outage, now: Instant): String {
    val start = relativeDateTime(o.startsAt, now)
    return o.endsAt?.let { stringResource(Res.string.outage_from_to, start, relativeDateTime(it, now)) }
        ?: stringResource(Res.string.outage_from, start)
}

@Composable
private fun areaText(o: Outage): String = when {
    o.affectedArea != null -> o.affectedArea
    o.districtWide -> stringResource(Res.string.outage_district_wide)
    else -> ""
}

@Composable
fun OutageDetailScreen(viewModel: OutageDetailViewModel, onBack: (() -> Unit)?, onCallAlternative: (() -> Unit)?) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.outages_title), onBack = onBack) { padding ->
        val o = state.content
        val now = state.now
        when {
            o != null && now != null -> Column(
                modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                state.offlineSavedAt?.let { savedAt ->
                    InfoBanner(
                        title = stringResource(Res.string.offline_saved_title),
                        body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                        tone = StatusTone.INFO,
                    )
                }
                val status = o.statusAt(now)
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    StatusBadge(stringResource(status.label), status.tone)
                    StatusBadge(stringResource(o.utility.label), StatusTone.NEUTRAL)
                }
                if (o.urgent && status == OutageStatus.ACTIVE) {
                    InfoBanner(title = stringResource(Res.string.outage_urgent), tone = StatusTone.WARNING)
                }
                Text(o.title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
                Text(timeRange(o, now), style = MaterialTheme.typography.titleMedium)
                o.resolvedAt?.let { Text(stringResource(Res.string.outage_resolved_at, relativeDateTime(it, now)), style = MaterialTheme.typography.bodyLarge) }
                areaText(o).takeIf { it.isNotEmpty() }?.let { Text(stringResource(Res.string.outage_area, it), style = MaterialTheme.typography.bodyLarge) }
                Text(o.description, style = MaterialTheme.typography.bodyLarge)
                Text(stringResource(Res.string.outage_provider, o.provider), style = MaterialTheme.typography.bodyMedium)
                o.providerPhone?.let { phone ->
                    SecondaryButton(
                        text = stringResource(Res.string.outage_call_provider, o.provider),
                        icon = Icons.Filled.Call,
                        onClick = { runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                Text(
                    stringResource(Res.string.outage_source_note),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(apiErrorMessage(error), viewModel::refresh, Modifier.padding(padding), onCallAlternative)
            }
        }
    }
}
