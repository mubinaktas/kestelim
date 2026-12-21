package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.web_cd_call
import app.kestelim.resources.web_offline_notice
import app.kestelim.resources.web_open_original
import app.kestelim.resources.web_source_line
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.state.ContentState
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/**
 * Standard body for a page read from the official site: loading, error with retry, the offline notice when the
 * saved copy is shown, the list, and always a source line with the original address (K-184, K-183).
 */
@Composable
fun <T> WebContent(
    viewModel: WebContentViewModel<T>,
    sourceUrl: String,
    fetchedAtMs: (T) -> Long?,
    modifier: Modifier = Modifier,
    body: LazyListScope.(T) -> Unit,
) {
    val state: ContentState<T> by viewModel.state.collectAsStateWithLifecycle()
    val content = state.content
    when {
        content == null && state.isLoading -> Column(
            modifier.padding(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) { repeat(4) { SkeletonCard() } }
        content == null -> ErrorState(
            message = state.error?.let { apiErrorMessage(it) }.orEmpty(),
            onRetry = viewModel::refresh,
            modifier = modifier,
        )
        else -> LazyColumn(
            modifier = modifier,
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            state.offlineSavedAt?.let { saved ->
                item {
                    InfoBanner(
                        title = stringResource(Res.string.web_offline_notice, savedAtText(saved)),
                        tone = StatusTone.WARNING,
                    )
                }
            }
            body(content)
            item { SourceLine(sourceUrl, fetchedAtMs(content)) }
        }
    }
}

private fun savedAtText(at: Instant): String = KestelTime.ddmmyyyy(KestelTime.date(at)) + " " + KestelTime.hhmm(at)

@Composable
fun SourceLine(url: String, fetchedAtMs: Long?) {
    val browser = LocalInAppBrowser.current
    val time = fetchedAtMs?.let { savedAtText(Instant.fromEpochMilliseconds(it)) }.orEmpty()
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(
            stringResource(Res.string.web_source_line, time),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f),
        )
        IconButton(onClick = { browser.open(url) }, modifier = Modifier.size(Sizes.minTouchTarget)) {
            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = stringResource(Res.string.web_open_original))
        }
    }
}

/** A tappable card in the site's style: 15 px corners, soft shadow, main-colour title. */
@Composable
fun WebCard(onClick: (() -> Unit)?, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)
    val elevation = CardDefaults.cardElevation(defaultElevation = androidx.compose.ui.unit.Dp(2f))
    if (onClick != null) {
        Card(onClick = onClick, modifier = modifier.fillMaxWidth().heightIn(min = Sizes.minTouchTarget), colors = colors, elevation = elevation) {
            Column(Modifier.padding(Spacing.l)) { content() }
        }
    } else {
        Card(modifier = modifier.fillMaxWidth(), colors = colors, elevation = elevation) {
            Column(Modifier.padding(Spacing.l)) { content() }
        }
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.primary,
        modifier = modifier.padding(top = Spacing.s).semantics { heading() },
    )
}

@Composable
fun CallButton(number: String) {
    val uri = LocalUriHandler.current
    val label = stringResource(Res.string.web_cd_call, number)
    IconButton(
        onClick = { runCatching { uri.openUri(ExternalLinks.tel(number)) } },
        modifier = Modifier.size(Sizes.minTouchTarget).semantics { contentDescription = label },
    ) {
        Icon(Icons.Filled.Phone, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
    }
}
