package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.Look
import app.kestelim.web.source.Occasion
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import org.jetbrains.compose.resources.stringResource

/* The app's look on important days (K-259): the bars take the day's colour, the home page its scene. */

internal val LocalOccasion = compositionLocalOf<Occasion?> { null }

/** The red of the flag law's own specification. */
private val FLAG_RED = Color(0xFFE30A17)

/** The colour of the bars. White on every one of them is above 4.5:1. */
internal fun Look?.bar(): Color = when (this) {
    null -> KestelWebColors.Main
    Look.FLAG -> Color(0xFFC20914)
    Look.MEMORIAL -> Color(0xFF26292E)
    Look.RAMADAN -> Color(0xFF1B2A5C)
    Look.HOLY_NIGHT -> Color(0xFF14463F)
    Look.FEAST -> Color(0xFF0B6B5C)
    Look.NEW_YEAR -> Color(0xFF14294F)
}

/** The day's scene and greeting, on top of the home page. */
@Composable
internal fun OccasionBanner(occasion: Occasion, trial: Boolean, onClose: () -> Unit) {
    Column(Modifier.fillMaxWidth().background(occasion.look.bar())) {
        Canvas(Modifier.fillMaxWidth().height(172.dp).clipToBounds()) { scene(occasion.look) }
        Column(Modifier.pageSide().fillMaxWidth().padding(vertical = 14.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(stringResource(occasion.title), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = Color.White, modifier = Modifier.semantics { heading() })
            Text(stringResource(occasion.line), style = MaterialTheme.typography.bodyMedium, color = Color.White)
            if (trial) OutlinedButton(onClose, Modifier.padding(top = Spacing.s).heightIn(min = 48.dp)) { Text(stringResource(Res.string.web_look_close), color = Color.White) }
        }
    }
}

/** A breath of the day's colour behind the home page, fading out before the text gets long. */
internal fun Modifier.occasionBackground(look: Look?): Modifier =
    if (look == null) this else drawBehind { drawRect(Brush.verticalGradient(listOf(look.bar().copy(alpha = 0.16f), look.bar().copy(alpha = 0.05f)))) }

private fun DrawScope.scene(look: Look) = when (look) {
    Look.FLAG -> flag(Rect(Offset.Zero, size), centred = true)
    Look.MEMORIAL -> memorial()
    Look.RAMADAN -> night(Color(0xFF0C1538), Color(0xFF3B3F86), mahya = true)
    Look.HOLY_NIGHT -> night(Color(0xFF06201F), Color(0xFF1F6B5C), mahya = false)
    Look.FEAST -> feast()
    Look.NEW_YEAR -> newYear()
}

/** How far the cloth is lifted at [x]; it hangs still at the pole. */
private fun lift(x: Float, area: Rect): Float {
    val along = (x - area.left) / area.height
    return sin(along * 2.5f + 0.4f) * area.height * 0.035f * (along * 2f).coerceAtMost(1f)
}

/**
 * The Turkish flag in the proportions of the flag law (2893): with G the height, the outer circle of the crescent is
 * 1/2 G wide with its centre 1/2 G from the pole, the inner one 2/5 G wide and 1/16 G further, the star's circle 1/4 G
 * wide, its near side 1/3 G from the inner circle's. [centred] moves the two to the middle of a cloth longer than 3:2.
 */
private fun DrawScope.flag(area: Rect, centred: Boolean) {
    val g = area.height
    val x0 = area.left + if (centred) ((area.width - 1.5f * g) / 2).coerceAtLeast(0f) + g * 0.05f else 0f
    val cy = area.center.y
    val bleed = if (centred) g * 0.08f else 0f
    val cloth = Path().apply {
        for (i in 0..60) { val x = area.left + area.width * i / 60; val y = area.top - bleed + lift(x, area); if (i == 0) moveTo(x, y) else lineTo(x, y) }
        for (i in 60 downTo 0) { val x = area.left + area.width * i / 60; lineTo(x, area.bottom + bleed + lift(x, area)) }
        close()
    }
    drawPath(cloth, FLAG_RED)
    fun ring(into: Path, x: Float, r: Float) {
        for (i in 0..90) { val a = 2 * PI.toFloat() * i / 90; val px = x + r * cos(a); val py = cy + r * sin(a) + lift(px, area); if (i == 0) into.moveTo(px, py) else into.lineTo(px, py) }
        into.close()
    }
    // The part of the big circle outside the small one: the small one lies wholly in the cloth's red.
    val outer = Path().also { ring(it, x0 + 0.5f * g, 0.25f * g) }
    val inner = Path().also { ring(it, x0 + 0.5625f * g, 0.2f * g) }
    drawPath(outer, Color.White)
    drawPath(inner, FLAG_RED)
    val star = Path().apply {
        fillType = PathFillType.NonZero
        val sx = x0 + (0.5625f - 0.2f + 1f / 3 + 0.125f) * g
        for (i in 0 until 10) {
            // One point towards the crescent; the notches where the lines of a five-pointed star cross.
            val r = 0.125f * g * if (i % 2 == 0) 1f else 0.381966f
            val a = PI.toFloat() + i * PI.toFloat() / 5
            val px = sx + r * cos(a); val py = cy + r * sin(a) + lift(px, area)
            if (i == 0) moveTo(px, py) else lineTo(px, py)
        }
        close()
    }
    drawPath(star, Color.White)
    // Light and shade of the folds, over the cloth only.
    val folds = 24
    val shades = List(folds + 1) { i ->
        val v = cos(area.width * i / folds / g * 2.5f + 0.4f)
        if (v > 0) Color.Black.copy(alpha = 0.20f * v) else Color.White.copy(alpha = -0.13f * v)
    }
    drawPath(cloth, Brush.horizontalGradient(shades, startX = area.left, endX = area.right))
}

/** 10 Kasım: a flag at half-mast before a grey morning. */
private fun DrawScope.memorial() {
    drawRect(Brush.verticalGradient(listOf(Color(0xFF26292E), Color(0xFF5A6069), Color(0xFF8B9098))))
    val h = size.height
    val pole = size.width / 2 - h * 0.36f
    hills(Color(0xFF3A3F47), base = 0.92f, height = 0.10f, waves = 1.1f, phase = 1f)
    drawLine(Color(0xFFD9DCE0), Offset(pole, h * 0.08f), Offset(pole, h), strokeWidth = h * 0.018f, cap = StrokeCap.Round)
    drawCircle(Color(0xFFE8D9A8), h * 0.018f, Offset(pole, h * 0.07f))
    flag(Rect(Offset(pole + h * 0.009f, h * 0.34f), Size(h * 0.66f, h * 0.44f)), centred = false)
}

private fun DrawScope.stars(count: Int, seed: Int, floor: Float) = repeat(count) { i ->
    val x = ((i * 73 + seed * 31) % 199) / 199f
    val y = ((i * 47 + seed * 17) % 101) / 101f * floor
    drawCircle(Color.White.copy(alpha = 0.35f + (i % 5) * 0.13f), radius = (0.6f + (i % 3) * 0.45f) * density, center = Offset(x * size.width, y * size.height))
}

private fun DrawScope.moon(centre: Offset, r: Float, color: Color) {
    val moon = Path().apply { addOval(Rect(centre, r)) }
    val bite = Path().apply { addOval(Rect(centre + Offset(r * 0.42f, -r * 0.12f), r * 0.86f)) }
    drawCircle(Brush.radialGradient(listOf(color.copy(alpha = 0.35f), Color.Transparent), centre, r * 2.6f), r * 2.6f, centre)
    drawPath(Path().apply { op(moon, bite, androidx.compose.ui.graphics.PathOperation.Difference) }, color)
}

/** A mosque against the night; on the nights of Ramadan a row of lights hangs between its minarets. */
private fun DrawScope.night(top: Color, low: Color, mahya: Boolean) {
    drawRect(Brush.verticalGradient(listOf(top, low)))
    stars(54, seed = 5, floor = 0.62f)
    val h = size.height
    moon(Offset(size.width * 0.16f, h * 0.30f), h * 0.13f, Color(0xFFFFE9B0))
    hills(top.copy(alpha = 0.55f), base = 0.80f, height = 0.16f, waves = 1.2f, phase = 0.6f)
    val c = size.width * 0.60f
    val ink = lerpDark(top)
    fun dome(x: Float, y: Float, r: Float) {
        drawArc(ink, 180f, 180f, useCenter = true, topLeft = Offset(x - r, y - r), size = Size(2 * r, 2 * r))
        drawLine(ink, Offset(x, y - r), Offset(x, y - r * 1.22f), strokeWidth = 1.6f * density)
    }
    fun minaret(x: Float) {
        val w = h * 0.045f
        drawRect(ink, Offset(x - w / 2, h * 0.30f), Size(w, h))
        drawRect(ink, Offset(x - w * 0.95f, h * 0.46f), Size(w * 1.9f, h * 0.022f))
        drawPath(Path().apply { moveTo(x - w * 0.62f, h * 0.30f); lineTo(x, h * 0.13f); lineTo(x + w * 0.62f, h * 0.30f); close() }, ink)
    }
    drawRect(ink, Offset(c - h * 0.52f, h * 0.74f), Size(h * 1.04f, h))
    drawRect(ink, Offset(c - h * 0.30f, h * 0.62f), Size(h * 0.60f, h))
    dome(c, h * 0.63f, h * 0.27f)
    dome(c - h * 0.38f, h * 0.75f, h * 0.13f)
    dome(c + h * 0.38f, h * 0.75f, h * 0.13f)
    minaret(c - h * 0.60f)
    minaret(c + h * 0.60f)
    val glow = Color(0xFFFFD36B)
    for (i in -3..3) {
        val x = c + i * h * 0.135f
        drawPath(Path().apply { val w = h * 0.022f; moveTo(x - w, h); lineTo(x - w, h * 0.87f); quadraticTo(x, h * 0.80f, x + w, h * 0.87f); lineTo(x + w, h); close() }, glow.copy(alpha = 0.85f))
    }
    if (mahya) for (row in 0..1) for (i in 1 until 20) {
        val t = i / 20f
        val x = c - h * 0.58f + h * 1.16f * t
        val y = h * (0.20f + row * 0.055f) + sin(t * PI.toFloat()) * h * 0.075f
        drawCircle(glow.copy(alpha = 0.28f), 3.4f * density, Offset(x, y))
        drawCircle(glow, 1.5f * density, Offset(x, y))
    }
}

private fun lerpDark(c: Color) = Color(c.red * 0.55f, c.green * 0.55f, c.blue * 0.6f)

/** Bayram: morning light over the hills and lanterns on their strings. */
private fun DrawScope.feast() {
    val h = size.height
    drawRect(Brush.verticalGradient(listOf(Color(0xFF0B6B5C), Color(0xFF3E9C84), Color(0xFFF3D489))))
    drawCircle(Brush.radialGradient(listOf(Color(0xFFFFF3C9), Color.Transparent), Offset(size.width * 0.5f, h * 0.86f), h * 0.7f), h * 0.7f, Offset(size.width * 0.5f, h * 0.86f))
    hills(Color(0xFF2E8672), base = 0.84f, height = 0.18f, waves = 1.3f, phase = 0.5f)
    hills(Color(0xFF0F6354), base = 0.95f, height = 0.12f, waves = 1.7f, phase = 2.4f)
    moon(Offset(size.width * 0.5f, h * 0.36f), h * 0.16f, Color(0xFFFFF0BE))
    listOf(0.09f to 0.40f, 0.23f to 0.24f, 0.77f to 0.26f, 0.91f to 0.42f).forEach { (x, y) -> lantern(Offset(size.width * x, h * y), h * 0.075f) }
}

private fun DrawScope.lantern(at: Offset, r: Float) {
    val gold = Color(0xFFE9B949)
    drawLine(gold, Offset(at.x, 0f), Offset(at.x, at.y - r * 1.5f), strokeWidth = 1.2f * density)
    drawCircle(Brush.radialGradient(listOf(Color(0x66FFE9A6), Color.Transparent), at, r * 2.6f), r * 2.6f, at)
    drawPath(Path().apply { moveTo(at.x - r * 0.7f, at.y - r); lineTo(at.x, at.y - r * 1.6f); lineTo(at.x + r * 0.7f, at.y - r); close() }, gold)
    val body = Path().apply {
        moveTo(at.x - r * 0.7f, at.y - r)
        lineTo(at.x + r * 0.7f, at.y - r)
        lineTo(at.x + r, at.y)
        lineTo(at.x + r * 0.6f, at.y + r * 1.2f)
        lineTo(at.x - r * 0.6f, at.y + r * 1.2f)
        lineTo(at.x - r, at.y)
        close()
    }
    drawPath(body, Color(0xFFFFF1C2))
    for (i in -1..1) drawLine(gold, Offset(at.x + i * r * 0.35f, at.y - r), Offset(at.x + i * r * 0.32f, at.y + r * 1.2f), strokeWidth = 1.2f * density)
    drawRect(gold, Offset(at.x - r * 0.7f, at.y + r * 1.15f), Size(r * 1.4f, r * 0.28f))
    drawRect(gold, Offset(at.x - r * 0.78f, at.y - r * 1.08f), Size(r * 1.56f, r * 0.2f))
}

/** New Year: fireworks over a snowy Uludağ. */
private fun DrawScope.newYear() {
    val h = size.height
    drawRect(Brush.verticalGradient(listOf(Color(0xFF0B1836), Color(0xFF2C4E86))))
    stars(40, seed = 9, floor = 0.6f)
    fun burst(x: Float, y: Float, r: Float, color: Color) {
        val at = Offset(size.width * x, h * y)
        drawCircle(Brush.radialGradient(listOf(color.copy(alpha = 0.35f), Color.Transparent), at, h * r), h * r, at)
        for (i in 0 until 20) {
            val a = 2 * PI.toFloat() * i / 20
            val far = h * r * if (i % 2 == 0) 1f else 0.74f
            val d = Offset(cos(a), sin(a))
            drawLine(Brush.linearGradient(listOf(color.copy(alpha = 0.1f), color), at + d * (far * 0.25f), at + d * far), at + d * (far * 0.25f), at + d * far, strokeWidth = 1.5f * density, cap = StrokeCap.Round)
            drawCircle(color, 1.8f * density, at + d * (far * 1.07f))
        }
    }
    burst(0.24f, 0.36f, 0.27f, Color(0xFFFFD36B))
    burst(0.56f, 0.24f, 0.19f, Color(0xFFFF8A8A))
    burst(0.82f, 0.42f, 0.25f, Color(0xFF9BE3FF))
    hills(Color(0xFF8FA9CC), base = 0.80f, height = 0.22f, waves = 1.1f, phase = 0.9f)
    hills(Color(0xFFDCE7F4), base = 0.92f, height = 0.14f, waves = 1.5f, phase = 2.7f)
    trees(Color(0xFF1C3A63), ground = 0.98f, count = (size.width / h * 6).toInt().coerceAtLeast(8), scale = 0.17f, seed = 7)
}
