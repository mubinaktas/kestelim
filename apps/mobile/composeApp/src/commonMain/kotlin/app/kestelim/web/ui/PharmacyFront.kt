package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

/**
 * A drawn shop front with the pharmacy's own name on its sign (K-219): there is no source of pharmacy photos the app may
 * use. [open]: evening, with the lights on. Decorative; the name and the hours stand under it.
 */
@Composable
internal fun PharmacyFront(name: String, open: Boolean, modifier: Modifier = Modifier) {
    val sign = if ("ECZANE" in name.uppercase()) name else "$name ECZANESİ"
    BoxWithConstraints(modifier.clearAndSetSemantics {}) {
        Canvas(Modifier.fillMaxSize()) { front(open) }
        // A picture's text: it keeps its size when the user reads in larger letters.
        val size = with(LocalDensity.current) { 16.dp.toSp() }
        Text(
            sign, color = Color.White, fontSize = size, lineHeight = size, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, maxLines = 1, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.offset(x = maxWidth * 0.12f, y = maxHeight * 0.265f).width(maxWidth * 0.64f),
        )
    }
}

private fun DrawScope.front(open: Boolean) {
    val w = size.width
    val h = size.height
    fun box(color: Color, x: Float, y: Float, bw: Float, bh: Float, r: Float = 0f) = drawRoundRect(color, Offset(w * x, h * y), Size(w * bw, h * bh), CornerRadius(h * r))
    val red = Color(0xFFD6323F)
    val glass = if (open) Color(0xFFFFE3A8) else Color(0xFFBFE0F5)
    drawRect(Brush.verticalGradient(if (open) listOf(Color(0xFF14264A), Color(0xFF35598C)) else listOf(Color(0xFFBFE0F5), Color(0xFFEAF5FC))))
    if (open) for ((x, y) in listOf(0.05f to 0.10f, 0.30f to 0.05f, 0.62f to 0.08f, 0.92f to 0.42f)) drawCircle(Color.White.copy(alpha = 0.8f), h * 0.008f, Offset(w * x, h * y))
    // The houses beside it.
    val house = if (open) Color(0xFF22406C) else Color(0xFFCAD7E4)
    box(house, -0.02f, 0.30f, 0.11f, 0.62f)
    box(house, 0.90f, 0.50f, 0.13f, 0.42f)
    // The shop: wall, sign, awning, window, door.
    box(Color(0xFFF4EBDD), 0.08f, 0.13f, 0.72f, 0.79f, 0.02f)
    box(Color(0xFFD9CBB6), 0.08f, 0.13f, 0.72f, 0.045f, 0.01f)
    box(red, 0.105f, 0.225f, 0.67f, 0.185f, 0.03f)
    box(Color(0xFF1A3F6A), 0.12f, 0.52f, 0.40f, 0.34f, 0.015f)
    box(glass, 0.132f, 0.545f, 0.376f, 0.29f)
    box(Color(0xFF1A3F6A), 0.57f, 0.50f, 0.165f, 0.42f, 0.015f)
    box(glass, 0.583f, 0.525f, 0.139f, 0.30f)
    box(Color(0xFFDCE6F0), 0.703f, 0.68f, 0.010f, 0.09f)
    // Shelves with boxes and bottles.
    val goods = listOf(Color(0xFF0B8A74), Color(0xFF2F7FC4), red, Color(0xFFFFFFFF), Color(0xFFF2952B))
    for (row in 0..1) {
        val y = 0.665f + row * 0.13f
        box(Color(0xFF8A6A3F), 0.14f, y, 0.36f, 0.012f)
        for (i in 0..10) { val tall = 0.045f + (i * 7 + row * 3) % 4 * 0.012f; box(goods[(i * 3 + row) % goods.size], 0.148f + i * 0.032f, y - tall, 0.021f, tall, 0.006f) }
    }
    // Awning stripes over window and door.
    for (i in 0..15) box(if (i % 2 == 0) red else Color.White, 0.095f + i * 0.043f, 0.425f, 0.043f, 0.075f, 0.012f)
    // Pavement.
    box(if (open) Color(0xFF5C6F88) else Color(0xFFB9C4CF), 0f, 0.92f, 1f, 0.08f)
    // The lit E sign on its arm.
    if (open) drawCircle(Brush.radialGradient(listOf(Color(0x99FF6B74), Color(0x00FF6B74)), center = Offset(w * 0.875f, h * 0.27f), radius = h * 0.30f), h * 0.30f, Offset(w * 0.875f, h * 0.27f))
    box(Color(0xFF8FA6BE), 0.80f, 0.255f, 0.05f, 0.025f)
    val s = h * 0.27f
    val at = Offset(w * 0.875f - s / 2, h * 0.27f - s / 2)
    drawRoundRect(red, at, Size(s, s), CornerRadius(s * 0.18f))
    fun e(x: Float, y: Float, ew: Float, eh: Float) = drawRect(Color.White, at + Offset(s * x, s * y), Size(s * ew, s * eh))
    e(0.28f, 0.20f, 0.13f, 0.60f); e(0.28f, 0.20f, 0.44f, 0.13f); e(0.28f, 0.435f, 0.38f, 0.13f); e(0.28f, 0.67f, 0.44f, 0.13f)
}
