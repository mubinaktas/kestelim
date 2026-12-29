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
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Duration.Companion.seconds
import kotlin.time.Clock
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.remote.ApiError
import app.kestelim.resources.Res
import app.kestelim.resources.web_cd_call
import app.kestelim.resources.web_offline_notice
import app.kestelim.resources.web_open_on_site
import app.kestelim.resources.web_page_unavailable
import app.kestelim.resources.web_page_unreadable
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.state.ContentState
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import org.jetbrains.compose.resources.stringResource

/**
 * Standard body for a page read from the official site: page title, loading, error with retry, the offline notice
 * when the saved copy is shown, the list (K-184). Like the site, it shows no source line; [sourceUrl] is offered
 * when a page cannot be shown (K-193).
 * The title scrolls with the list, so the content has the whole screen. Pull down to refresh.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun <T> WebContent(
    viewModel: WebContentViewModel<T>,
    sourceUrl: String,
    modifier: Modifier = Modifier,
    title: String? = null,
    showBack: Boolean = true,
    body: LazyListScope.(T) -> Unit,
) {
    val state: ContentState<T> by viewModel.state.collectAsStateWithLifecycle()
    val content = state.content
    RetryOnReturn(viewModel)
    val browser = LocalInAppBrowser.current
    PullToRefreshBox(
        isRefreshing = state.isLoading && content != null,
        onRefresh = viewModel::refresh,
        modifier = modifier.fillMaxSize(),
    ) {
        LazyColumn(
            Modifier.fillMaxSize(),
            state = rememberScreenListState(),
            contentPadding = PaddingValues(bottom = Spacing.l, top = if (title == null) Spacing.l else 0.dp),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            if (title != null) item(key = "header") { PageHeader(title, showBack = showBack) }
            when {
                content == null && state.isLoading -> items(4) { SkeletonCard(Modifier.pageSide()) }
                content == null -> item {
                    Column(Modifier.pageSide()) {
                        val message = when (state.error?.kind) {
                            // The page loaded but is not one the app can lay out: the municipality's own page has it.
                            ApiError.Kind.UNKNOWN -> stringResource(Res.string.web_page_unreadable)
                            ApiError.Kind.SERVER -> stringResource(Res.string.web_page_unavailable)
                            else -> state.error?.let { apiErrorMessage(it) }.orEmpty()
                        }
                        LoadError(message = message, onRetry = viewModel::refresh)
                        NavyButton(
                            stringResource(Res.string.web_open_on_site),
                            onClick = { browser.open(sourceUrl) },
                            icon = WebIcons.OpenInNew,
                        )
                    }
                }
                else -> {
                    state.offlineSavedAt?.let { saved ->
                        padded { OfflineNotice(saved) }
                    }
                    body(content)
                }
            }
        }
    }
}

/**
 * Reads again when the screen is shown or the app comes back to the front and the last try failed: the
 * connection has often returned by then (K-195). While the screen stays open it tries a few more times by itself,
 * ever more slowly (K-199). Pages the app cannot lay out are not asked for again.
 */
@Composable
internal fun RetryOnReturn(viewModel: WebContentViewModel<*>) {
    // An app left open since the morning reads its page again in the evening (K-216).
    val readAt = remember(viewModel) { mutableStateOf(Clock.System.now()) }
    LaunchedEffect(viewModel) { viewModel.state.collect { if (it.isLoading) readAt.value = Clock.System.now() } }
    LifecycleResumeEffect(viewModel) {
        val now = viewModel.state.value
        val old = Clock.System.now() - readAt.value > 20.minutes
        val failed = now.error != null && now.error.kind != ApiError.Kind.UNKNOWN
        if (!now.isLoading && (failed || old || now.offlineSavedAt != null)) viewModel.refresh()
        onPauseOrDispose {}
    }
    val state by viewModel.state.collectAsStateWithLifecycle()
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var tries by remember(viewModel) { mutableIntStateOf(0) }
    val unreachable = state.error?.kind == ApiError.Kind.NETWORK || (state.error?.kind == ApiError.Kind.SERVER && state.error?.code != "HTTP_404") || state.offlineSavedAt != null
    // [tries] is a key because a try that fails at once may never be seen as "loading".
    LaunchedEffect(viewModel, state.isLoading, unreachable, tries) {
        if (state.isLoading) return@LaunchedEffect
        if (!unreachable) {
            tries = 0
        } else if (tries < RetryAfterMs.size) {
            delay(RetryAfterMs[tries])
            lifecycle.currentStateFlow.first { it == Lifecycle.State.RESUMED }
            tries++
            if (!viewModel.state.value.isLoading) viewModel.refresh()
        }
    }
}

/** What changes by itself is read again every quarter of an hour while its screen is open: who is on duty, the weather, the prayer times (K-291). */
@Composable
internal fun KeepFresh(vararg viewModels: WebContentViewModel<*>) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(lifecycle, *viewModels) {
        while (true) {
            delay(15.minutes + 5.seconds)
            lifecycle.currentStateFlow.first { it == Lifecycle.State.RESUMED }
            viewModels.forEach { if (!it.state.value.isLoading) it.refresh() }
        }
    }
}

private val RetryAfterMs = listOf(5_000L, 15_000L, 45_000L)

/** Says that the copy saved on the phone is shown, and from when. */
@Composable
internal fun OfflineNotice(savedAt: Instant) = InfoBanner(title = stringResource(Res.string.web_offline_notice, savedAtText(savedAt)), tone = StatusTone.WARNING)

/** A list entry with the page's side margins. */
fun LazyListScope.padded(key: Any? = null, content: @Composable LazyItemScope.() -> Unit) = item(key = key) {
    Column(Modifier.pageSide().fillMaxWidth()) { content() }
}

/**
 * One item per entry. Two items with the same key close the app, and what the site lists twice is not in our hands:
 * the second one gets a key of its own (K-209).
 */
fun <T> LazyListScope.rows(entries: List<T>, key: (T) -> String, content: @Composable LazyItemScope.(T) -> Unit) {
    val keys = distinctKeys(entries.map(key))
    items(entries.size, key = { keys[it] }) { content(entries[it]) }
}

internal fun distinctKeys(keys: List<String>): List<String> {
    val seen = HashSet<String>()
    return keys.mapIndexed { i, k -> 
        var own = k
        while (!seen.add(own)) own += "#$i"
        own
    }
}

internal fun savedAtText(at: Instant): String = KestelTime.ddmmyyyy(KestelTime.date(at)) + " " + KestelTime.hhmm(at)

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
