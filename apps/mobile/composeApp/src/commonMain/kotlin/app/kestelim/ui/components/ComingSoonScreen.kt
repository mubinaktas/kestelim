package app.kestelim.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import app.kestelim.resources.Res
import app.kestelim.resources.coming_soon_body
import app.kestelim.resources.coming_soon_title
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/**
 * Placeholder for tabs whose feature lands in a later phase. [leading] shows content that is
 * already real (e.g. the 112 callout) above the "coming soon" text.
 */
@Composable
fun ComingSoonScreen(
    title: StringResource,
    modifier: Modifier = Modifier,
    leading: (@Composable () -> Unit)? = null,
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Spacing.xl),
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Text(
            stringResource(title),
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.semantics { heading() },
        )
        leading?.invoke()
        Text(stringResource(Res.string.coming_soon_title), style = MaterialTheme.typography.titleMedium)
        Text(stringResource(Res.string.coming_soon_body), style = MaterialTheme.typography.bodyLarge)
    }
}
