package app.kestelim.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.about_logo_note
import app.kestelim.resources.about_title
import app.kestelim.resources.cd_logo
import app.kestelim.resources.independent_app_notice
import app.kestelim.resources.kestel_logo
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.painterResource
import org.jetbrains.compose.resources.stringResource

/**
 * Kestel emblem shown in the demo/pilot build. It is used with the developer's own initiative and
 * WITHOUT the municipality's written permission, so it must be removed before any store release
 * (CLAUDE.md §7/§12, docs/KARARLAR.md K-012 and K-065). Every use goes through [KestelLogo]:
 * set this flag to false (and delete `kestel_logo.png` plus the launcher/AppIcon art) to drop it.
 */
const val SHOW_MUNICIPAL_LOGO = true

/** The one place that draws the emblem; draws nothing when [SHOW_MUNICIPAL_LOGO] is off. */
@Composable
fun KestelLogo(size: Dp, modifier: Modifier = Modifier) {
    if (!SHOW_MUNICIPAL_LOGO) return
    Image(
        painter = painterResource(Res.drawable.kestel_logo),
        contentDescription = stringResource(Res.string.cd_logo),
        modifier = modifier.size(size),
    )
}

/** "About" block: logo, app name and the mandatory "independent app" statement (CLAUDE.md §12). */
@Composable
fun AboutCard(modifier: Modifier = Modifier) {
    OutlinedCard(
        modifier = modifier.fillMaxWidth(),
        colors = CardDefaults.outlinedCardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
    ) {
        Row(
            modifier = Modifier.padding(Spacing.l),
            horizontalArrangement = Arrangement.spacedBy(Spacing.l),
            verticalAlignment = Alignment.Top,
        ) {
            KestelLogo(size = 56.dp)
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs), modifier = Modifier.weight(1f)) {
                Text(
                    stringResource(Res.string.about_title),
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.semantics { heading() },
                )
                Text(
                    stringResource(Res.string.independent_app_notice),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                if (SHOW_MUNICIPAL_LOGO) {
                    Text(
                        stringResource(Res.string.about_logo_note),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}
