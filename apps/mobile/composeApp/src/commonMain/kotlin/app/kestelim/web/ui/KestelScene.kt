package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import kotlin.math.PI
import kotlin.math.sin

/**
 * Drawn banner for inner pages and for a missing photo (K-189). The site shows a photograph of a castle wall among
 * trees under a blue-green tint; that photograph is not ours to ship (K-183), so this draws the same mood: layered
 * hills, trees and a crenellated stone wall in the site's colours. Purely decorative.
 */
@Composable
internal fun KestelScene(modifier: Modifier = Modifier) {
    Canvas(modifier.clipToBounds()) {
        drawRect(Brush.verticalGradient(listOf(Color(0xFF2B6C97), Color(0xFF5FA3B4), Color(0xFF9CC9BE))))
        hills(Color(0xFF3F7F98), base = 0.50f, height = 0.26f, waves = 1.3f, phase = 0.4f)
        hills(Color(0xFF357A80), base = 0.62f, height = 0.20f, waves = 1.9f, phase = 2.2f)
        trees(Color(0xFF2C6E68), ground = 0.72f, count = 19, scale = 0.20f, seed = 3)
        trees(Color(0xFF235F5B), ground = 0.80f, count = 13, scale = 0.27f, seed = 11)
        hills(Color(0xFF1C4F55), base = 0.95f, height = 0.07f, waves = 1.1f, phase = 1.0f)
        // The site's navy veil, stronger towards the header.
        drawRect(Brush.verticalGradient(listOf(KestelWebColors.Main.copy(alpha = 0.42f), KestelWebColors.Main.copy(alpha = 0.06f))))
    }
}

private fun DrawScope.hills(color: Color, base: Float, height: Float, waves: Float, phase: Float) {
    val steps = 48
    val path = Path().apply {
        moveTo(0f, size.height)
        for (i in 0..steps) {
            val t = i / steps.toFloat()
            val angle = t * waves * 2 * PI + phase
            val y = (sin(angle) * 0.7 + sin(angle * 2.3 + 1.0) * 0.3).toFloat()
            lineTo(size.width * t, size.height * (base - height * (y + 1f) / 2f))
        }
        lineTo(size.width, size.height)
        close()
    }
    drawPath(path, color)
}

private fun DrawScope.trees(color: Color, ground: Float, count: Int, scale: Float, seed: Int) {
    val step = size.width / count
    for (i in 0..count) {
        // Fixed pseudo-random variation: the picture is the same on every draw.
        val r = ((i * 37 + seed * 17) % 23) / 23f
        val h = size.height * scale * (0.65f + 0.55f * r)
        val x = step * i + step * (r - 0.5f) * 0.6f
        val y = size.height * ground
        if ((i + seed) % 3 == 0) {
            // Cypress
            val path = Path().apply {
                moveTo(x, y - h * 1.25f)
                quadraticTo(x + h * 0.26f, y - h * 0.4f, x + h * 0.12f, y)
                lineTo(x - h * 0.12f, y)
                quadraticTo(x - h * 0.26f, y - h * 0.4f, x, y - h * 1.25f)
                close()
            }
            drawPath(path, color)
        } else {
            drawCircle(color, radius = h * 0.46f, center = Offset(x, y - h * 0.42f))
            drawCircle(color, radius = h * 0.34f, center = Offset(x + h * 0.36f, y - h * 0.26f))
            drawCircle(color, radius = h * 0.34f, center = Offset(x - h * 0.36f, y - h * 0.24f))
        }
    }
    drawRect(color, topLeft = Offset(0f, size.height * ground), size = Size(size.width, size.height * (1 - ground)))
}
