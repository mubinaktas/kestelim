package app.kestelim.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.semantics
import app.kestelim.ui.theme.KestelimTheme
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.ui.theme.ToneColors

/** Meaning of a status. Each tone has its own icon so the state never depends on colour alone. */
enum class StatusTone(val icon: ImageVector?) {
    INFO(Icons.Filled.Info),
    SUCCESS(Icons.Filled.CheckCircle),
    WARNING(Icons.Filled.Warning),
    ERROR(Icons.Filled.Close),
    NEUTRAL(null),
}

@Composable
@ReadOnlyComposable
fun StatusTone.colors(): ToneColors {
    val status = KestelimTheme.statusColors
    return when (this) {
        StatusTone.INFO -> status.info
        StatusTone.SUCCESS -> status.success
        StatusTone.WARNING -> status.warning
        StatusTone.ERROR -> status.error
        StatusTone.NEUTRAL -> status.neutral
    }
}

/**
 * Small pill for a state such as "Çözüldü" or "Dolu". [text] is always shown; screen readers
 * read it as one item.
 */
@Composable
fun StatusBadge(text: String, tone: StatusTone, modifier: Modifier = Modifier) {
    val colors = tone.colors()
    Row(
        modifier = modifier
            .semantics(mergeDescendants = true) {}
            .background(colors.container, MaterialTheme.shapes.small)
            .heightIn(min = Sizes.badgeMinHeight)
            .padding(horizontal = Spacing.m, vertical = Spacing.xs),
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        tone.icon?.let { Icon(it, contentDescription = null, tint = colors.onContainer, modifier = Modifier.size(Sizes.iconSmall)) }
        Text(text, style = MaterialTheme.typography.labelLarge, color = colors.onContainer)
    }
}
