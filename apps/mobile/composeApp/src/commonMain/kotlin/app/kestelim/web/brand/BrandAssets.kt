package app.kestelim.web.brand

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.kestel_logo
import org.jetbrains.compose.resources.painterResource

/**
 * The only place that knows about municipal logos and official imagery (K-183, K-196). The project owner asked for the
 * municipality's emblem in the trial builds; there is still NO written permission, so a build with it must not go to a
 * store. Launcher and launch-screen files are listed in docs/KARARLAR.md K-196.
 */
object BrandAssets {
    /** True once the municipality has allowed use of its logo in writing. Keep false until then. */
    const val OFFICIAL_LOGO_ALLOWED: Boolean = false

    /** Trial builds show the emblem. Set to false to go back to the plain "K" mark everywhere in the app. */
    const val SHOW_EMBLEM: Boolean = true

    @Composable
    fun Logo(size: Dp = 48.dp, modifier: Modifier = Modifier) {
        Box(modifier.size(size).background(Color.White, CircleShape), contentAlignment = Alignment.Center) {
            if (SHOW_EMBLEM) {
                // Decorative: the app's name always stands next to it.
                Image(painterResource(Res.drawable.kestel_logo), contentDescription = null, modifier = Modifier.size(size).padding(size * 0.02f))
            } else {
                // The letter is part of the drawing: it follows the mark's size, not the font size setting.
                val letter = with(LocalDensity.current) { (size * 0.56f).toSp() }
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
}
