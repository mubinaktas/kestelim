package app.kestelim.web.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyItemScope
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.remote.ApiError
import app.kestelim.resources.Res
import app.kestelim.resources.web_cd_call
import app.kestelim.resources.web_offline_notice
import app.kestelim.resources.web_open_on_site
import app.kestelim.resources.web_open_original
import app.kestelim.resources.web_page_unreadable
import app.kestelim.resources.web_source_line
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.state.ContentState
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/**
 * Standard body for a page read from the official site: page title, loading, error with retry, the offline notice
 * when the saved copy is shown, the list, and always a source line with the original address (K-184, K-183).
 * The title scrolls with the list, so the content has the whole screen. Pull down to refresh.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun <T> WebContent(
    viewModel: WebContentViewModel<T>,
    sourceUrl: String,
    fetchedAtMs: (T) -> Long?,
    modifier: Modifier = Modifier,
    title: String? = null,
    showBack: Boolean = true,
    body: LazyListScope.(T) -> Unit,
) {
    val state: ContentState<T> by viewModel.state.collectAsStateWithLifecycle()
    val content = state.content
    val browser = LocalInAppBrowser.current
    PullToRefreshBox(
        isRefreshing = state.isLoading && content != null,
        onRefresh = viewModel::refresh,
        modifier = modifier.fillMaxSize(),
    ) {
        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = Spacing.l, top = if (title == null) Spacing.l else 0.dp),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            if (title != null) item(key = "header") { PageHeader(title, showBack = showBack) }
            when {
                content == null && state.isLoading -> items(4) { SkeletonCard(Modifier.padding(horizontal = Spacing.l)) }
                content == null -> item {
                    Column {
                        val message = when (state.error?.kind) {
                            // The page loaded but is not one the app can lay out: the municipality's own page has it.
                            ApiError.Kind.UNKNOWN -> stringResource(Res.string.web_page_unreadable)
                            else -> state.error?.let { apiErrorMessage(it) }.orEmpty()
                        }
                        ErrorState(message = message, onRetry = viewModel::refresh)
                        NavyButton(
                            stringResource(Res.string.web_open_on_site),
                            onClick = { browser.open(sourceUrl) },
                            icon = WebIcons.OpenInNew,
                            modifier = Modifier.padding(horizontal = Spacing.l),
                        )
                    }
                }
                else -> {
                    state.offlineSavedAt?.let { saved ->
                        item {
                            InfoBanner(
                                title = stringResource(Res.string.web_offline_notice, savedAtText(saved)),
                                tone = StatusTone.WARNING,
                                modifier = Modifier.padding(horizontal = Spacing.l),
                            )
                        }
                    }
                    body(content)
                    item { SourceLine(sourceUrl, fetchedAtMs(content)) }
                }
            }
        }
    }
}

/** A list entry with the page's side margins. */
fun LazyListScope.padded(key: Any? = null, content: @Composable LazyItemScope.() -> Unit) = item(key = key) {
    Column(Modifier.padding(horizontal = Spacing.l)) { content() }
}

private fun savedAtText(at: Instant): String = KestelTime.ddmmyyyy(KestelTime.date(at)) + " " + KestelTime.hhmm(at)

/** "Kaynak: kestel.bel.tr" with the time it was read; opens the original page. */
@Composable
fun SourceLine(url: String, fetchedAtMs: Long?) {
    val browser = LocalInAppBrowser.current
    val time = fetchedAtMs?.let { savedAtText(Instant.fromEpochMilliseconds(it)) }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = Spacing.s)
            .clickable(role = Role.Button) { browser.open(url) }
            .heightIn(min = Sizes.minTouchTarget)
            .padding(horizontal = Spacing.s, vertical = Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        Icon(WebIcons.Link, null, tint = KestelWebColors.Main, modifier = Modifier.size(20.dp))
        Column(Modifier.weight(1f)) {
            if (time != null) {
                Text(stringResource(Res.string.web_source_line, time), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Text(stringResource(Res.string.web_open_original), style = MaterialTheme.typography.labelLarge, color = KestelWebColors.Main)
        }
    }
}

/** Title above a group of rows. */
@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.primary,
        modifier = modifier.padding(top = Spacing.s, start = Spacing.xs).semantics { heading() },
    )
}

@Composable
fun CallButton(number: String, modifier: Modifier = Modifier, container: Color = KestelWebColors.Main) {
    val uri = LocalUriHandler.current
    RoundAction(
        WebIcons.Call,
        stringResource(Res.string.web_cd_call, number),
        onClick = { runCatching { uri.openUri(ExternalLinks.tel(number)) } },
        modifier = modifier,
        container = container,
    )
}
