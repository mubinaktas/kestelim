package app.kestelim.feature.market

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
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
import app.kestelim.resources.market_cancelled
import app.kestelim.resources.market_day_title
import app.kestelim.resources.market_directions_cd
import app.kestelim.resources.market_hours
import app.kestelim.resources.market_moved
import app.kestelim.resources.market_none_today
import app.kestelim.resources.market_none_that_day
import app.kestelim.resources.market_not_configured_body
import app.kestelim.resources.market_not_configured_title
import app.kestelim.resources.market_open_now
import app.kestelim.resources.market_other_change
import app.kestelim.resources.market_this_week
import app.kestelim.resources.market_time_changed
import app.kestelim.resources.market_title
import app.kestelim.resources.market_today_title
import app.kestelim.resources.market_transport
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_directions
import app.kestelim.resources.weekday_0
import app.kestelim.resources.weekday_1
import app.kestelim.resources.weekday_2
import app.kestelim.resources.weekday_3
import app.kestelim.resources.weekday_4
import app.kestelim.resources.weekday_5
import app.kestelim.resources.weekday_6
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

private val WEEKDAYS = listOf(
    Res.string.weekday_0, Res.string.weekday_1, Res.string.weekday_2, Res.string.weekday_3,
    Res.string.weekday_4, Res.string.weekday_5, Res.string.weekday_6,
)

/** Neighbourhood markets (CLAUDE.md §6.6): today first, then the rest of the week. */
@Composable
fun MarketScreen(
    viewModel: MarketViewModel,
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

    ScreenScaffold(title = stringResource(Res.string.market_title), onBack = onBack) { padding ->
        val now = state.now
        when {
            state.hasContent && now != null -> MarketContent(state, now, padding)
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
private fun MarketContent(state: MarketUiState, now: Instant, padding: PaddingValues) {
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
        if (!state.configured) {
            item {
                InfoBanner(
                    title = stringResource(Res.string.market_not_configured_title),
                    body = stringResource(Res.string.market_not_configured_body),
                    tone = StatusTone.INFO,
                )
            }
            return@LazyColumn
        }

        item { SectionHeader(stringResource(Res.string.market_today_title)) }
        val today = state.today?.markets.orEmpty()
        if (today.isEmpty()) {
            item { EmptyState(stringResource(Res.string.market_none_today)) }
        }
        items(today, key = { "today-" + it.id }) { MarketCard(it, now) }

        if (state.laterDays.isNotEmpty()) {
            item { SectionHeader(stringResource(Res.string.market_this_week)) }
        }
        state.laterDays.forEach { day ->
            item(key = "day-" + day.date) {
                Text(
                    stringResource(Res.string.market_day_title, weekdayName(day.weekday), KestelTime.ddmmyyyy(day.date)),
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.padding(top = Spacing.s),
                )
            }
            if (day.markets.isEmpty()) {
                item(key = "empty-" + day.date) {
                    Text(
                        stringResource(Res.string.market_none_that_day),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            items(day.markets, key = { day.date.toString() + it.id }) { MarketCard(it, now) }
        }
    }
}

@Composable
private fun weekdayName(weekday: Int): String = WEEKDAYS.getOrNull(weekday)?.let { stringResource(it) } ?: ""

@Composable
fun MarketCard(market: MarketDay, now: Instant, modifier: Modifier = Modifier) {
    val uriHandler = LocalUriHandler.current
    ElevatedCard(modifier = modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(market.name, style = MaterialTheme.typography.titleMedium)
            market.neighborhoodName?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
            if (market.status.isNotice) {
                // Cancellations and moves are the most important thing on the card (CLAUDE.md §6.6).
                InfoBanner(
                    title = stringResource(market.status.title()),
                    body = market.note,
                    tone = if (market.status == MarketStatus.CANCELLED) StatusTone.ERROR else StatusTone.WARNING,
                )
            } else if (market.isOpenAt(now)) {
                StatusBadge(stringResource(Res.string.market_open_now), StatusTone.SUCCESS)
            }
            if (market.status != MarketStatus.CANCELLED) {
                if (market.opensAtLocal != null && market.closesAtLocal != null) {
                    Text(
                        stringResource(Res.string.market_hours, market.opensAtLocal, market.closesAtLocal),
                        style = MaterialTheme.typography.bodyLarge,
                    )
                }
                Text(market.address, style = MaterialTheme.typography.bodyLarge)
                market.transportInfo?.let {
                    Text(
                        stringResource(Res.string.market_transport, it),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (market.lat != null && market.lng != null) {
                    val cd = stringResource(Res.string.market_directions_cd, market.name)
                    SecondaryButton(
                        text = stringResource(Res.string.pharmacy_directions),
                        icon = Icons.Filled.LocationOn,
                        onClick = { runCatching { uriHandler.openUri(ExternalLinks.directions(market.lat, market.lng, market.name)) } },
                        modifier = Modifier.semantics { contentDescription = cd },
                    )
                }
            }
        }
    }
}

private fun MarketStatus.title(): StringResource = when (this) {
    MarketStatus.CANCELLED -> Res.string.market_cancelled
    MarketStatus.MOVED -> Res.string.market_moved
    MarketStatus.TIME_CHANGED -> Res.string.market_time_changed
    MarketStatus.SCHEDULED, MarketStatus.OTHER -> Res.string.market_other_change
}
