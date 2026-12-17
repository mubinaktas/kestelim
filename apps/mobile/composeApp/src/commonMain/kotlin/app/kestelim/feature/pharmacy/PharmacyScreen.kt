package app.kestelim.feature.pharmacy

import app.kestelim.core.location.Geo
import app.kestelim.core.location.rememberLocationProvider
import app.kestelim.feature.places.NearestState
import app.kestelim.resources.places_distance
import app.kestelim.resources.places_nearest
import app.kestelim.resources.places_nearest_off
import app.kestelim.resources.places_nearest_locating
import app.kestelim.resources.places_nearest_denied
import app.kestelim.resources.places_nearest_unavailable
import app.kestelim.resources.pharmacy_nearest_on
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_call
import app.kestelim.resources.pharmacy_call_cd
import app.kestelim.resources.pharmacy_data_time
import app.kestelim.resources.pharmacy_data_time_unknown
import app.kestelim.resources.pharmacy_directions
import app.kestelim.resources.pharmacy_directions_cd
import app.kestelim.resources.pharmacy_empty
import app.kestelim.resources.pharmacy_hours
import app.kestelim.resources.pharmacy_hours_next_day
import app.kestelim.resources.pharmacy_on_duty_now
import app.kestelim.resources.pharmacy_open_source
import app.kestelim.resources.pharmacy_source
import app.kestelim.resources.pharmacy_stale_body
import app.kestelim.resources.pharmacy_stale_title
import app.kestelim.resources.pharmacy_starts_at
import app.kestelim.resources.pharmacy_title
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** Duty pharmacies (CLAUDE.md §6.5). The map view comes later; the list works offline. */
@Composable
fun PharmacyScreen(
    viewModel: PharmacyViewModel,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LaunchedEffect(viewModel) {
        while (true) {
            delay(60_000)
            viewModel.tick()
        }
    }

    ScreenScaffold(title = stringResource(Res.string.pharmacy_title), onBack = onBack) { padding ->
        val listing = state.listing
        val now = state.now
        when {
            listing != null && now != null -> PharmacyList(state, listing, now, padding, viewModel)
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(
                    message = apiErrorMessage(error),
                    onRetry = viewModel::refresh,
                    onCallAlternative = onCallAlternative,
                    modifier = Modifier.padding(padding),
                )
            }
        }
    }
}

@Composable
private fun PharmacyList(state: PharmacyUiState, listing: DutyListing, now: Instant, padding: PaddingValues, viewModel: PharmacyViewModel) {
    val uriHandler = LocalUriHandler.current
    val provider = rememberLocationProvider()
    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(padding),
        contentPadding = PaddingValues(Spacing.l),
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(
                    listing.dataUpdatedAt?.let { stringResource(Res.string.pharmacy_data_time, relativeDateTime(it, now)) }
                        ?: stringResource(Res.string.pharmacy_data_time_unknown),
                    style = MaterialTheme.typography.titleSmall,
                )
                Text(
                    stringResource(Res.string.pharmacy_source, listing.sourceName),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        state.offlineSavedAt?.let { savedAt ->
            item {
                InfoBanner(
                    title = stringResource(Res.string.offline_saved_title),
                    body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                    tone = StatusTone.INFO,
                )
            }
        }
        if (state.isStale) {
            item {
                InfoBanner(
                    title = stringResource(Res.string.pharmacy_stale_title),
                    body = stringResource(Res.string.pharmacy_stale_body),
                    tone = StatusTone.WARNING,
                    actionLabel = stringResource(Res.string.pharmacy_open_source),
                    onAction = { runCatching { uriHandler.openUri(listing.sourceUrl) } },
                )
            }
        }
        if (state.visible.isEmpty()) {
            item { EmptyState(stringResource(Res.string.pharmacy_empty)) }
        } else {
            item { NearestControl(state, onFind = { viewModel.findNearest(provider) }, onStop = viewModel::stopNearest) }
        }
        items(state.visible, key = { it.id + it.startsAt }) { pharmacy ->
            val distance = state.origin?.let { NearestPharmacy.distance(pharmacy, it) }
            PharmacyCard(pharmacy, now, distance, onOpen = { runCatching { uriHandler.openUri(it) } })
        }
    }
}

/** Same wording as the places screen; on-duty-now pharmacies stay on top (K-136). */
@Composable
private fun NearestControl(state: PharmacyUiState, onFind: () -> Unit, onStop: () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        if (state.nearest == NearestState.ON) {
            SecondaryButton(stringResource(Res.string.places_nearest_off), onStop, Modifier.fillMaxWidth())
            Text(stringResource(Res.string.pharmacy_nearest_on), style = MaterialTheme.typography.bodyMedium)
        } else {
            SecondaryButton(
                stringResource(Res.string.places_nearest),
                onFind,
                Modifier.fillMaxWidth(),
                enabled = state.nearest != NearestState.LOCATING,
                icon = Icons.Filled.LocationOn,
            )
        }
        when (state.nearest) {
            NearestState.LOCATING -> Text(stringResource(Res.string.places_nearest_locating), style = MaterialTheme.typography.bodyMedium)
            NearestState.DENIED -> InfoBanner(title = stringResource(Res.string.places_nearest_denied), tone = StatusTone.INFO)
            NearestState.UNAVAILABLE -> InfoBanner(title = stringResource(Res.string.places_nearest_unavailable), tone = StatusTone.INFO)
            else -> Unit
        }
    }
}

@Composable
private fun PharmacyCard(pharmacy: DutyPharmacy, now: Instant, distance: Double?, onOpen: (String) -> Unit) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(pharmacy.name, style = MaterialTheme.typography.titleMedium)
            distance?.let { Text(stringResource(Res.string.places_distance, Geo.formatDistance(it)), style = MaterialTheme.typography.bodyLarge) }
            if (pharmacy.isOnDutyAt(now)) {
                StatusBadge(stringResource(Res.string.pharmacy_on_duty_now), StatusTone.SUCCESS)
            } else {
                StatusBadge(stringResource(Res.string.pharmacy_starts_at, KestelTime.hhmm(pharmacy.startsAt)), StatusTone.NEUTRAL)
            }
            Text(
                if (pharmacy.endsNextDay) {
                    stringResource(Res.string.pharmacy_hours_next_day, KestelTime.hhmm(pharmacy.startsAt), KestelTime.hhmm(pharmacy.endsAt))
                } else {
                    stringResource(Res.string.pharmacy_hours, KestelTime.hhmm(pharmacy.startsAt), KestelTime.hhmm(pharmacy.endsAt))
                },
                style = MaterialTheme.typography.bodyMedium,
            )
            Text(pharmacy.address, style = MaterialTheme.typography.bodyLarge)
            pharmacy.addressNote?.let {
                Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (pharmacy.phones.isNotEmpty()) {
                Text(pharmacy.phones.joinToString(" · "), style = MaterialTheme.typography.bodyMedium)
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                pharmacy.phones.firstOrNull()?.let { phone ->
                    val cd = stringResource(Res.string.pharmacy_call_cd, pharmacy.name)
                    PrimaryButton(
                        text = stringResource(Res.string.pharmacy_call),
                        icon = Icons.Filled.Call,
                        onClick = { onOpen(ExternalLinks.tel(phone)) },
                        modifier = Modifier.semantics { contentDescription = cd },
                    )
                }
                if (pharmacy.lat != null && pharmacy.lng != null) {
                    val cd = stringResource(Res.string.pharmacy_directions_cd, pharmacy.name)
                    SecondaryButton(
                        text = stringResource(Res.string.pharmacy_directions),
                        icon = Icons.Filled.LocationOn,
                        onClick = { onOpen(ExternalLinks.directions(pharmacy.lat, pharmacy.lng, pharmacy.name)) },
                        modifier = Modifier.semantics { contentDescription = cd },
                    )
                }
            }
        }
    }
}
