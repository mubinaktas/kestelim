package app.kestelim.web.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationState
import androidx.compose.animation.core.AnimationVector2D
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.VectorConverter
import androidx.compose.animation.core.animateDecay
import androidx.compose.animation.core.tween
import androidx.compose.animation.splineBasedDecay
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculateCentroid
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import app.kestelim.web.source.MapPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.min
import kotlin.math.pow

/**
 * What part of a map is seen (K-254): the point in the middle and how large a map unit is drawn, in dp. The map moves with the
 * finger, goes on by itself when it is let go, and stays inside [bounds].
 */
@Stable
internal class MapCamera(private val bounds: Rect, middle: MapPoint, zoom: Float) {
    var x by mutableFloatStateOf(middle.x)
        private set
    var y by mutableFloatStateOf(middle.y)
        private set
    /** Dp a map unit (two metres). */
    var zoom by mutableFloatStateOf(zoom)
        private set
    var size by mutableStateOf(Size.Zero)
        private set
    var density by mutableFloatStateOf(1f)
        private set
    /** Pixels at the bottom that a sheet covers: what is shown comes to the middle of the rest. */
    var covered by mutableFloatStateOf(0f)

    private var motion: Job? = null

    /** Pixels a map unit. */
    val scale: Float get() = zoom * density
    private val least: Float get() = if (size.minDimension <= 0f) FAR else min(size.width / bounds.width, size.height / bounds.height) / density

    fun fit(size: Size, density: Float) {
        this.size = size
        this.density = density
        put(x, y, zoom)
    }

    fun screen(p: MapPoint) = Offset((p.x - x) * scale + size.width / 2, (p.y - y) * scale + size.height / 2)
    fun map(at: Offset) = MapPoint((at.x - size.width / 2) / scale + x, (at.y - size.height / 2) / scale + y)
    /** The part of the map that is seen, in map units. */
    val view: Rect get() = (size / scale / 2f).let { Rect(x - it.width, y - it.height, x + it.width, y + it.height) }

    private fun put(x: Float, y: Float, zoom: Float) {
        this.zoom = zoom.coerceIn(least, NEAR)
        this.x = x.coerceIn(bounds.left, bounds.right)
        this.y = y.coerceIn(bounds.top, bounds.bottom)
    }

    fun pan(by: Offset) = put(x - by.x / scale, y - by.y / scale, zoom)

    /** Enlarges around [at]: what lies there stays there. */
    fun zoomAt(at: Offset, factor: Float) {
        val held = map(at)
        zoom = (zoom * factor).coerceIn(least, NEAR)
        put(held.x - (at.x - size.width / 2) / scale, held.y - (at.y - size.height / 2) / scale, zoom)
    }

    fun stop() { motion?.cancel(); motion = null }

    private fun move(scope: CoroutineScope, how: suspend () -> Unit) { stop(); motion = scope.launch { how() } }

    fun zoomBy(scope: CoroutineScope, factor: Float, at: Offset = Offset(size.width / 2, size.height / 2)) = move(scope) {
        var done = 0f
        val all = ln(factor)
        Animatable(0f).animateTo(1f, tween(260, easing = FastOutSlowInEasing)) { zoomAt(at, exp((value - done) * all)); done = value }
    }

    /** Flies to [p]; a long way is made from higher up, so that one sees where it goes. */
    fun show(scope: CoroutineScope, p: MapPoint, zoom: Float = this.zoom) = move(scope) {
        val to = zoom.coerceIn(least, NEAR)
        val y1 = p.y + covered / 2 / (to * density)
        val from = Triple(x, y, this.zoom)
        val far = hypot(p.x - x, y1 - y) * min(this.zoom, to) * density / size.maxDimension.coerceAtLeast(1f)
        val dip = (ln(far.coerceAtLeast(1f)) * 0.9f).coerceAtMost(3.5f)
        Animatable(0f).animateTo(1f, tween((420 + 260 * dip).toInt(), easing = FastOutSlowInEasing)) {
            val t = value
            put(from.first + (p.x - from.first) * t, from.second + (y1 - from.second) * t, exp(ln(from.third) + (ln(to) - ln(from.third)) * t - dip * 4 * t * (1 - t)))
        }
    }

    /** Brings all of [area] into sight. */
    fun show(scope: CoroutineScope, area: Rect) {
        val free = size.height - covered
        val fits = min(size.width * 0.86f / area.width, free * 0.72f / area.height) / density
        show(scope, MapPoint(area.center.x, area.center.y), fits)
    }

    /** Goes on with the speed the finger had. */
    fun fling(scope: CoroutineScope, speed: Offset, density: Density) = move(scope) {
        var last = Offset.Zero
        AnimationState<Offset, AnimationVector2D>(Offset.VectorConverter, Offset.Zero, speed).animateDecay(splineBasedDecay(density)) { pan(value - last); last = value }
    }

    companion object {
        /** A country on a screen, and a single house. */
        const val FAR = 0.0004f
        const val NEAR = 12f

        fun saver(bounds: Rect) = listSaver<MapCamera, Float>({ listOf(it.x, it.y, it.zoom) }, { MapCamera(bounds, MapPoint(it[0], it[1]), it[2]) })
    }
}

private const val DOUBLE_MS = 280L

/**
 * One finger moves the map, two enlarge it, a double tap comes closer, a double tap held and drawn down or up enlarges with one
 * finger, a tap of two fingers steps back, a mouse wheel enlarges around the pointer. [onHold] is a long press.
 */
@Composable
internal fun Modifier.mapGestures(camera: MapCamera, onTap: (Offset) -> Unit, onHold: (Offset) -> Unit): Modifier {
    val tap by rememberUpdatedState(onTap)
    val hold by rememberUpdatedState(onHold)
    return pointerInput(camera) {
        coroutineScope {
            val scope = this
            var tapped: Job? = null
            var lastUp = 0L
            var lastAt = Offset.Unspecified
            awaitEachGesture {
                val down = awaitFirstDown(requireUnconsumed = false)
                camera.stop()
                val again = down.uptimeMillis - lastUp < DOUBLE_MS && lastAt.isSpecified && (down.position - lastAt).getDistance() < 48.dp.toPx()
                if (again) tapped?.cancel()
                lastAt = Offset.Unspecified
                val speed = VelocityTracker().apply { addPosition(down.uptimeMillis, down.position) }
                var way = Offset.Zero
                var turn = 1f
                var moving = false
                var most = 1
                var held = false
                var last = down.uptimeMillis
                while (true) {
                    val event = if (moving || again || most > 1) awaitPointerEvent()
                    else withTimeoutOrNull((down.uptimeMillis + viewConfiguration.longPressTimeoutMillis - last).coerceAtLeast(1)) { awaitPointerEvent() }
                    if (event == null) {
                        held = true
                        hold(down.position)
                        do { val e = awaitPointerEvent(); e.changes.forEach { it.consume() } } while (e.changes.any { it.pressed })
                        break
                    }
                    last = event.changes.maxOf { it.uptimeMillis }
                    val fingers = event.changes.count { it.pressed }
                    if (fingers == 0) break
                    if (fingers != most) speed.resetTracking()
                    most = maxOf(most, fingers)
                    val pan = event.calculatePan()
                    way += pan
                    if (fingers > 1) {
                        val at = event.calculateCentroid(useCurrent = false)
                        val zoom = event.calculateZoom()
                        turn *= zoom
                        if (moving || way.getDistance() > viewConfiguration.touchSlop || turn !in 0.96f..1.04f) {
                            moving = true
                            camera.pan(pan)
                            if (at.isSpecified) camera.zoomAt(at + pan, zoom)
                        }
                    } else if (moving || way.getDistance() > viewConfiguration.touchSlop) {
                        moving = true
                        if (again && most == 1) camera.zoomAt(down.position, 2f.pow(pan.y / 90.dp.toPx()))
                        else {
                            camera.pan(pan)
                            event.changes.firstOrNull { it.pressed }?.let { speed.addPosition(it.uptimeMillis, it.position) }
                        }
                    }
                    event.changes.forEach { it.consume() }
                }
                when {
                    held -> Unit
                    moving -> if (!again) speed.calculateVelocity().let { v -> if (hypot(v.x, v.y) > 120.dp.toPx()) camera.fling(scope, Offset(v.x, v.y), this) }
                    most > 1 -> camera.zoomBy(scope, 0.5f)
                    again -> camera.zoomBy(scope, 2f, down.position)
                    else -> {
                        lastUp = last
                        lastAt = down.position
                        tapped = scope.launch { delay(DOUBLE_MS); tap(down.position) }
                    }
                }
            }
        }
    }.pointerInput(camera) {
        awaitPointerEventScope {
            while (true) {
                val event = awaitPointerEvent()
                if (event.type != PointerEventType.Scroll) continue
                val c = event.changes.first()
                camera.stop()
                camera.zoomAt(c.position, 2f.pow(-c.scrollDelta.y.coerceIn(-1f, 1f) * 0.35f))
                c.consume()
            }
        }
    }
}
