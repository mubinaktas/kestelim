package app.kestelim.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.coming_soon_body
import app.kestelim.resources.coming_soon_title
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** Placeholder for tabs whose feature lands in a later phase. */
@Composable
fun ComingSoonScreen(title: StringResource, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            stringResource(title),
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.semantics { heading() },
        )
        Text(stringResource(Res.string.coming_soon_title), style = MaterialTheme.typography.titleMedium)
        Text(stringResource(Res.string.coming_soon_body), style = MaterialTheme.typography.bodyLarge)
    }
}
