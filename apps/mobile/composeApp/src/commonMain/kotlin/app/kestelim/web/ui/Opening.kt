package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.web_brand_line
import kotlin.math.atan
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** How long the opening takes, in milliseconds; the rest of it is the finished picture standing still. */
internal const val OPENING_MS = 2700f

/** The colour every phone's own start screen has too, so that the opening begins without a flash. */
private val StartBlue = Color(0xFF1A3F6A)

private val OpeningBlue = Color(0xFF14345C)
private val Stone = Color(0xFF6EC1F0)
private val Brick = Color(0xFF4FA6D8)
private val StoneLight = Color(0xFF9AD6F7)
private val Leaf = Color(0xFF1F9C86)
private val Ridge = Color(0xFF2C6BA8)
private val Script = Color(0xFF9AD6F7)
private val FlagRed = Color(0xFFE30A17)

/**
 * The opening of the app (K-280): Kestel's castle rises before Uludağ, the name falls into place letter by letter and the
 * line below is written out. A touch ends it. Where the phone asks for less motion, the finished picture is shown shortly.
 */
@Composable
internal fun Opening(onDone: () -> Unit, modifier: Modifier = Modifier) {
    val done by rememberUpdatedState(onDone)
    var at by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(Unit) {
        if (prefersLessMotion() || coroutineContext[MotionDurationScale]?.scaleFactor == 0f) {
            at = OPENING_MS
            delay(700)
        } else {
            // A long pause while the app starts must not swallow a part of it; otherwise it keeps to the clock, also on a
            // slow phone, and always reaches the finished picture.
            var last = withFrameMillis { it }
            while (at < OPENING_MS) {
                withFrameMillis { now ->
                    at = min(at + min(now - last, 120L), OPENING_MS)
                    last = now
                }
            }
        }
        done()
    }
    OpeningScene({ at }, modifier.pointerInput(Unit) { detectTapGestures { done() } })
}

/** The opening as it stands [at] so many milliseconds. */
@Composable
internal fun OpeningScene(at: () -> Float, modifier: Modifier = Modifier) {
    val art = remember { Drawing() }
    val line = stringResource(Res.string.web_brand_line)
    Box(modifier.fillMaxSize().background(StartBlue).clearAndSetSemantics { contentDescription = "KESTELİM, $line" }) {
        Canvas(Modifier.fillMaxSize()) {
            val t = at()
            drawRect(Brush.verticalGradient(listOf(Color(0xFF205487), StartBlue, Color(0xFF0E2747))), alpha = part(t, 0f, 900f))
            val middle = Offset(size.width / 2, size.height * 0.5f)
            val glow = min(size.width, size.height) * 0.62f
            drawCircle(Brush.radialGradient(listOf(Stone.copy(alpha = 0.30f), Color.Transparent), middle, glow), glow, middle, alpha = part(t, 300f, 1300f))
            // The picture is 390 wide and 350 high, whatever the screen.
            val k = min(min(size.width / 390f, size.height / 350f), 1.5f * density)
            withTransform({
                translate(middle.x, middle.y)
                scale(k, k, Offset.Zero)
            }) { with(art) { draw(t) } }
        }
        Text(
            line, style = MaterialTheme.typography.bodyMedium, color = Color.White,
            modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 36.dp).graphicsLayer { alpha = 0.8f * part(at(), 1500f, 2100f) },
        )
    }
}

/** How far a step from [from] to [to] has come at [t], slowing down towards its end. */
private fun part(t: Float, from: Float, to: Float): Float {
    val x = ((t - from) / (to - from)).coerceIn(0f, 1f)
    return 1f - (1f - x) * (1f - x) * (1f - x)
}

/** The same, going a little too far and coming back. */
private fun spring(t: Float, from: Float, to: Float): Float {
    val x = ((t - from) / (to - from)).coerceIn(0f, 1f) - 1f
    return 1f + 2.4f * x * x * x + 1.4f * x * x
}

private fun outline(d: String): Path = PathParser().parsePathString(d).toPath()

/** Everything of the picture that does not change, made once. The ground is at 0, up is minus. */
private class Drawing {
    private val letters = OpeningArt.Letters.map { it.x to outline(it.outline) }
    private val tagline = outline(OpeningArt.TAGLINE)
    private val ridge = outline("M-190 0L-158-58L-140-50L-104-112L-88-98L-72-106L-46-146L-34-138L4-192L38-142L50-150L74-112L90-122L118-88L134-94L166-46L190 0Z")
    private val snow = outline("M4-192L30-153.500L20-148L12-158L4-146L-5-157L-14-148L-23-154ZM-104-112L-93-102.500L-99-94L-106-100L-114-94.800ZM90-122L105-103.700L98-99L90-107L82-102L79-115.500Z")
    /** The round tower in the middle, hardly higher than the wall, as the real one (K-287). */
    private val tower = Path().apply {
        moveTo(-31f, 4f); lineTo(-29f, -61f); lineTo(29f, -61f); lineTo(31f, 4f); close()
        for (i in 0..4) addRect(Rect(-28.6f + i * 12.4f, -70f, -21f + i * 12.4f, -60f))
    }

    /** One wall, long and level, with the round tower at its end; the other is its mirror. */
    private val wall = Path().apply {
        moveTo(20f, 4f); lineTo(20f, -48f); lineTo(140f, -48f); lineTo(140f, 4f); close()
        for (i in 0..7) addRect(Rect(35f + i * 12.8f, -56f, 42.6f + i * 12.8f, -47f))
    }
    private val corner = Path().apply {
        moveTo(131f, 4f); lineTo(133f, -54f); lineTo(165f, -54f); lineTo(167f, 4f); close()
        for (i in 0..2) addRect(Rect(133.4f + i * 11.8f, -62f, 141f + i * 11.8f, -53f))
    }
    private val crescent = Path().apply {
        op(Path().apply { addOval(Rect(Offset(11.5f, 10f), 5f)) }, Path().apply { addOval(Rect(Offset(12.9f, 10f), 4f)) }, PathOperation.Difference)
    }
    private val star = Path().apply {
        for (i in 0 until 10) {
            val r = if (i % 2 == 0) 2.6f else 1f
            val a = kotlin.math.PI.toFloat() * (1f + i / 5f)
            val x = 18.2f + r * cos(a)
            val y = 10f + r * sin(a)
            if (i == 0) moveTo(x, y) else lineTo(x, y)
        }
        close()
    }

    fun DrawScope.draw(t: Float) {
        // Above the ground only: whatever rises comes out of it.
        clipRect(-195f, -260f, 195f, 0f) {
            up(192f, part(t, 650f, 1350f)) {
                drawPath(ridge, Ridge, alpha = 0.6f)
                drawPath(snow, Color.White, alpha = 0.85f)
            }
            tree(-118f, 30f, spring(t, 950f, 1400f))
            tree(-78f, 38f, spring(t, 850f, 1300f))
            tree(-46f, 32f, spring(t, 1000f, 1450f))
            tree(92f, 36f, spring(t, 900f, 1350f))
            tree(128f, 28f, spring(t, 1050f, 1500f))
            flag(t)
            up(80f, spring(t, 480f, 1050f)) {
                wall()
                withTransform({ scale(-1f, 1f, Offset.Zero) }) { wall() }
            }
            up(80f, spring(t, 0f, 620f)) { tower() }
        }
        val ground = 172f * part(t, 250f, 900f)
        if (ground > 0f) drawLine(StoneLight, Offset(-ground, 0f), Offset(ground, 0f), 2.4f, StrokeCap.Round)
        letters.forEachIndexed { i, (x, shape) -> letter(shape, x, t - 1050f - i * 70f) }
        val written = part(t, 1800f, 2450f)
        if (written > 0f) {
            withTransform({ translate(-OpeningArt.TAGLINE_WIDTH / 2, 112f) }) {
                clipRect(-6f, -40f, -6f + (OpeningArt.TAGLINE_WIDTH + 12f) * written, 20f) { drawPath(tagline, Script) }
            }
        }
    }

    private inline fun DrawScope.up(height: Float, done: Float, crossinline what: DrawScope.() -> Unit) {
        if (done > 0f) withTransform({ translate(0f, height * (1f - done)) }) { what() }
    }

    private fun DrawScope.tower() {
        drawPath(tower, OpeningBlue, style = Stroke(5f, join = StrokeJoin.Round))
        drawPath(tower, StoneLight)
        for (y in listOf(-14f, -30f, -46f)) brick(-29f, 29f, y)
        for (i in 0..4) cap(-29.6f + i * 12.4f, -71f)
        for ((x, y) in listOf(-20f to -53f, 12f to -54f, -6f to -38f, -22f to -22f, 10f to -22f, -8f to -7f)) stone(x, y)
    }

    private fun DrawScope.wall() {
        drawPath(wall, OpeningBlue, style = Stroke(4f, join = StrokeJoin.Round))
        drawPath(wall, Stone)
        for (y in listOf(-14f, -30f)) brick(31f, 132f, y)
        for (i in 0..7) cap(34f + i * 12.8f, -57f)
        for ((x, y) in listOf(44f to -39f, 70f to -22f, 88f to -39f, 112f to -22f, 118f to -39f, 50f to -7f, 96f to -7f)) stone(x, y)
        drawPath(corner, OpeningBlue, style = Stroke(4f, join = StrokeJoin.Round))
        drawPath(corner, StoneLight)
        for (y in listOf(-14f, -30f)) brick(133f, 165f, y)
        for (i in 0..2) cap(132.4f + i * 11.8f, -63f)
        for ((x, y) in listOf(140f to -42f, 152f to -22f, 140f to -7f)) stone(x, y)
    }

    /** A course of brick in the wall, and the brick on a battlement, in the blue of the opening. */
    private fun DrawScope.brick(from: Float, to: Float, y: Float) = drawLine(Brick, Offset(from, y), Offset(to, y), 2.2f)
    private fun DrawScope.cap(x: Float, y: Float) = drawRect(Brick, Offset(x, y), Size(9.6f, 2.8f))

    private fun DrawScope.stone(x: Float, y: Float) = drawLine(OpeningBlue, Offset(x, y), Offset(x + 8f, y), 1.8f, StrokeCap.Round, alpha = 0.45f)

    private fun DrawScope.tree(x: Float, r: Float, grown: Float) {
        if (grown <= 0f) return
        withTransform({
            translate(x, -52f)
            scale(grown, grown, Offset.Zero)
        }) {
            drawCircle(Leaf, r * 0.62f, Offset(0f, -r * 0.55f))
            drawCircle(Leaf, r * 0.46f, Offset(-r * 0.55f, -r * 0.2f))
            drawCircle(Leaf, r * 0.46f, Offset(r * 0.55f, -r * 0.2f))
        }
    }

    private fun DrawScope.flag(t: Float) {
        val raised = part(t, 1000f, 1600f)
        if (raised <= 0f) return
        drawLine(Color.White, Offset(56f, 0f), Offset(56f, -138f * part(t, 850f, 1250f)), 2f, StrokeCap.Round)
        withTransform({ translate(57f, -76f - 61f * raised) }) {
            fun wave(x: Float) = 1.8f * sin(x / 5.2f - t / 130f) * (x / 30f)
            val cloth = Path().apply {
                moveTo(0f, 0f)
                for (i in 1..10) lineTo(i * 3f, wave(i * 3f))
                for (i in 10 downTo 0) lineTo(i * 3f, 20f + wave(i * 3f))
                close()
            }
            drawPath(cloth, FlagRed)
            withTransform({ translate(0f, wave(13f)) }) { drawPath(crescent, Color.White); drawPath(star, Color.White) }
        }
    }

    /** Falls from above, turned, onto the arc that the name stands on. */
    private fun DrawScope.letter(shape: Path, x: Float, t: Float) {
        if (t <= 0f) return
        val there = spring(t, 0f, 460f)
        val seen = part(t, 0f, 200f)
        val turn = atan(x / 620f) * 57.3f
        withTransform({
            translate(x, 64f + x * x / 1240f - 70f * (1f - there))
            rotate(turn - 24f * (1f - there), Offset.Zero)
            scale(0.6f + 0.4f * there, 0.6f + 0.4f * there, Offset.Zero)
        }) {
            drawPath(shape, OpeningBlue, alpha = seen, style = Stroke(9f, join = StrokeJoin.Round))
            drawPath(shape, Color.White, alpha = seen)
        }
    }
}

/** Whether the phone is set to show less motion. Android says so through the animation scale instead. */
internal expect fun prefersLessMotion(): Boolean
