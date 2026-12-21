package app.kestelim.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import app.kestelim.resources.Res
import app.kestelim.resources.action_call_alternative
import app.kestelim.resources.action_retry
import app.kestelim.resources.error_state_title
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/**
 * Error screen without a dead end (CLAUDE.md §9): always "try again", and — where the screen
 * has one — a phone alternative so the citizen can still get the service.
 *
 * [fullScreen] is for a screen whose whole body is the error: it scrolls (so nothing is cut off
 * at 200% font size) and keeps the screen margin. Leave it off when the error sits inside
 * another list or scrolling column, which already provide both.
 */
@Composable
fun ErrorState(
    message: String,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
    onCallAlternative: (() -> Unit)? = null,
    fullScreen: Boolean = false,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .then(if (fullScreen) Modifier.fillMaxHeight().verticalScroll(rememberScrollState()).padding(Spacing.l) else Modifier),
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Text(
            stringResource(Res.string.error_state_title),
            style = MaterialTheme.typography.headlineSmall,
            modifier = Modifier.semantics { heading() },
        )
        Text(message, style = MaterialTheme.typography.bodyLarge)
        PrimaryButton(
            text = stringResource(Res.string.action_retry),
            onClick = onRetry,
            icon = Icons.Filled.Refresh,
            modifier = Modifier.fillMaxWidth(),
        )
        onCallAlternative?.let {
            SecondaryButton(
                text = stringResource(Res.string.action_call_alternative),
                onClick = it,
                icon = Icons.Filled.Phone,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}
