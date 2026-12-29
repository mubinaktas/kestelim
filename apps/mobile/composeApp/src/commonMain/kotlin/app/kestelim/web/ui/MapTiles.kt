package app.kestelim.web.ui

import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.ImageBitmapConfig
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import app.kestelim.web.source.BaseMap
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.MapPoint
import app.kestelim.web.source.WideMap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlinx.coroutines.yield
import kotlin.math.floor
import kotlin.math.log2
import kotlin.math.pow
import kotlin.math.roundToInt

internal data class TileKey(val level: Int, val x: Int, val y: Int)

/** Woods around Kestel (ESA WorldCover, CC BY 4.0): the region finely, the country coarsely; clear where there are none. */
internal class Woods(val near: ImageBitmap, val far: ImageBitmap)

/**
 * The map's ground as square pictures (K-254). They are drawn once, away from the screen, and kept: moving the map then only moves
 * pictures, however much lies on them. While one is missing, a coarser or finer one stands in.
 */
internal class MapTiles(private val base: BaseMap, private val relief: ImageBitmap?, private val density: Float, private val wide: WideMap? = null, private val woods: Woods? = null) {
    private val done = mutableStateMapOf<TileKey, ImageBitmap>()
    private val order = LinkedHashSet<TileKey>()
    private val worker = Dispatchers.Default.limitedParallelism(1)
    private val paths = HashMap<BaseMap.Chunk, Path>()
    private val borders by lazy { CityMap.hoods.map { hoodPath(it.rings) } }
    private val around = HashMap<WideMap.Shape, Path>()
    private val kestel by lazy { Path().apply { borders.forEach { addPath(it) } } }
    /** What the ground holds beside Kestel. */
    private val outside by lazy {
        Path().apply {
            fillType = PathFillType.EvenOdd
            // Without the land around, all of it.
            val r = base.reach
            addRect(if (wide == null || r == null) Rect(-900_000f, -900_000f, 900_000f, 900_000f) else Rect(r[0] - 4, r[1] - 4, r[2] + 4, r[3] + 4))
            borders.forEach { addPath(it) }
        }
    }

    private fun units(level: Int) = TILE / (density * 2f.pow(level))

    fun level(zoom: Float) = log2(zoom).roundToInt().coerceIn(COARSE, FINE)

    fun keys(level: Int, view: Rect): List<TileKey> {
        val u = units(level)
        val cx = view.center.x / u - 0.5f
        val cy = view.center.y / u - 0.5f
        val keys = ArrayList<TileKey>()
        for (y in floor(view.top / u).toInt()..floor(view.bottom / u).toInt()) for (x in floor(view.left / u).toInt()..floor(view.right / u).toInt()) keys += TileKey(level, x, y)
        return keys.sortedBy { (it.x - cx) * (it.x - cx) + (it.y - cy) * (it.y - cy) }
    }

    /** The level drawn first, a few pictures only: it stands in while the map moves on. */
    private fun standIn(level: Int) = if (level > KESTEL) KESTEL else maxOf(COARSE, level - 2)

    /** Draws what is missing for [camera], the middle first; stops between two pictures when the map has moved on. */
    suspend fun fill(level: Int, view: Rect) {
        for (k in keys(standIn(level), view) + keys(level, view)) {
            currentCoroutineContext().ensureActive()
            if (k in done) { order.remove(k); order.add(k); continue }
            // What is begun is kept, also when the map moves on meanwhile.
            val picture = withContext(NonCancellable + worker) { draw(k) }
            done[k] = picture
            order.add(k)
            while (order.size > KEEP) order.first().let { order.remove(it); done.remove(it) }
            yield()
        }
    }

    fun DrawScope.drawGround(camera: MapCamera) {
        drawRect(LAND)
        val level = level(camera.zoom)
        val now = keys(level, camera.view)
        if (now.any { it !in done }) {
            for (l in maxOf(COARSE, level - 6) until level) keys(l, camera.view).forEach { put(it, camera) }
            if (level < FINE) keys(level + 1, camera.view).forEach { put(it, camera) }
        }
        now.forEach { put(it, camera) }
    }

    private fun DrawScope.put(k: TileKey, camera: MapCamera) {
        val picture = done[k] ?: return
        val u = units(k.level)
        val a = camera.screen(MapPoint(k.x * u, k.y * u))
        val b = camera.screen(MapPoint((k.x + 1) * u, (k.y + 1) * u))
        // Whole pixels on both sides, so that no seam shows.
        val from = IntOffset(a.x.roundToInt(), a.y.roundToInt())
        val to = IntOffset(b.x.roundToInt(), b.y.roundToInt())
        drawImage(picture, dstOffset = from, dstSize = IntSize(to.x - from.x, to.y - from.y), filterQuality = FilterQuality.Low)
    }

    internal fun draw(k: TileKey): ImageBitmap {
        val picture = ImageBitmap(TILE, TILE, ImageBitmapConfig.Argb8888)
        val u = units(k.level)
        val area = Rect(k.x * u, k.y * u, (k.x + 1) * u, (k.y + 1) * u)
        val scale = TILE / u
        CanvasDrawScope().draw(Density(density), LayoutDirection.Ltr, Canvas(picture), Size(TILE.toFloat(), TILE.toFloat())) {
            drawRect(LAND)
            withTransform({ scale(scale, scale, Offset.Zero); translate(-area.left, -area.top) }) { ground(area, 2f.pow(k.level)) }
        }
        picture.prepareToDraw()
        return picture
    }

    private fun path(c: BaseMap.Chunk, closed: Boolean) = paths.getOrPut(c) {
        Path().apply {
            fillType = PathFillType.EvenOdd
            c.shapes.forEach { rings ->
                rings.forEach { r ->
                    moveTo(r[0], r[1])
                    for (i in 2 until r.size step 2) lineTo(r[i], r[i + 1])
                    if (closed) close()
                }
            }
        }
    }

    private fun path(s: WideMap.Shape, closed: Boolean) = around.getOrPut(s) {
        Path().apply {
            fillType = PathFillType.EvenOdd
            s.rings.forEach { r ->
                moveTo(r[0], r[1])
                for (i in 2 until r.size step 2) lineTo(r[i], r[i + 1])
                if (closed) close()
            }
        }
    }

    /** Lands and seas, beneath everything. */
    private fun DrawScope.lands(w: WideMap, area: Rect, zoom: Float) {
        val near = area.inflate(4f / zoom)
        fun each(kind: Char, draw: (Path) -> Unit) = w.within(kind, near.left, near.top, near.right, near.bottom).forEach { draw(path(it, true)) }
        drawRect(WATER, Offset(near.left, near.top), Size(near.width, near.height))
        each('n') { drawPath(it, ABROAD); drawPath(it, Color(0xFFB9B2A4), style = Stroke(0.8f / zoom)) }
        each('l') { drawPath(it, LAND) }
        each('w') { drawPath(it, WATER) }
        each('l') { drawPath(it, if (zoom < 0.03f) Color(0xFFB7A9C2) else Color(0x80A08FB0), style = Stroke((if (zoom < 0.002f) 0.7f else 1.2f) / zoom, join = StrokeJoin.Round)) }
    }

    /** Districts and main roads around Kestel, and Kestel itself where it is only a spot. */
    private fun DrawScope.neighbours(w: WideMap, area: Rect, zoom: Float) {
        val near = area.inflate(12f / zoom)
        fun each(kind: Char, draw: (Path) -> Unit) = w.within(kind, near.left, near.top, near.right, near.bottom).forEach { draw(path(it, false)) }
        fun line(dp: Float, dash: PathEffect? = null) = Stroke(dp / zoom, cap = if (dash == null) StrokeCap.Round else StrokeCap.Butt, join = StrokeJoin.Round, pathEffect = dash)
        woods?.let { t ->
            fun picture(p: ImageBitmap, north: Double, west: Double, south: Double, east: Double) {
                val a = CityMap.point(north, west)
                val b = CityMap.point(south, east)
                withTransform({ translate(a.x, a.y); scale((b.x - a.x) / p.width, (b.y - a.y) / p.height, Offset.Zero) }) { drawImage(p, filterQuality = FilterQuality.Medium) }
            }
            fun country() = picture(t.far, 42.2, 25.5, 35.7, 45.0)
            if (zoom < 0.004f) country() else {
                // Beyond the finer picture the coarse one goes on.
                val a = CityMap.point(41.1, 28.0)
                val b = CityMap.point(39.4, 31.0)
                clipRect(a.x, a.y, b.x, b.y, ClipOp.Difference) { country() }
                picture(t.near, 41.1, 28.0, 39.4, 31.0)
            }
            each('w') { drawPath(it, WATER) }
        }
        if (zoom > 0.002f) each('d') { drawPath(it, Color(0xFF9C8BB0), style = line(1.2f, PathEffect.dashPathEffect(floatArrayOf(6f / zoom, 3f / zoom)))) }
        val grown = (zoom / 0.02f).coerceIn(0f, 1f)
        if (zoom > 0.0012f) {
            if (zoom > 0.004f) each('R') { drawPath(it, ROAD_EDGE, style = line(1.6f + 1.8f * grown)) }
            if (zoom > 0.004f) each('R') { drawPath(it, Color.White, style = line(0.8f + 1.6f * grown)) }
            listOf('h', 'M').forEach { k -> each(k) { drawPath(it, MAIN_EDGE, style = line(1.5f + 2.5f * grown)) } }
            listOf('h', 'M').forEach { k -> each(k) { drawPath(it, MAIN, style = line(0.8f + 2f * grown)) } }
        }
    }

    /** [zoom] in dp a unit; widths below are dp, turned into map units. */
    private fun DrawScope.ground(area: Rect, zoom: Float) {
        val near = area.inflate(20f / zoom)
        fun each(kind: Char, closed: Boolean, draw: (Path) -> Unit) = base.within(kind, near.left, near.top, near.right, near.bottom).forEach { draw(path(it, closed)) }
        fun line(dp: Float, cap: StrokeCap = StrokeCap.Round, dash: PathEffect? = null) = Stroke(dp / zoom, cap = cap, join = StrokeJoin.Round, pathEffect = dash)
        /** As wide as in the world, but never thinner than [least] dp. */
        fun wide(metres: Float, least: Float) = maxOf(metres / CityMap.METRES * zoom, least)

        wide?.let { lands(it, area, zoom) }
        // From far away only its land is seen, marked.
        if (zoom < 0.012f) {
            wide?.let { neighbours(it, area, zoom) }
            drawPath(kestel, HERE.copy(alpha = 0.30f))
            drawPath(kestel, HERE.copy(alpha = 0.55f), style = line(1f))
            return
        }
        FILLS.forEach { (kind, color) -> each(kind, true) { drawPath(it, color) } }
        relief?.let { r ->
            withTransform({ translate(RELIEF_LEFT, RELIEF_TOP); scale(RELIEF_STEP, RELIEF_STEP, Offset.Zero) }) {
                drawImage(r, alpha = if (zoom < 0.5f) 1f else if (zoom < 1.5f) 0.7f else 0.4f, blendMode = BlendMode.Multiply, filterQuality = FilterQuality.Medium)
            }
        }
        each('w', true) { drawPath(it, WATER) }
        each('D', false) { drawPath(it, WATER, style = line(wide(5f, 1f))) }
        if (zoom > 0.75f) each(BaseMap.HOUSES, true) { p ->
            drawPath(p, HOUSE)
            if (zoom > 1.2f) drawPath(p, HOUSE_EDGE, style = line(0.7f))
        }
        if (zoom > 0.3f) each('K', false) { drawPath(it, Color(0xFFC9BFA8), style = line(1.1f, StrokeCap.Butt, PathEffect.dashPathEffect(floatArrayOf(4f / zoom, 3f / zoom)))) }
        val small = zoom > 0.12f
        val roads = listOfNotNull(
            Triple('V', wide(4f, 1.2f), 0.9f).takeIf { zoom > 0.6f },
            Triple('N', wide(7f, if (zoom > 0.4f) 1.8f else 0.8f), 0.9f).takeIf { small },
            Triple('R', wide(10f, if (small) 2.6f else 1.4f), 1f),
            Triple('M', wide(13f, if (small) 3.6f else 2f), 1.2f),
        )
        roads.forEach { (kind, w, edge) -> each(kind, false) { drawPath(it, if (kind == 'M') MAIN_EDGE else ROAD_EDGE, style = line(w + edge)) } }
        roads.forEach { (kind, w, _) -> each(kind, false) { drawPath(it, if (kind == 'M') MAIN else Color.White, style = line(w)) } }
        each('T', false) {
            drawPath(it, Color(0xFF8C929A), style = line(1.6f))
            if (zoom > 0.5f) drawPath(it, Color(0xFF8C929A), style = line(4.5f, StrokeCap.Butt, PathEffect.dashPathEffect(floatArrayOf(0.9f / zoom, 6f / zoom))))
        }
        drawPath(outside, LAND.copy(alpha = if (zoom < 0.12f) 1f else 0.82f))
        wide?.let { w -> clipPath(kestel, ClipOp.Difference) { neighbours(w, area, zoom) } }
        borders.forEach { drawPath(it, BORDER, style = line(if (zoom < 0.15f) 0.8f else 1.3f, StrokeCap.Butt, if (zoom < 0.1f) null else PathEffect.dashPathEffect(floatArrayOf(7f / zoom, 4f / zoom)))) }
    }

    internal companion object {
        const val TILE = 512
        /** All of Türkiye on a phone, all of Kestel, a single house. */
        const val COARSE = -12
        const val KESTEL = -5
        const val FINE = 4
        /** A megabyte each; a large screen shows about forty. */
        const val KEEP = 64
        /** How relief.jpg lies on the map: 12 units a pixel. */
        const val RELIEF_LEFT = 220.6f
        const val RELIEF_TOP = 381.6f
        const val RELIEF_STEP = 12f

        val LAND = Color(0xFFF4F2EC)
        val ABROAD = Color(0xFFE9E5DB)
        val HERE = Color(0xFF1A73E8)
        val WATER = Color(0xFFA6D1EE)
        val HOUSE = Color(0xFFD9D2C4)
        val HOUSE_EDGE = Color(0xFFB8AF9E)
        val ROAD_EDGE = Color(0xFFD3CDC0)
        val MAIN = Color(0xFFFCD97C)
        val MAIN_EDGE = Color(0xFFDDAE45)
        val BORDER = Color(0x996B7C93)
        val FILLS = listOf(
            'C' to Color(0xFFEBF0D9), 'G' to Color(0xFFE3EED1), 'S' to Color(0xFFDCE9CB), 'F' to Color(0xFFC8E2BB),
            't' to Color(0xFFEDEAE3), 'i' to Color(0xFFE5E4EC), 'o' to Color(0xFFE6EFD2), 's' to Color(0xFFD9E8C9), 'f' to Color(0xFFC5E0B8),
            'q' to Color(0xFFE0D9CE), 'g' to Color(0xFFC3E6B2), 'c' to Color(0xFFCBDCC4), 'p' to Color(0xFFAEDDB0),
        )

        fun hoodPath(rings: List<List<MapPoint>>) = Path().apply {
            fillType = PathFillType.EvenOdd
            rings.forEach { r -> r.forEachIndexed { i, p -> if (i == 0) moveTo(p.x, p.y) else lineTo(p.x, p.y) }; close() }
        }
    }
}
