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
        castleWall()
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

private fun DrawScope.castleWall() {
    val stone = Color(0xFFB9C7C4)
    val shade = Color(0xFF93A9A8)
    val line = Color(0xFF7D9797)
    val top = size.height * 0.70f
    val bottom = size.height * 0.93f
    val unit = size.height * 0.052f

    fun crenellated(left: Float, right: Float, y: Float, color: Color) {
        drawRect(color, Offset(left, y), Size(right - left, bottom - y))
        var x = left
        while (x + unit <= right + 0.5f) {
            drawRect(color, Offset(x, y - unit * 0.95f), Size(unit, unit))
            x += unit * 1.75f
        }
    }

    crenellated(size.width * 0.10f, size.width, top, stone)
    // Courses of stone.
    var y = top + unit * 0.9f
    var row = 0
    while (y < bottom) {
        drawLine(line.copy(alpha = 0.35f), Offset(size.width * 0.10f, y), Offset(size.width, y), strokeWidth = unit * 0.08f)
        var x = size.width * 0.10f + if (row % 2 == 0) unit else unit * 2.1f
        while (x < size.width) {
            drawLine(line.copy(alpha = 0.28f), Offset(x, y - unit * 0.9f), Offset(x, y), strokeWidth = unit * 0.08f)
            x += unit * 2.3f
        }
        y += unit * 0.9f
        row++
    }
    // Two towers.
    listOf(0.10f, 0.72f).forEach { at ->
        val left = size.width * at
        val width = size.height * 0.36f
        crenellated(left, left + width, size.height * 0.56f, shade)
        drawRect(Color(0xFF4E6F76), Offset(left + width * 0.44f, size.height * 0.66f), Size(width * 0.12f, size.height * 0.10f))
    }
}
