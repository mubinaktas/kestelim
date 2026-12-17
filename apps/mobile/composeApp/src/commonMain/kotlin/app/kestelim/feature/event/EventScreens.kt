package app.kestelim.feature.event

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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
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
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.event_cancelled_reason
import app.kestelim.resources.event_free
import app.kestelim.resources.event_organizer
import app.kestelim.resources.event_remind_1440
import app.kestelim.resources.event_remind_180
import app.kestelim.resources.event_remind_60
import app.kestelim.resources.event_remind_at
import app.kestelim.resources.event_remind_login
import app.kestelim.resources.event_remind_push_note
import app.kestelim.resources.event_remind_remove
import app.kestelim.resources.event_remind_title
import app.kestelim.resources.event_remind_unavailable
import app.kestelim.resources.event_time
import app.kestelim.resources.event_website
import app.kestelim.resources.events_empty
import app.kestelim.resources.events_title
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_call
import app.kestelim.resources.pharmacy_directions
import app.kestelim.resources.booking_go_login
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
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** Concerts, festivals, culture, sports … (CLAUDE.md §6.7); public, works offline from the saved list. */
@Composable
fun EventsScreen(
    viewModel: EventsViewModel,
    onOpen: (String) -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.events_title), onBack = onBack) { padding ->
        val items = state.content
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
                if (items.isEmpty()) item { EmptyState(stringResource(Res.string.events_empty)) }
                items(items, key = { it.id }) { EventRow(it, now, onClick = { onOpen(it.id) }) }
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(apiErrorMessage(error), viewModel::refresh, Modifier.padding(padding), onCallAlternative)
            }
        }
    }
}

@Composable
private fun EventRow(e: Event, now: Instant, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                val status = e.statusAt(now)
                if (status != EventStatus.UPCOMING) StatusBadge(stringResource(status.label), status.tone)
                StatusBadge(stringResource(e.category.label), StatusTone.NEUTRAL)
            }
            Text(e.title, style = MaterialTheme.typography.titleMedium)
            Text(timeText(e), style = MaterialTheme.typography.bodyLarge)
            Text(
                listOfNotNull(e.venueName, e.neighborhoodName).joinToString(", "),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun timeText(e: Event): String = stringResource(
    Res.string.event_time,
    dayLabel(KestelTime.date(e.startsAt)),
    KestelTime.hhmm(e.startsAt),
    KestelTime.hhmm(e.effectiveEnd),
)

@Composable
fun EventDetailScreen(
    viewModel: EventDetailViewModel,
    reminder: EventReminderViewModel,
    onLogin: () -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.events_title), onBack = onBack) { padding ->
        val e = state.content
        val now = state.now
        when {
            e != null && now != null -> Column(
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
                val status = e.statusAt(now)
                StatusBadge(stringResource(status.label), status.tone)
                Text(e.title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
                if (status == EventStatus.CANCELLED) {
                    InfoBanner(
                        title = stringResource(EventStatus.CANCELLED.label),
                        body = e.cancelReason?.let { stringResource(Res.string.event_cancelled_reason, it) },
                        tone = StatusTone.ERROR,
                    )
                }
                Text(timeText(e), style = MaterialTheme.typography.titleMedium)
                Text(
                    listOfNotNull(e.venueName, e.address, e.neighborhoodName).joinToString("\n"),
                    style = MaterialTheme.typography.bodyLarge,
                )
                Text(stringResource(Res.string.event_organizer, e.organizer), style = MaterialTheme.typography.bodyMedium)
                Text(
                    if (e.isFree) stringResource(Res.string.event_free) else e.priceNote.orEmpty(),
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(e.description, style = MaterialTheme.typography.bodyLarge)
                if (e.lat != null && e.lng != null) {
                    SecondaryButton(
                        text = stringResource(Res.string.pharmacy_directions),
                        icon = Icons.Filled.LocationOn,
                        onClick = { runCatching { uriHandler.openUri(ExternalLinks.directions(e.lat, e.lng, e.venueName)) } },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                e.contactPhone?.let { phone ->
                    SecondaryButton(
                        text = stringResource(Res.string.pharmacy_call),
                        icon = Icons.Filled.Call,
                        onClick = { runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                e.externalUrl?.let { url ->
                    SecondaryButton(
                        text = stringResource(Res.string.event_website),
                        icon = Icons.Filled.Info,
                        onClick = { runCatching { uriHandler.openUri(url) } },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                ReminderSection(reminder, e.reminderOptions(now), now, onLogin)
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(apiErrorMessage(error), viewModel::refresh, Modifier.padding(padding), onCallAlternative)
            }
        }
    }
}

@Composable
private fun ReminderSection(viewModel: EventReminderViewModel, options: List<ReminderOption>, now: Instant, onLogin: () -> Unit) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    SectionHeader(stringResource(Res.string.event_remind_title))
    when {
        options.isEmpty() && state.current == null -> Text(
            stringResource(Res.string.event_remind_unavailable),
            style = MaterialTheme.typography.bodyMedium,
        )
        !state.loggedIn -> {
            Text(stringResource(Res.string.event_remind_login), style = MaterialTheme.typography.bodyMedium)
            PrimaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
        }
        state.isLoading -> LoadingState()
        else -> {
            options.forEach { option ->
                val selected = state.current == option
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = Sizes.minTouchTarget)
                        .selectable(selected = selected, enabled = !state.isSaving, role = Role.RadioButton) { viewModel.choose(option) },
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                ) {
                    RadioButton(selected = selected, onClick = null)
                    Text(stringResource(option.label), style = MaterialTheme.typography.bodyLarge)
                }
            }
            state.remindAt?.let {
                Text(stringResource(Res.string.event_remind_at, relativeDateTime(it, now)), style = MaterialTheme.typography.bodyMedium)
            }
            if (state.current != null) {
                SecondaryButton(stringResource(Res.string.event_remind_remove), viewModel::remove, Modifier.fillMaxWidth(), enabled = !state.isSaving)
            }
            Text(
                stringResource(Res.string.event_remind_push_note),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
    state.error?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) }
}

private val ReminderOption.label: StringResource
    get() = when (this) {
        ReminderOption.ONE_HOUR -> Res.string.event_remind_60
        ReminderOption.THREE_HOURS -> Res.string.event_remind_180
        ReminderOption.ONE_DAY -> Res.string.event_remind_1440
    }
