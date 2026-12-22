package app.kestelim.web.brand

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * The only place that knows about municipal logos and official imagery (K-183). There is NO written permission to
 * use the municipality's logo or coat of arms, so every screen asks this object instead of embedding an image.
 * When permission arrives, only [Logo] changes (e.g. to an image resource); nothing else in the app does.
 */
object BrandAssets {
    /** True once the municipality has allowed use of its logo in writing. Keep false until then. */
    const val OFFICIAL_LOGO_ALLOWED: Boolean = false

    /** Placeholder mark: a plain "K" monogram with a ring, not the municipality's emblem. */
    @Composable
    fun Logo(size: Dp = 48.dp, modifier: Modifier = Modifier) {
        // The letter is part of the drawing: it follows the mark's size, not the font size setting.
        val letter = with(LocalDensity.current) { (size * 0.56f).toSp() }
        Box(
            modifier = modifier
                .size(size)
                .border(size * 0.035f, Color.White, CircleShape)
                .padding(size * 0.08f)
                .clip(CircleShape)
                .background(Color.White),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                "K",
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.Bold,
                fontSize = letter,
                lineHeight = letter,
                modifier = Modifier.clearAndSetSemantics {},
            )
        }
    }
}
