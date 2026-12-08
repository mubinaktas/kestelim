package app.kestelim.feature.appointment

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import app.kestelim.resources.Res
import app.kestelim.resources.action_call_alternative
import app.kestelim.resources.appointments_intro
import app.kestelim.resources.appointments_new
import app.kestelim.resources.appointments_phone_alt
import app.kestelim.resources.nav_appointments
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/** Randevu tab. The phone route always stays open for people who cannot use the app (CLAUDE.md §9). */
@Composable
fun AppointmentsHomeScreen(
    onNew: () -> Unit,
    onCallAlternative: () -> Unit,
    modifier: Modifier = Modifier,
    mine: @Composable () -> Unit = {},
) {
    Column(
        modifier = modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(Spacing.xl),
        verticalArrangement = Arrangement.spacedBy(Spacing.l),
    ) {
        Text(
            stringResource(Res.string.nav_appointments),
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.semantics { heading() },
        )
        Text(stringResource(Res.string.appointments_intro), style = MaterialTheme.typography.bodyLarge)
        PrimaryButton(
            text = stringResource(Res.string.appointments_new),
            icon = Icons.Filled.Add,
            onClick = onNew,
            modifier = Modifier.fillMaxWidth(),
        )
        mine()
        Text(
            stringResource(Res.string.appointments_phone_alt),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        SecondaryButton(
            text = stringResource(Res.string.action_call_alternative),
            icon = Icons.Filled.Phone,
            onClick = onCallAlternative,
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
