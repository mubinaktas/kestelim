package app.kestelim.feature.announcement

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.Res
import app.kestelim.resources.announcement_ended
import app.kestelim.resources.announcement_published
import app.kestelim.resources.announcement_until
import app.kestelim.resources.announcements_empty
import app.kestelim.resources.announcements_load_more
import app.kestelim.resources.announcements_title
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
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
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/** Announcements, outages and events (CLAUDE.md §6.7); urgent ones come first from the API. */
@Composable
fun AnnouncementsScreen(
    viewModel: AnnouncementsViewModel,
    onOpen: (String) -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.announcements_title), onBack = onBack) { padding ->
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
                if (items.isEmpty()) item { EmptyState(stringResource(Res.string.announcements_empty)) }
                items(items, key = { it.id }) { AnnouncementRow(it, now, onClick = { onOpen(it.id) }) }
                state.loadMoreError?.let { error ->
                    item { InfoBanner(title = apiErrorMessage(error), tone = StatusTone.ERROR) }
                }
                if (state.canLoadMore) {
                    item {
                        SecondaryButton(
                            text = stringResource(Res.string.announcements_load_more),
                            onClick = viewModel::loadMore,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
                if (state.isLoadingMore) item { LoadingState() }
            }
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
private fun AnnouncementRow(a: Announcement, now: Instant, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            StatusBadge(stringResource(a.type.label), a.type.tone)
            Text(a.title, style = MaterialTheme.typography.titleMedium)
            Text(a.body, style = MaterialTheme.typography.bodyMedium, maxLines = 3, overflow = TextOverflow.Ellipsis)
            Text(
                stringResource(Res.string.announcement_published, relativeDateTime(a.publishStartAt, now)),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
fun AnnouncementDetailScreen(
    viewModel: AnnouncementDetailViewModel,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.announcements_title), onBack = onBack) { padding ->
        val a = state.content
        val now = state.now
        when {
            a != null && now != null -> Column(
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
                StatusBadge(stringResource(a.type.label), a.type.tone)
                Text(a.title, style = MaterialTheme.typography.headlineSmall)
                if (!a.isActiveAt(now)) {
                    InfoBanner(title = stringResource(Res.string.announcement_ended), tone = StatusTone.NEUTRAL)
                }
                Text(
                    stringResource(Res.string.announcement_published, relativeDateTime(a.publishStartAt, now)),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                a.publishEndAt?.let {
                    Text(
                        stringResource(Res.string.announcement_until, relativeDateTime(it, now)),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Text(a.body, style = MaterialTheme.typography.bodyLarge)
            }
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
