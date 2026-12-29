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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.clipPath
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
import kotlin.math.PI
import kotlin.math.acos
import kotlin.math.atan
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** How long the opening takes, in milliseconds; the rest of it is the finished picture standing still. */
internal const val OPENING_MS = 3000f

/** The colour every phone's own start screen has too, so that the opening begins without a flash. */
private val StartBlue = Color(0xFF1A3F6A)

private val Stone = Color(0xFF55B4EA)
private val WallStone = Color(0xFF3D9CD6)
private val Joint = Color(0xFF1C4F7E)
private val FlagRed = Color(0xFFE30A17)
private val Script = Color(0xFF8FD0F5)

/**
 * The opening of the app (K-280, K-299): Kestel's castle rises, the flag goes up on its tower and waves, the name comes up
 * from below letter by letter and the line under it is written out. A touch ends it. Where the phone asks for less motion, the finished picture is shown shortly.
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
            drawCircle(Brush.radialGradient(listOf(Stone.copy(alpha = 0.34f), Color.Transparent), middle, glow), glow, middle, alpha = part(t, 200f, 1200f))
            // The picture is 390 wide and 350 high, whatever the screen.
            val k = min(min(size.width / 390f, size.height / 350f), 1.5f * density)
            withTransform({
                translate(middle.x, middle.y)
                // Comes a little nearer while it is built.
                val near = k * (0.92f + 0.08f * part(t, 0f, 2600f))
                scale(near, near, Offset.Zero)
            }) { with(art) { draw(t) } }
        }
        Text(
            line, style = MaterialTheme.typography.bodyMedium, color = Color.White,
            modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 36.dp).graphicsLayer { alpha = 0.8f * part(at(), 1700f, 2300f) },
        )
    }
}

/** How far a step from [from] to [to] has come at [t], slowing down towards its end. */
private fun part(t: Float, from: Float, to: Float): Float {
    val x = ((t - from) / (to - from)).coerceIn(0f, 1f)
    return 1f - (1f - x) * (1f - x) * (1f - x)
}

/** The same, but goes a little too far first and settles. */
private fun spring(t: Float, from: Float, to: Float): Float {
    val x = ((t - from) / (to - from)).coerceIn(0f, 1f) - 1f
    return 1f + 2.4f * x * x * x + 1.4f * x * x
}

private fun outline(d: String): Path = PathParser().parsePathString(d).toPath()

/** Everything of the picture that does not change, made once. The ground is at 0, up is minus. */
private class Drawing {
    private val letters = OpeningArt.Letters.map { it.x to outline(it.outline) }
    private val tagline = outline(OpeningArt.TAGLINE)

    /** The round tower in the middle with its arched gate, hardly higher than the wall, as the real one (K-287). */
    private val tower = Path().apply {
        op(
            Path().apply {
                stones(-19f, 19f, -58f, 6f, 4, slope = 1f)
            },
            Path().apply {
                moveTo(-6f, 2f); lineTo(-6f, -14f); arcTo(Rect(-6f, -20f, 6f, -8f), 180f, 180f, false); lineTo(6f, 2f); close()
                addRect(Rect(-1.1f, -44f, 1.1f, -34f))
            },
            PathOperation.Difference,
        )
    }

    /** One wall, long and level, with the round tower at its end; the other is its mirror. */
    private val wall = Path().apply { stones(23f, 104f, -38f, 5.5f, 8) }
    private val corner = Path().apply {
        op(
            Path().apply {
                stones(108f, 132f, -46f, 5.5f, 3, slope = 1f)
            },
            Path().apply { addRect(Rect(119f, -33f, 121f, -24f)) },
            PathOperation.Difference,
        )
    }

    /** A wall with [teeth] battlements, in one line around. */
    private fun Path.stones(left: Float, right: Float, top: Float, high: Float, teeth: Int, slope: Float = 0f) {
        val step = (right - left) / (2 * teeth - 1)
        moveTo(left - slope, 2f)
        for (i in 0 until teeth) {
            val x = left + 2 * i * step
            lineTo(x, if (i == 0) top - high else top); lineTo(x, top - high); lineTo(x + step, top - high); lineTo(x + step, if (i == teeth - 1) top - high else top)
        }
        lineTo(right + slope, 2f); close()
    }

    /** Rows of stone, seen as thin joints. */
    private val joints = listOf(-8f, -17f, -26f, -35f)

    fun DrawScope.draw(t: Float) {
        flag(t)
        // Above the ground only: whatever rises comes out of it.
        clipRect(-195f, -260f, 195f, 0f) {
            up(60f, spring(t, 380f, 1100f)) {
                wall()
                withTransform({ scale(-1f, 1f, Offset.Zero) }) { wall() }
            }
            up(74f, spring(t, 0f, 640f)) {
                drawPath(tower, Stone)
                clipPath(tower) { joints.forEach { y -> drawLine(Joint.copy(alpha = 0.35f), Offset(-20f, y - 12f), Offset(20f, y - 12f), 0.7f) } }
            }
        }
        val ground = 158f * part(t, 200f, 850f)
        if (ground > 0f) drawLine(Stone, Offset(-ground, 0f), Offset(ground, 0f), 1.4f, StrokeCap.Round)
        letters.forEachIndexed { i, (x, shape) -> letter(shape, x, t - 1100f - i * 75f) }
        val written = part(t, 1950f, 2550f)
        if (written > 0f) {
            withTransform({ translate(-OpeningArt.TAGLINE_WIDTH / 2, 92f) }) {
                clipRect(-6f, -40f, -6f + (OpeningArt.TAGLINE_WIDTH + 12f) * written, 20f) { drawPath(tagline, Script) }
            }
        }
    }

    private inline fun DrawScope.up(height: Float, done: Float, crossinline what: DrawScope.() -> Unit) {
        if (done > 0f) withTransform({ translate(0f, height * (1f - done)) }) { what() }
    }

    private fun DrawScope.wall() {
        drawPath(wall, WallStone)
        clipPath(wall) { joints.forEach { y -> drawLine(Joint.copy(alpha = 0.35f), Offset(20f, y), Offset(106f, y), 0.7f) } }
        drawPath(corner, Stone)
    }

    /** Comes up from below onto the shallow arc that the name stands on. */
    private fun DrawScope.letter(shape: Path, x: Float, t: Float) {
        if (t <= 0f) return
        val there = spring(t, 0f, 560f)
        withTransform({
            translate(x, 52f + x * x / 2400f + 64f * (1f - there))
            rotate(atan(x / 1200f) * 57.3f + 14f * (1f - there), Offset.Zero)
        }) { drawPath(shape, Color.White, alpha = part(t, 0f, 240f)) }
    }

    /** The mast grows out of the tower, then the flag is hoisted and waves on. */
    private fun DrawScope.flag(t: Float) {
        val mast = part(t, 560f, 960f)
        if (mast <= 0f) return
        val foot = -60f
        val top = foot - 70f * mast
        drawLine(Color(0xFFDCEBF6), Offset(0f, foot + 4f), Offset(0f, top), 1.8f, StrokeCap.Round)
        drawCircle(Color.White, 2f, Offset(0f, top))
        val hoisted = part(t, 900f, 1650f)
        if (hoisted <= 0f) return
        val high = 38f
        val y0 = top + 3f + 24f * (1f - hoisted)
        val along = high * 1.5f
        // A point of the flag, in heights of it, where the wind has carried it: still at the mast, most at its free end.
        fun wind(u: Float, v: Float): Offset {
            val part = u / 1.5f
            val swing = sin(part * 5.6f - t / 165f)
            return Offset(0.9f + u * high * (0.965f + 0.01f * swing), y0 + v * high + swing * 3.6f * (part * (2f - part)))
        }
        fun shape(points: List<Offset>) = Path().apply {
            points.forEachIndexed { i, p -> wind(p.x, p.y).let { if (i == 0) moveTo(it.x, it.y) else lineTo(it.x, it.y) } }
            close()
        }
        val cloth = shape(FlagShape.cloth)
        val seen = part(t, 900f, 1150f)
        drawPath(cloth, FlagRed, alpha = seen)
        drawPath(shape(FlagShape.crescent), Color.White, alpha = seen)
        drawPath(shape(FlagShape.star), Color.White, alpha = seen)
        // The folds: lighter where the cloth turns to the light, darker behind.
        val folds = (0..12).map { i ->
            val s = cos(i / 12f * 5.6f - t / 165f) * (i / 12f).coerceAtMost(0.5f) * 2f
            if (s > 0) Color.White.copy(alpha = 0.16f * s) else Color.Black.copy(alpha = -0.2f * s)
        }
        drawPath(cloth, Brush.horizontalGradient(folds, 0.9f, 0.9f + along), alpha = seen)
    }
}

/** The flag of Türkiye as its law measures it (no. 2893), with its height as 1 and the mast at the left. */
internal object FlagShape {
    private fun around(x: Float, r: Float, degrees: Float) = Offset(x + r * cos(degrees * PI.toFloat() / 180f), 0.5f + r * sin(degrees * PI.toFloat() / 180f))

    val cloth: List<Offset> = (0..24).map { Offset(it / 16f, 0f) } + (24 downTo 0).map { Offset(it / 16f, 1f) }

    /** Two circles, 0.5 and 0.4 across, their middles 0.0625 apart; they meet at the horns. */
    val crescent: List<Offset> = run {
        val meet = (0.0625f * 0.0625f + 0.25f * 0.25f - 0.2f * 0.2f) / (2 * 0.0625f)
        val outer = acos(meet / 0.25f) * 180f / PI.toFloat()
        val inner = acos((meet - 0.0625f) / 0.2f) * 180f / PI.toFloat()
        (0..40).map { around(0.5f, 0.25f, outer + (360f - 2 * outer) * it / 40f) } + (0..40).map { around(0.5625f, 0.2f, 360f - inner - (360f - 2 * inner) * it / 40f) }
    }

    /** One point looks to the crescent. */
    val star: List<Offset> = (0 until 10).map { around(0.3625f + 1f / 3f + 0.125f, if (it % 2 == 0) 0.125f else 0.125f * 0.382f, 180f + 36f * it) }
}

/** Whether the phone is set to show less motion. Android says so through the animation scale instead. */
internal expect fun prefersLessMotion(): Boolean
