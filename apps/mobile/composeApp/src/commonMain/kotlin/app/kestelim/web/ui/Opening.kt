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
import kotlin.math.min
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** How long the opening takes, in milliseconds; the rest of it is the finished picture standing still. */
internal const val OPENING_MS = 2400f

/** The colour every phone's own start screen has too, so that the opening begins without a flash. */
private val StartBlue = Color(0xFF1A3F6A)

private val Stone = Color(0xFF55B4EA)
private val Script = Color(0xFF8FD0F5)

/**
 * The opening of the app (K-280, plainer since K-291): Kestel's castle rises in one colour, the name comes letter by
 * letter and the line below is written out. A touch ends it. Where the phone asks for less motion, the finished picture is shown shortly.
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
            drawCircle(Brush.radialGradient(listOf(Stone.copy(alpha = 0.22f), Color.Transparent), middle, glow), glow, middle, alpha = part(t, 300f, 1300f))
            // The picture is 390 wide and 350 high, whatever the screen.
            val k = min(min(size.width / 390f, size.height / 350f), 1.5f * density)
            withTransform({
                translate(middle.x, middle.y)
                scale(k, k, Offset.Zero)
            }) { with(art) { draw(t) } }
        }
        Text(
            line, style = MaterialTheme.typography.bodyMedium, color = Color.White,
            modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 36.dp).graphicsLayer { alpha = 0.8f * part(at(), 1300f, 1900f) },
        )
    }
}

/** How far a step from [from] to [to] has come at [t], slowing down towards its end. */
private fun part(t: Float, from: Float, to: Float): Float {
    val x = ((t - from) / (to - from)).coerceIn(0f, 1f)
    return 1f - (1f - x) * (1f - x) * (1f - x)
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

    fun DrawScope.draw(t: Float) {
        // Above the ground only: whatever rises comes out of it.
        clipRect(-195f, -260f, 195f, 0f) {
            up(60f, part(t, 420f, 1050f)) {
                wall()
                withTransform({ scale(-1f, 1f, Offset.Zero) }) { wall() }
            }
            up(70f, part(t, 0f, 560f)) { drawPath(tower, Stone) }
        }
        val ground = 158f * part(t, 200f, 850f)
        if (ground > 0f) drawLine(Stone, Offset(-ground, 0f), Offset(ground, 0f), 1.2f, StrokeCap.Round)
        letters.forEachIndexed { i, (x, shape) -> letter(shape, x, t - 850f - i * 60f) }
        val written = part(t, 1500f, 2150f)
        if (written > 0f) {
            withTransform({ translate(-OpeningArt.TAGLINE_WIDTH / 2, 94f) }) {
                clipRect(-6f, -40f, -6f + (OpeningArt.TAGLINE_WIDTH + 12f) * written, 20f) { drawPath(tagline, Script) }
            }
        }
    }

    private inline fun DrawScope.up(height: Float, done: Float, crossinline what: DrawScope.() -> Unit) {
        if (done > 0f) withTransform({ translate(0f, height * (1f - done)) }) { what() }
    }

    private fun DrawScope.wall() {
        drawPath(wall, Stone)
        drawPath(corner, Stone)
    }

    /** Comes down softly onto the shallow arc that the name stands on. */
    private fun DrawScope.letter(shape: Path, x: Float, t: Float) {
        if (t <= 0f) return
        val there = part(t, 0f, 420f)
        withTransform({
            translate(x, 54f + x * x / 2400f - 22f * (1f - there))
            rotate(atan(x / 1200f) * 57.3f, Offset.Zero)
        }) { drawPath(shape, Color.White, alpha = part(t, 0f, 260f)) }
    }
}

/** Whether the phone is set to show less motion. Android says so through the animation scale instead. */
internal expect fun prefersLessMotion(): Boolean
