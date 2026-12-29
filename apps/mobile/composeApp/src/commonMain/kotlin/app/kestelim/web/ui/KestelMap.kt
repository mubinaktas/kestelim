package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.toSize
import app.kestelim.resources.Res
import app.kestelim.resources.*
import app.kestelim.web.source.BaseMap
import app.kestelim.web.source.WideMap
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.Hood
import app.kestelim.web.source.MapPoint
import app.kestelim.web.source.Spot
import app.kestelim.web.source.SpotKind
import app.kestelim.web.source.Street
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.decodeToImageBitmap
import org.jetbrains.compose.resources.stringResource
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

internal class MapLayer(val kind: SpotKind, val title: StringResource, val icon: ImageVector, val color: Color, /** From this zoom on its places get a sign, before that nothing is drawn. */ val from: Float = 0f)

/** In the order in which places win over one another where there is not room for all. */
internal val MAP_LAYERS = listOf(
    MapLayer(SpotKind.PHARMACY, Res.string.web_city_pharmacy, WebIcons.Pharmacy, Color(0xFFC62828)),
    MapLayer(SpotKind.HEALTH, Res.string.web_city_health, WebIcons.Emergency, Color(0xFFAD1457)),
    MapLayer(SpotKind.SCHOOL, Res.string.web_city_school, WebIcons.Guide, Color(0xFF6A3FA0), 0.06f),
    MapLayer(SpotKind.WORSHIP, Res.string.web_city_worship, WebIcons.Mosque, Color(0xFF2E6B4F), 0.06f),
    MapLayer(SpotKind.TRIP, Res.string.web_city_trip, WebIcons.Place, Color(0xFF7A4B13)),
    MapLayer(SpotKind.MARKET, Res.string.web_city_market, WebIcons.Market, Color(0xFFB45F06)),
    MapLayer(SpotKind.OFFICE, Res.string.web_city_office, WebIcons.Building, Color(0xFF1A3F6A), 0.06f),
    MapLayer(SpotKind.SPORT, Res.string.web_city_sport, WebIcons.Flag, Color(0xFF1565C0), 0.8f),
    MapLayer(SpotKind.PARKING, Res.string.web_city_parking, WebIcons.Parking, Color(0xFF1F5FBF), 0.5f),
    MapLayer(SpotKind.FUEL, Res.string.web_city_fuel, WebIcons.Fuel, Color(0xFF5A6470), 0.3f),
    MapLayer(SpotKind.ASSEMBLY, Res.string.web_city_assembly, WebIcons.Assembly, Color(0xFF0B7A66), 1.1f),
)
internal fun layerOf(kind: SpotKind) = MAP_LAYERS.first { it.kind == kind }

/** What the user has chosen on the map. */
internal sealed interface MapChoice {
    data class OfHood(val hood: Hood) : MapChoice
    data class OfSpot(val spot: Spot) : MapChoice
    data class OfStreet(val street: Street) : MapChoice
    /** Any spot, under a long press or from a page of the app that names it. */
    data class OfPoint(val at: MapPoint, val name: String? = null) : MapChoice
}

/** The map's middle stays within Türkiye, and from farthest away all of it is seen (K-286). */
internal val MAP_BOUNDS = Rect(CityMap.point(42.2, 25.6).x, CityMap.point(42.2, 25.6).y, CityMap.point(35.8, 44.9).x, CityMap.point(35.8, 44.9).y)

/** The district alone. */
internal val KESTEL_BOUNDS = Rect(CityMap.hoods.minOf { it.left } - 60f, CityMap.hoods.minOf { it.top } - 60f, CityMap.hoods.maxOf { it.right } + 60f, CityMap.hoods.maxOf { it.bottom } + 60f)

/** The town's square, where the map opens. */
internal val TOWN = CityMap.point(40.2003, 29.2125)
internal const val TOWN_ZOOM = 0.55f

@Composable
internal fun rememberMapCamera(middle: MapPoint = TOWN, zoom: Float = TOWN_ZOOM): MapCamera =
    rememberSaveable(saver = MapCamera.saver(MAP_BOUNDS)) { MapCamera(MAP_BOUNDS, middle, zoom) }

private class CityLand(val base: BaseMap, val relief: ImageBitmap?, val wide: WideMap?, val woods: Woods?)

/** The ground is read once while the app runs. */
private object CityGround {
    private val lock = Mutex()
    private var read: CityLand? = null

    suspend fun read(): CityLand = lock.withLock {
        read ?: withContext(Dispatchers.Default) {
            val base = quietly { BaseMap.parse(Res.readBytes("files/city/base.txt").decodeToString()) }
            val relief = quietly { Res.readBytes("files/city/relief.jpg").decodeToImageBitmap() }
            val wide = quietly { WideMap.parse(Res.readBytes("files/city/wide.txt").decodeToString()) }
            val woods = quietly { Woods(Res.readBytes("files/city/woods-near.png").decodeToImageBitmap(), Res.readBytes("files/city/woods-far.png").decodeToImageBitmap()) }
            // Without its ground the map still has its borders, streets' names and places.
            CityLand(base ?: BaseMap.parse(""), relief, wide, woods)
        }.also { if (it.relief != null && it.wide != null) read = it }
    }

    private suspend fun <T> quietly(block: suspend () -> T): T? = try { block() } catch (e: CancellationException) { throw e } catch (_: Throwable) { null }
}

/** Kestel's map: moves, enlarges and names things like the map apps people know (K-254). */
@Composable
internal fun KestelMap(
    camera: MapCamera, spots: List<Spot>, chosen: MapChoice?, onTap: (spot: Spot?, at: MapPoint) -> Unit, onHold: (MapPoint) -> Unit,
    modifier: Modifier = Modifier,
    /** The one kind that is looked for: its places are drawn at any size. */
    only: SpotKind? = null,
    /** Where the user stands (K-290). */
    me: MapPoint? = null,
) {
    val density = LocalDensity.current
    val ground by produceState<CityLand?>(null) { value = CityGround.read() }
    val tiles = remember(ground, density.density) { ground?.let { MapTiles(it.base, it.relief, density.density, it.wide, it.woods) } }
    LaunchedEffect(tiles, camera) {
        val t = tiles ?: return@LaunchedEffect
        snapshotFlow { if (camera.size == Size.Zero) null else t.level(camera.zoom).let { l -> Triple(l, t.keys(l, camera.view).toSet(), camera.view) } }
            .collectLatest { need -> if (need != null) t.fill(need.first, need.third) }
    }
    val signs = MAP_LAYERS.associate { it.kind to rememberVectorPainter(it.icon) }
    val measurer = rememberTextMeasurer(cacheSize = 512)
    val small = MaterialTheme.typography.labelMedium
    val names = remember(small) { MapNames(measurer, small) }
    val signed = remember { ArrayList<Pair<Spot, Offset>>() }
    val description = stringResource(Res.string.web_city_description)
    val tap by rememberUpdatedState(onTap)
    val hold by rememberUpdatedState(onHold)
    Canvas(
        modifier.onSizeChanged { camera.fit(it.toSize(), density.density) }.clipToBounds().semantics { contentDescription = description }
            .mapGestures(
                camera,
                onTap = { at ->
                    val near = signed.minByOrNull { (it.second - at).getDistance() }
                    tap(near?.takeIf { (it.second - at).getDistance() < 24 * density.density }?.first, camera.map(at))
                },
                onHold = { hold(camera.map(it)) },
            ),
    ) {
        if (camera.size == Size.Zero) return@Canvas
        val t = tiles
        if (t == null) drawRect(MapTiles.LAND) else with(t) { drawGround(camera) }
        chosen?.let { outline(it, camera) }
        signed.clear()
        names.start(size)
        val picked = (chosen as? MapChoice.OfSpot)?.spot
        val pin = when (chosen) {
            is MapChoice.OfSpot -> chosen.spot.at
            is MapChoice.OfPoint -> chosen.at
            is MapChoice.OfStreet -> chosen.street.label
            else -> null
        }
        pin?.let { camera.screen(it) }?.let { at ->
            names.block(Rect(at.x - 17.dp.toPx(), at.y - 46.dp.toPx(), at.x + 17.dp.toPx(), at.y))
            val name = (chosen as? MapChoice.OfSpot)?.spot?.name ?: (chosen as? MapChoice.OfStreet)?.street?.name ?: (chosen as? MapChoice.OfPoint)?.name
            if (name != null) with(names) { under(name, at + Offset(0f, 3.dp.toPx()), Color(0xFFB3261E), bold = true, always = true) }
        }
        // Seen from afar, Kestel is a spot of its own: its places would only lie on top of each other.
        val far = camera.zoom < FAR_OFF
        val shown = if (far && only == null) emptyList() else drawSigns(camera, spots, picked, only, signs, names, signed)
        with(names) {
            if (camera.zoom < 0.05f) middle("Kestel", camera.screen(HEART), KestelWebColors.Main, if (far) 14f else 15f)
            ground?.wide?.names?.forEach { n -> if (camera.zoom >= n.from() && camera.zoom < (if (n.rank == 0) 0.02f else 0.2f)) middle(n.text, camera.screen(n.at), if (n.rank == 4) Color(0xFF3F7CA8) else if (n.rank == 3) Color(0xFF6A6470) else Color(0xFF3E3B47), if (n.rank == 0) 13.5f else 12f) }
            val hood = (chosen as? MapChoice.OfHood)?.hood
            if (camera.zoom < 1.6f && camera.zoom >= 0.028f) {
                val by = if (hood == null) HOODS_BY_SIZE else listOf(hood) + HOODS_BY_SIZE
                by.forEach { h -> middle(h.name, camera.screen(h.label), if (h == hood) KestelWebColors.Main else Color(0xFF4B5F78), if (camera.zoom < 0.1f) 11f else 13f) }
            }
            if (camera.zoom > 0.45f) shown.forEach { (s, at) -> if (s.name !in NAMELESS) under(s.name, at + Offset(0f, 13.dp.toPx()), layerOf(s.kind).color) }
            if (camera.zoom > 0.7f) streets(camera)
        }
        me?.let { here(camera.screen(it)) }
        pin?.let { pin(camera.screen(it), picked?.let { s -> layerOf(s.kind).color } ?: Color(0xFFC5221F), picked?.let { s -> signs[s.kind] }) }
        scaleBar(camera, names)
    }
}

/** Below this Kestel is no larger than a thumb. */
private const val FAR_OFF = 0.012f
private val HEART = MapPoint(KESTEL_BOUNDS.center.x, KESTEL_BOUNDS.center.y)

/** From which size on a name is written: first the large cities, last the small towns. */
private fun WideMap.Name.from() = when (rank) { 0 -> 0f; 1 -> 0.0035f; 2 -> 0.0011f; 3 -> 0.008f; else -> 0.0006f }

/** What the source gives no name of their own. */
private val NAMELESS = setOf("Cami", "Futbol sahası", "Basketbol sahası", "Spor sahası")
private val HOODS_BY_SIZE by lazy { CityMap.hoods.sortedByDescending { it.km2 } }

private fun DrawScope.outline(chosen: MapChoice, camera: MapCamera) {
    val o = camera.screen(MapPoint(0f, 0f))
    withTransform({ translate(o.x, o.y); scale(camera.scale, camera.scale, Offset.Zero) }) {
        fun line(dp: Float) = Stroke(dp.dp.toPx() / camera.scale, cap = StrokeCap.Round, join = StrokeJoin.Round)
        when (chosen) {
            is MapChoice.OfHood -> MapTiles.hoodPath(chosen.hood.rings).let {
                drawPath(it, KestelWebColors.Main.copy(alpha = 0.10f))
                drawPath(it, Color.White, style = line(5f))
                drawPath(it, KestelWebColors.Main, style = line(2.6f))
            }
            is MapChoice.OfStreet -> Path().also { p -> chosen.street.lines.forEach { l -> l.forEachIndexed { i, s -> if (i == 0) p.moveTo(s.x, s.y) else p.lineTo(s.x, s.y) } } }.let {
                drawPath(it, Color.White, style = line(9f))
                drawPath(it, Color(0xFF1A73E8), style = line(5.5f))
            }
            else -> Unit
        }
    }
}

/** A sign for each place there is room for, a dot for the others. Returns those with a sign. */
private fun DrawScope.drawSigns(camera: MapCamera, spots: List<Spot>, picked: Spot?, only: SpotKind?, signs: Map<SpotKind, Painter>, names: MapNames, signed: MutableList<Pair<Spot, Offset>>): List<Pair<Spot, Offset>> {
    val r = (if (camera.zoom < 0.15f) 9.dp else 12.dp).toPx()
    val dot = 4.dp.toPx()
    val room = Rect(Offset.Zero, size).inflate(r)
    val order = MAP_LAYERS.map { it.kind }
    val whole = ArrayList<Pair<Spot, Offset>>()
    val dots = ArrayList<Pair<Spot, Offset>>()
    spots.sortedBy { order.indexOf(it.kind) }.forEach { s ->
        if (s === picked || only == null && camera.zoom < layerOf(s.kind).from) return@forEach
        val at = camera.screen(s.at)
        if (!room.contains(at)) return@forEach
        (if (names.take(Rect(at, r + 1.dp.toPx()))) whole else dots) += s to at
    }
    dots.forEach { (s, at) ->
        drawCircle(Color.White, dot + 1.2.dp.toPx(), at)
        drawCircle(layerOf(s.kind).color, dot, at)
    }
    whole.asReversed().forEach { (s, at) ->
        drawCircle(Color(0x33000000), r + 1.6.dp.toPx(), at + Offset(0f, 1.dp.toPx()))
        drawCircle(Color.White, r + 1.4.dp.toPx(), at)
        drawCircle(layerOf(s.kind).color, r, at)
        sign(signs.getValue(s.kind), at, r * 1.25f)
    }
    signed += whole
    signed += dots
    return whole
}

private fun DrawScope.sign(painter: Painter, at: Offset, side: Float) = translate(at.x - side / 2, at.y - side / 2) { with(painter) { draw(Size(side, side), colorFilter = ColorFilter.tint(Color.White)) } }

/** The blue dot everyone knows. */
private fun DrawScope.here(at: Offset) {
    drawCircle(Color(0x331A73E8), 22.dp.toPx(), at)
    drawCircle(Color(0x33000000), 10.dp.toPx(), at + Offset(0f, 1.dp.toPx()))
    drawCircle(Color.White, 9.5.dp.toPx(), at)
    drawCircle(Color(0xFF1A73E8), 7.dp.toPx(), at)
}

/** The large pin whose tip stands on the chosen spot. */
internal fun DrawScope.pin(tip: Offset, color: Color, icon: Painter?) {
    val r = 15.dp.toPx()
    val head = tip - Offset(0f, 29.dp.toPx())
    fun shape(r: Float, tip: Offset) = Path().apply {
        arcTo(Rect(head, r), 150f, 240f, true)
        lineTo(tip.x, tip.y)
        close()
    }
    drawOval(Color(0x40000000), tip - Offset(7.dp.toPx(), 2.5.dp.toPx()), Size(14.dp.toPx(), 5.dp.toPx()))
    drawPath(shape(r + 1.8.dp.toPx(), tip + Offset(0f, 1.5.dp.toPx())), Color.White)
    drawPath(shape(r, tip), color)
    if (icon != null) sign(icon, head, r * 1.25f) else drawCircle(Color.White, 5.5.dp.toPx(), head)
}

/** Places names so that none covers another. */
private class MapNames(private val measurer: androidx.compose.ui.text.TextMeasurer, private val style: TextStyle) {
    private val taken = ArrayList<Rect>()
    private var canvas = Rect.Zero

    fun start(size: Size) { taken.clear(); canvas = Rect(Offset.Zero, size) }
    fun block(area: Rect) { taken += area }
    fun take(area: Rect): Boolean { if (taken.any { it.overlaps(area) }) return false; taken += area; return true }

    private fun laid(text: String, bold: Boolean, size: Float, width: Int = Constraints.Infinity) =
        measurer.measure(text, style.copy(fontSize = size.sp, lineHeight = (size * 1.15f).sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Medium, textAlign = TextAlign.Center), maxLines = 2, constraints = Constraints(maxWidth = width))

    private fun DrawScope.write(laid: TextLayoutResult, at: Offset, color: Color) {
        drawText(laid, Color.White, at, alpha = 0.92f, drawStyle = Stroke(3.2.dp.toPx(), join = StrokeJoin.Round))
        drawText(laid, color, at)
    }

    fun DrawScope.under(text: String, top: Offset, color: Color, bold: Boolean = false, always: Boolean = false) {
        if (!canvas.inflate(60.dp.toPx()).contains(top)) return
        val l = laid(text, bold, 12f, 128.dp.roundToPx())
        val at = Offset(top.x - l.size.width / 2f, top.y)
        val box = Rect(at, l.size.toSize())
        if (always) block(box) else if (!take(box)) return
        write(l, at, color)
    }

    fun DrawScope.middle(text: String, at: Offset, color: Color, size: Float) {
        if (!canvas.inflate(60.dp.toPx()).contains(at)) return
        val l = laid(text, true, size, 120.dp.roundToPx())
        val from = Offset(at.x - l.size.width / 2f, at.y - l.size.height / 2f)
        if (take(Rect(from, l.size.toSize()).inflate(2.dp.toPx()))) write(l, from, color)
    }

    /** Along the street, where a part of it is seen that is long enough. */
    fun DrawScope.streets(camera: MapCamera) {
        val view = camera.view
        CityMap.streets.forEach { s ->
            val long = s.length * camera.scale
            if (long < 44.dp.toPx()) return@forEach
            val way = s.places.firstOrNull { (_, p) -> p.x in view.left..view.right && p.y in view.top..view.bottom }?.first ?: return@forEach
            val l = laid(s.name, false, 11.5f)
            if (l.size.width > long * 1.05f) return@forEach
            val half = l.size.width / 2f / camera.scale
            val a = camera.screen(s.at((s.length * way - half).coerceAtLeast(0f)))
            val b = camera.screen(s.at((s.length * way + half).coerceAtMost(s.length)))
            // A name on a sharp bend would lie across the houses.
            if (hypot(b.x - a.x, b.y - a.y) < l.size.width * 0.86f) return@forEach
            val mid = camera.screen(s.at(s.length * way))
            val center = Offset((a.x + b.x) / 4 + mid.x / 2, (a.y + b.y) / 4 + mid.y / 2)
            var turn = atan2(b.y - a.y, b.x - a.x)
            if (turn > PI / 2) turn -= PI.toFloat() else if (turn < -PI / 2) turn += PI.toFloat()
            val w = l.size.width * abs(cos(turn)) + l.size.height * abs(sin(turn))
            val h = l.size.width * abs(sin(turn)) + l.size.height * abs(cos(turn))
            if (!take(Rect(center.x - w / 2, center.y - h / 2, center.x + w / 2, center.y + h / 2))) return@forEach
            rotate(turn * 180f / PI.toFloat(), center) { write(l, center - Offset(l.size.width / 2f, l.size.height / 2f), Color(0xFF55606C)) }
        }
    }

    fun DrawScope.note(text: String, at: Offset): Float {
        val l = laid(text, false, 11f)
        write(l, at - Offset(0f, l.size.height.toFloat()), Color(0xFF3F4A55))
        return l.size.width.toFloat()
    }
}

private val STEPS = listOf(20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000)

/** How long a stretch on the map is in the world, and whose map it is. */
private fun DrawScope.scaleBar(camera: MapCamera, names: MapNames) {
    val metre = camera.scale / CityMap.METRES
    val step = STEPS.lastOrNull { it * metre < 90.dp.toPx() } ?: STEPS[0]
    val y = size.height - camera.covered - 10.dp.toPx()
    val x = 12.dp.toPx()
    if (y < size.height * 0.4f) return
    val end = x + step * metre
    val line = Path().apply { moveTo(x, y - 5.dp.toPx()); lineTo(x, y); lineTo(end, y); lineTo(end, y - 5.dp.toPx()) }
    drawPath(line, Color.White, style = Stroke(4.dp.toPx(), cap = StrokeCap.Round))
    drawPath(line, Color(0xFF3F4A55), style = Stroke(1.6.dp.toPx(), cap = StrokeCap.Round))
    with(names) {
        note(if (step < 1000) "$step m" else "${step / 1000} km", Offset(x + 4.dp.toPx(), y - 4.dp.toPx()))
        note("© OpenStreetMap", Offset(maxOf(end, x + 40.dp.toPx()) + 10.dp.toPx(), y + 4.dp.toPx()))
    }
}
