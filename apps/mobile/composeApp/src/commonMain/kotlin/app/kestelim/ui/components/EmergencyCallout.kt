package app.kestelim.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import app.kestelim.resources.Res
import app.kestelim.resources.emergency_body
import app.kestelim.resources.emergency_call
import app.kestelim.resources.emergency_silent
import app.kestelim.resources.emergency_title
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/** The single emergency number in Bursa (docs/KARARLAR.md K-024). */
const val EMERGENCY_NUMBER = "112"

/**
 * Red "call 112" box shown wherever someone might report an emergency through the app
 * (complaint form, services, CLAUDE.md §6.4). The app is not an emergency channel.
 */
@Composable
fun EmergencyCallout(modifier: Modifier = Modifier) {
    val colors = StatusTone.ERROR.colors()
    val uriHandler = LocalUriHandler.current
    Card(
        modifier = modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = colors.container, contentColor = colors.onContainer),
    ) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(
                stringResource(Res.string.emergency_title),
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.semantics { heading() },
            )
            Text(stringResource(Res.string.emergency_body), style = MaterialTheme.typography.bodyMedium)
            Text(stringResource(Res.string.emergency_silent), style = MaterialTheme.typography.bodyMedium)
            PrimaryButton(
                text = stringResource(Res.string.emergency_call),
                icon = Icons.Filled.Call,
                // Opens the dialer with 112 filled in; the user presses call. Devices without a
                // dialer (some tablets) just do nothing — the number is written in the text above.
                onClick = { runCatching { uriHandler.openUri("tel:$EMERGENCY_NUMBER") } },
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.error,
                    contentColor = MaterialTheme.colorScheme.onError,
                ),
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}
