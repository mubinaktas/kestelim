package app.kestelim.feature.places

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Place
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.location.Geo
import app.kestelim.core.location.rememberLocationProvider
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_call
import app.kestelim.resources.pharmacy_directions
import app.kestelim.resources.places_all
import app.kestelim.resources.places_checked_on
import app.kestelim.resources.places_distance
import app.kestelim.resources.places_empty
import app.kestelim.resources.places_hours
import app.kestelim.resources.places_nearest
import app.kestelim.resources.places_nearest_denied
import app.kestelim.resources.places_nearest_locating
import app.kestelim.resources.places_nearest_off
import app.kestelim.resources.places_nearest_on
import app.kestelim.resources.places_nearest_unavailable
import app.kestelim.resources.places_not_configured
import app.kestelim.resources.places_title
import app.kestelim.resources.places_verify_note
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/**
 * Important places, pharmacies and market places (CLAUDE.md §6.7 "Harita & önemli yerler", K-130).
 * List first: readable with TalkBack/VoiceOver and at 200 % text; each place opens the phone's own
 * map app for the map and directions.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PlacesScreen(
    viewModel: PlacesViewModel,
    onOpen: (String) -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val filter by viewModel.filter.collectAsStateWithLifecycle()
    val provider = rememberLocationProvider()
    ScreenScaffold(title = stringResource(Res.string.places_title), onBack = onBack) { padding ->
        val list = state.content
        val now = state.now
        when {
            list != null && now != null -> {
                val rows = PlaceRules.rows(list.places, filter.category, filter.origin)
                LazyColumn(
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
                    if (!list.configured) {
                        item { InfoBanner(title = stringResource(Res.string.places_not_configured), tone = StatusTone.INFO) }
                    }
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                            if (filter.nearest == NearestState.ON) {
                                SecondaryButton(
                                    text = stringResource(Res.string.places_nearest_off),
                                    onClick = viewModel::stopNearest,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                Text(stringResource(Res.string.places_nearest_on), style = MaterialTheme.typography.bodyMedium)
                            } else {
                                SecondaryButton(
                                    text = stringResource(Res.string.places_nearest),
                                    icon = Icons.Filled.LocationOn,
                                    onClick = { viewModel.findNearest(provider) },
                                    enabled = filter.nearest != NearestState.LOCATING,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                            }
                            when (filter.nearest) {
                                NearestState.LOCATING -> Text(stringResource(Res.string.places_nearest_locating), style = MaterialTheme.typography.bodyMedium)
                                NearestState.DENIED -> InfoBanner(title = stringResource(Res.string.places_nearest_denied), tone = StatusTone.INFO)
                                NearestState.UNAVAILABLE -> InfoBanner(title = stringResource(Res.string.places_nearest_unavailable), tone = StatusTone.INFO)
                                else -> Unit
                            }
                        }
                    }
                    val categories = PlaceRules.categoriesPresent(list.places)
                    if (categories.size > 1) {
                        item {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                                FilterChip(
                                    selected = filter.category == null,
                                    onClick = { viewModel.selectCategory(null) },
                                    label = { Text(stringResource(Res.string.places_all)) },
                                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                                )
                                categories.forEach { c ->
                                    FilterChip(
                                        selected = filter.category == c,
                                        onClick = { viewModel.selectCategory(c) },
                                        label = { Text(stringResource(c.label)) },
                                        modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                                    )
                                }
                            }
                        }
                    }
                    if (rows.isEmpty()) item { EmptyState(stringResource(Res.string.places_empty)) }
                    items(rows, key = { it.place.id }) { PlaceCard(it, onClick = { onOpen(it.place.id) }) }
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
private fun PlaceCard(row: PlaceRow, onClick: () -> Unit) {
    val p = row.place
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                StatusBadge(stringResource(p.category.label), StatusTone.NEUTRAL)
            }
            Text(p.name, style = MaterialTheme.typography.titleMedium)
            val where = listOfNotNull(p.address, p.neighborhoodName).joinToString(", ")
            if (where.isNotEmpty()) {
                Text(
                    where,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            row.distanceMeters?.let {
                Text(stringResource(Res.string.places_distance, Geo.formatDistance(it)), style = MaterialTheme.typography.bodyLarge)
            }
        }
    }
}

@Composable
fun PlaceDetailScreen(
    viewModel: PlaceDetailViewModel,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.places_title), onBack = onBack) { padding ->
        val p = state.content
        val now = state.now
        when {
            p != null && now != null -> Column(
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
                StatusBadge(stringResource(p.category.label), StatusTone.NEUTRAL)
                Text(p.name, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
                val where = listOfNotNull(p.address, p.neighborhoodName).joinToString("\n")
                if (where.isNotEmpty()) Text(where, style = MaterialTheme.typography.bodyLarge)
                p.openingHours?.let { Text(stringResource(Res.string.places_hours, it), style = MaterialTheme.typography.bodyLarge) }
                p.description?.let { Text(it, style = MaterialTheme.typography.bodyLarge) }
                SecondaryButton(
                    text = stringResource(Res.string.pharmacy_directions),
                    icon = Icons.Filled.Place,
                    onClick = { runCatching { uriHandler.openUri(ExternalLinks.directions(p.point.lat, p.point.lng, p.name)) } },
                    modifier = Modifier.fillMaxWidth(),
                )
                p.phone?.let { phone ->
                    SecondaryButton(
                        text = stringResource(Res.string.pharmacy_call),
                        icon = Icons.Filled.Call,
                        onClick = { runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                p.checkedOn?.let {
                    Text(
                        stringResource(Res.string.places_checked_on, KestelTime.ddmmyyyy(it)),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Text(
                    stringResource(Res.string.places_verify_note),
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
