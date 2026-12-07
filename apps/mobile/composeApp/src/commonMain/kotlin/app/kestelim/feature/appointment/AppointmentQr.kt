package app.kestelim.feature.appointment

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.appt_qr_cd
import app.kestelim.resources.appt_qr_hint
import app.kestelim.ui.theme.Spacing
import io.github.alexzhirkevich.qrose.rememberQrCodePainter
import org.jetbrains.compose.resources.stringResource

/**
 * QR of the server's `qrPayload`, scanned at the desk (CLAUDE.md §6.3). Always black on white with
 * a quiet zone, also in dark theme: scanners need the contrast.
 */
@Composable
fun AppointmentQr(payload: String, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        Box(modifier = Modifier.background(Color.White, MaterialTheme.shapes.medium).padding(Spacing.l)) {
            Image(
                painter = rememberQrCodePainter(payload),
                contentDescription = stringResource(Res.string.appt_qr_cd),
                modifier = Modifier.size(QR_SIZE),
            )
        }
        Text(stringResource(Res.string.appt_qr_hint), style = MaterialTheme.typography.bodyMedium)
    }
}

private val QR_SIZE = 220.dp
