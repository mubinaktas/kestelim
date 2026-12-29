package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.repeatOnLifecycle
import app.kestelim.core.push.NotificationPermission
import app.kestelim.core.push.rememberNotificationPermission
import app.kestelim.resources.Res
import app.kestelim.resources.web_alerts_off
import app.kestelim.resources.web_alerts_on
import app.kestelim.resources.web_alerts_body
import app.kestelim.resources.web_alerts_denied
import app.kestelim.resources.web_alerts_denied_body
import app.kestelim.resources.web_alerts_not_now
import app.kestelim.resources.web_alerts_settings
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.NewsAlerts
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.stringResource

/** The switch of the whole (K-203). The phone's permission is asked only when the user turns it on. */
@Composable
internal fun AlertsLine(alerts: NewsAlerts, permission: NotificationPermission = rememberNotificationPermission()) {
    val wanted by alerts.on.collectAsStateWithLifecycle()
    var granted by remember { mutableStateOf(true) }
    var refused by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val owner = LocalLifecycleOwner.current
    // The permission can be taken back in the phone's settings while the app is away.
    LaunchedEffect(owner, permission) { owner.lifecycle.repeatOnLifecycle(Lifecycle.State.RESUMED) { granted = permission.isGranted() } }
    val on = wanted && granted
    Row(
        Modifier.fillMaxWidth().toggleable(on, role = Role.Switch) { turnOn ->
            if (turnOn) {
                scope.launch {
                    granted = permission.request()
                    if (granted) alerts.turn(true) else refused = true
                }
            } else {
                alerts.turn(false)
            }
        }.heightIn(min = 56.dp).padding(horizontal = Spacing.l, vertical = Spacing.m),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        ArtIcon(WebIcons.Bell, 28.dp, KestelWebColors.Main)
        Column(Modifier.weight(1f)) {
            Text(stringResource(if (on) Res.string.web_alerts_on else Res.string.web_alerts_off), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            Text(stringResource(Res.string.web_alerts_body), style = MaterialTheme.typography.bodySmall, color = Color(0xFF56616C))
        }
        Switch(on, onCheckedChange = null, colors = SwitchDefaults.colors(checkedTrackColor = KestelWebColors.Main))
    }
    if (refused) {
        AlertDialog(
            onDismissRequest = { refused = false },
            title = { Text(stringResource(Res.string.web_alerts_denied)) },
            text = { Text(stringResource(Res.string.web_alerts_denied_body)) },
            confirmButton = { TextButton(onClick = { refused = false; permission.openSystemSettings() }) { Text(stringResource(Res.string.web_alerts_settings)) } },
            dismissButton = { TextButton(onClick = { refused = false }) { Text(stringResource(Res.string.web_alerts_not_now)) } },
        )
    }
}
