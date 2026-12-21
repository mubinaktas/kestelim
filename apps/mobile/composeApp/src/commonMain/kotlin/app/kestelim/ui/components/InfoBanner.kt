package app.kestelim.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.ButtonDefaults
import androidx.compose.foundation.layout.heightIn
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import app.kestelim.resources.Res
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

/**
 * Full-width message, e.g. "Bu bilgi güncel olmayabilir" (stale pharmacy data, CLAUDE.md §6.5)
 * or a market cancellation (§6.6). Optional action such as "Eczacı Odası'nı ara".
 */
@Composable
fun InfoBanner(
    title: String,
    tone: StatusTone,
    modifier: Modifier = Modifier,
    body: String? = null,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    val colors = tone.colors()
    Card(
        modifier = modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = colors.container, contentColor = colors.onContainer),
    ) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Row(
                modifier = Modifier.semantics(mergeDescendants = true) {},
                horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                verticalAlignment = Alignment.Top,
            ) {
                tone.icon?.let { Icon(it, contentDescription = null, modifier = Modifier.size(Sizes.icon)) }
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    Text(title, style = MaterialTheme.typography.titleMedium)
                    body?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                }
            }
            if (actionLabel != null && onAction != null) {
                TextButton(
                    onClick = onAction,
                    modifier = Modifier.align(Alignment.End).heightIn(min = Sizes.minTouchTarget),
                    colors = ButtonDefaults.textButtonColors(contentColor = colors.onContainer),
                ) {
                    Text(actionLabel, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

/** "İnternet bağlantısı yok" notice shown above content that comes from the copy saved on the phone. */
@Composable
fun OfflineSavedBanner(savedAt: Instant, now: Instant, modifier: Modifier = Modifier) {
    InfoBanner(
        title = stringResource(Res.string.offline_saved_title),
        body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
        tone = StatusTone.INFO,
        modifier = modifier,
    )
}
