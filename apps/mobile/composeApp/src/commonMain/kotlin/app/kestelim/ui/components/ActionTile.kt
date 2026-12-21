package app.kestelim.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing

/**
 * Tile with the icon in a round badge at the top right and the title at the bottom left.
 * Used for the home quick actions and the Services tab. The whole card is one touch target;
 * the icon is decorative because the title says where it leads.
 */
@Composable
fun ActionTile(
    title: String,
    icon: ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
) {
    Card(
        onClick = onClick,
        modifier = modifier.heightIn(min = Sizes.tileMinHeight),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
    ) {
        Column(
            modifier = Modifier.fillMaxSize().padding(Spacing.m),
            verticalArrangement = Arrangement.spacedBy(Spacing.xs),
        ) {
            Box(
                modifier = Modifier
                    .align(Alignment.End)
                    .size(Sizes.iconCircle)
                    .background(MaterialTheme.colorScheme.primaryContainer, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                    modifier = Modifier.size(Sizes.icon),
                )
            }
            Spacer(Modifier.height(Spacing.s))
            Text(title, style = MaterialTheme.typography.titleMedium)
            description?.let {
                Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

/** Fewer columns when the user enlarged the system font, so labels wrap at word edges (CLAUDE.md §9). */
fun gridColumns(normalColumns: Int, fontScale: Float): Int =
    if (fontScale > LARGE_FONT_SCALE) maxOf(1, normalColumns - 1) else normalColumns

private const val LARGE_FONT_SCALE = 1.3f

/** Equal-width tiles in rows; every tile in a row has the height of the tallest one. */
@Composable
fun <T> ActionGrid(
    items: List<T>,
    normalColumns: Int,
    modifier: Modifier = Modifier,
    tile: @Composable (item: T, tileModifier: Modifier) -> Unit,
) {
    val columns = gridColumns(normalColumns, LocalDensity.current.fontScale)
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        items.chunked(columns).forEach { row ->
            Row(
                modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Min),
                horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                row.forEach { item -> tile(item, Modifier.weight(1f).fillMaxHeight()) }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}
