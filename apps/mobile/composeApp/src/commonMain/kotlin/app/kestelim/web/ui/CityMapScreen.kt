package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculateCentroid
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.toSize
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.Hood
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MapPoint
import app.kestelim.web.source.Market
import app.kestelim.web.source.OpenArea
import app.kestelim.web.source.Spot
import app.kestelim.web.source.SpotKind
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource
import kotlin.math.min

private class Layer(val kind: SpotKind, val title: StringResource, val icon: ImageVector, val color: Color)

private val LAYERS = listOf(
    Layer(SpotKind.PHARMACY, Res.string.web_city_pharmacy, WebIcons.Pharmacy, Color(0xFFC62828)),
    Layer(SpotKind.ASSEMBLY, Res.string.web_city_assembly, WebIcons.Assembly, Color(0xFF0B7A66)),
    Layer(SpotKind.MARKET, Res.string.web_city_market, WebIcons.Market, Color(0xFFB45F06)),
    Layer(SpotKind.WORSHIP, Res.string.web_city_worship, WebIcons.Mosque, Color(0xFF2E6B4F)),
    Layer(SpotKind.SCHOOL, Res.string.web_city_school, WebIcons.Guide, Color(0xFF6A3FA0)),
    Layer(SpotKind.HEALTH, Res.string.web_city_health, WebIcons.Emergency, Color(0xFFAD1457)),
    Layer(SpotKind.PARK, Res.string.web_city_park, WebIcons.Landscape, Color(0xFF3B7D23)),
    Layer(SpotKind.SPORT, Res.string.web_city_sport, WebIcons.Flag, Color(0xFF1565C0)),
    Layer(SpotKind.TRIP, Res.string.web_city_trip, WebIcons.Place, Color(0xFF7A4B13)),
)
private val OPEN_AT_START = setOf(SpotKind.PHARMACY, SpotKind.ASSEMBLY, SpotKind.MARKET, SpotKind.TRIP)
private fun layerOf(kind: SpotKind) = LAYERS.first { it.kind == kind }

/** Quiet fills, so that neighbours differ. */
private val FILLS = listOf(0xFFE6EFD9, 0xFFF4E9D3, 0xFFDDEBF0, 0xFFEFE1E4, 0xFFE3E2F0).map { Color(it) }
private const val EDGE = 24f

private class CityPaths {
    private fun path(line: List<MapPoint>, closed: Boolean, into: Path = Path()) = into.apply {
        line.forEachIndexed { i, p -> if (i == 0) moveTo(p.x, p.y) else lineTo(p.x, p.y) }
        if (closed) close()
    }
    private fun together(lines: List<List<MapPoint>>, closed: Boolean) = Path().apply { lines.forEach { path(it, closed, this) } }

    val hoods = CityMap.hoods.associateWith { h -> together(h.rings, true).apply { fillType = PathFillType.EvenOdd } }
    val main = together(CityMap.mainRoads, false)
    val roads = together(CityMap.roads, false)
    val small = together(CityMap.smallRoads, false)
    val waters = together(CityMap.waters, true)
    val lanes = together(CityMap.lanes + CityMap.streets.filter { !it.drawn }.flatMap { it.lines }, false)
    val bounds = Rect(CityMap.hoods.minOf { it.left } - EDGE, CityMap.hoods.minOf { it.top } - EDGE, CityMap.hoods.maxOf { it.right } + EDGE, CityMap.hoods.maxOf { it.bottom } + EDGE)
}

/** How the map lies on a canvas: the whole district fits at scale 1. */
private class View(val size: Size, val bounds: Rect, zoom: ZoomState) {
    private val fit = min(size.width / bounds.width, size.height / bounds.height)
    val scale = fit * zoom.scale
    private val center = Offset(size.width / 2, size.height / 2)
    val origin = center + zoom.offset - bounds.center * scale
    fun of(p: MapPoint) = Offset(p.x, p.y) * scale + origin
    fun back(o: Offset) = ((o - origin) / scale).let { MapPoint(it.x, it.y) }
}

/** Kestel's neighbourhoods and what is where in them, on the app's own map (K-250). */
@Composable
fun CityMapScreen(
    duty: WebContentViewModel<DutyList>,
    areas: WebContentViewModel<List<OpenArea>>,
    markets: WebContentViewModel<List<Market>>,
    nowMs: Long,
    modifier: Modifier = Modifier,
    myPlace: String? = null,
    onPlace: (MapPlace) -> Unit = {},
) {
    val pharmacies = duty.state.collectAsStateWithLifecycle().value.content
    val open = areas.state.collectAsStateWithLifecycle().value.content
    val bazaars = markets.state.collectAsStateWithLifecycle().value.content
    val days = org.jetbrains.compose.resources.stringArrayResource(Res.array.web_city_days)
    val spots = remember(pharmacies, open, bazaars, days) {
        pharmacies?.pharmacies.orEmpty().filter { !it.isOver(nowMs) }.mapNotNull { p -> Spot(SpotKind.PHARMACY, p.name, p.lat ?: return@mapNotNull null, p.lng ?: return@mapNotNull null, p.address) } +
            open.orEmpty().map { Spot(SpotKind.ASSEMBLY, it.name, it.lat, it.lng) } +
            bazaars.orEmpty().mapNotNull { m -> Spot(SpotKind.MARKET, m.name, m.lat ?: return@mapNotNull null, m.lng ?: return@mapNotNull null, days.getOrElse(m.day - 1) { "" }) } +
            CityMap.spots
    }
    val offered = LAYERS.filter { l -> spots.any { it.kind == l.kind } }
    var shown by rememberSaveable { mutableStateOf(OPEN_AT_START.joinToString(",") { it.name }) }
    val kinds = shown.split(',').filter { it.isNotEmpty() }.map(SpotKind::valueOf).toSet()
    var hoodName by rememberSaveable { mutableStateOf(myPlace) }
    val hood = CityMap.hoods.firstOrNull { it.name == hoodName }
    var spot by remember { mutableStateOf<Spot?>(null) }
    var focus by remember { mutableStateOf<MapPoint?>(null) }
    var query by rememberSaveable { mutableStateOf("") }
    val visible = spots.filter { it.kind in kinds }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_city_map)) }
        padded("find") { SearchField(query, { query = it }, stringResource(Res.string.web_city_find)) }
        if (query.trim().length > 1) {
            val found = found(query, spots)
            padded("found") {
                if (found.isEmpty()) Text(stringResource(Res.string.web_search_none), style = MaterialTheme.typography.bodyMedium)
                else RowGroup(found) { f ->
                    MenuRow(listOfNotNull(f.name, f.hood?.name?.takeIf { it != f.name }).joinToString(", "), f.icon, external = false, onClick = {
                        query = ""
                        spot = f.spot
                        f.spot?.let { shown = (kinds + it.kind).joinToString(",") { k -> k.name } }
                        hoodName = f.hood?.name
                        focus = f.at
                    })
                }
            }
        }
        padded("layers") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                offered.forEach { l ->
                    LayerChip(l, l.kind in kinds) { on -> shown = (if (on) kinds + l.kind else kinds - l.kind).joinToString(",") { it.name } }
                }
            }
        }
        padded("map") {
            CityCanvas(visible, hood, spot, onHood = { hoodName = it?.name; spot = null }, onSpot = { spot = it; hoodName = it.hood?.name }, focus = focus)
        }
        spot?.let { s -> padded("spot") { SpotCard(s) } }
        if (hood != null) {
            padded("hood") { HoodCard(hood, onPlace) }
            val inside = visible.filter { it.hood == hood && it !== spot }.sortedBy { LAYERS.indexOf(layerOf(it.kind)) }
            if (inside.isNotEmpty()) {
                padded("insideTitle") { SectionTitle(stringResource(Res.string.web_city_inside, hood.name)) }
                padded("inside") { RowGroup(inside) { SpotRow(it, null) } }
            }
            // Outside the neighbourhood, the nearest of each kind it has none of.
            val near = kinds.filter { k -> inside.none { it.kind == k } }.mapNotNull { k -> visible.filter { it.kind == k && it !== spot }.minByOrNull { CityMap.metres(it.at, hood.label) } }.sortedBy { CityMap.metres(it.at, hood.label) }
            if (near.isNotEmpty()) {
                padded("nearTitle") { SectionTitle(stringResource(Res.string.web_city_near)) }
                padded("near") { RowGroup(near) { SpotRow(it, CityMap.metres(it.at, hood.label)) } }
            }
        }
        padded("officialTitle") { SectionTitle(stringResource(Res.string.web_city_official)) }
        padded("official") {
            val browser = LocalInAppBrowser.current
            RowGroup(listOf(Triple(Res.string.web_city_zoning, WebIcons.Construction, ExternalSites.ZONING_STATUS), Triple(Res.string.web_city_parcel, WebIcons.Landscape, ExternalSites.PARCEL), Triple(Res.string.web_quick_city_guide, WebIcons.Signpost, ExternalSites.CITY_GUIDE))) { (title, icon, url) ->
                MenuRow(stringResource(title), icon, external = true, onClick = { browser.open(url) })
            }
        }
        padded("note") { Text(stringResource(Res.string.web_city_note), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560)) }
    }
}

private class Found(val name: String, val icon: ImageVector, val at: MapPoint, val hood: Hood?, val spot: Spot? = null)

private const val MOST_FOUND = 6

private fun found(query: String, spots: List<Spot>): List<Found> =
    (CityMap.hoods.filter { SearchText.matches(it.name, query) }.map { Found(it.name, WebIcons.City, it.label, it) } +
        CityMap.streets.filter { SearchText.matches(it.name, query) }.map { Found(it.name, WebIcons.Road, it.label, CityMap.hoodAt(it.label)) } +
        spots.filter { SearchText.matches(it.name, query) }.map { Found(it.name, layerOf(it.kind).icon, it.at, it.hood, it) }).take(MOST_FOUND)

@Composable
private fun LayerChip(layer: Layer, on: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.clip(RoundedCornerShape(24.dp)).background(if (on) layer.color else Color.White)
            .toggleable(value = on, role = Role.Checkbox, onValueChange = onChange).heightIn(min = 48.dp).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(layer.icon, null, tint = if (on) Color.White else layer.color, modifier = Modifier.size(18.dp))
        Text(stringResource(layer.title), style = MaterialTheme.typography.labelLarge, color = if (on) Color.White else KestelWebColors.Text)
    }
}

@Composable
internal fun CityCanvas(
    spots: List<Spot>, hood: Hood?, spot: Spot?, onHood: (Hood?) -> Unit, onSpot: (Spot) -> Unit,
    focus: MapPoint? = null, pin: MapPoint? = null, onPin: ((MapPoint) -> Unit)? = null,
) {
    val paths = remember { CityPaths() }
    val zoom = remember { ZoomState(max = 60f) }
    var canvas by remember { mutableStateOf(Size.Zero) }
    val pinned by rememberUpdatedState(onPin)
    LaunchedEffect(focus, canvas != Size.Zero) {
        if (focus != null && canvas != Size.Zero) { zoom.reset(); zoom.show(canvas, View(canvas, paths.bounds, zoom).of(focus), if (pinned != null && CityMap.hoodAt(focus)?.label == focus) 9f else 26f) }
    }
    val measurer = rememberTextMeasurer(cacheSize = 96)
    val name = MaterialTheme.typography.labelMedium.copy(color = KestelWebColors.Navy)
    val description = stringResource(Res.string.web_city_description)
    val now by rememberUpdatedState(spots)
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        Box(Modifier.fillMaxWidth().height(440.dp).background(Color(0xFFF3F1EA))) {
            Canvas(
                Modifier.fillMaxSize().onSizeChanged { canvas = it.toSize() }.clipToBounds().semantics { contentDescription = description }
                    .pointerInput(Unit) {
                        detectTapGestures(onDoubleTap = { zoom.transform(size.toSize(), it, Offset.Zero, 2.5f) }) { tap ->
                            val view = View(size.toSize(), paths.bounds, zoom)
                            pinned?.let { put -> view.back(tap).let { if (CityMap.hoodAt(it) != null) put(it) }; return@detectTapGestures }
                            val near = now.minByOrNull { (view.of(it.at) - tap).getDistance() }
                            if (near != null && (view.of(near.at) - tap).getDistance() < 24.dp.toPx()) onSpot(near) else onHood(CityMap.hoodAt(view.back(tap)))
                        }
                    }
                    .pointerInput(Unit) {
                        awaitEachGesture {
                            awaitFirstDown(requireUnconsumed = false)
                            do {
                                val event = awaitPointerEvent()
                                // One finger scrolls the page until the map is enlarged.
                                if (event.changes.count { it.pressed } > 1 || zoom.zoomed) {
                                    val centroid = event.calculateCentroid(useCurrent = false)
                                    if (centroid.isSpecified) zoom.transform(size.toSize(), centroid, event.calculatePan(), event.calculateZoom())
                                    event.changes.forEach { if (it.positionChanged()) it.consume() }
                                }
                            } while (event.changes.any { it.pressed })
                        }
                    },
            ) {
                val view = View(size, paths.bounds, zoom)
                fun line(width: Float) = Stroke(width.dp.toPx() / view.scale, cap = StrokeCap.Round, join = StrokeJoin.Round)
                withTransform({
                    translate(view.origin.x, view.origin.y)
                    scale(view.scale, view.scale, Offset.Zero)
                }) {
                    CityMap.hoods.forEachIndexed { i, h -> drawPath(paths.hoods.getValue(h), if (h == hood) Color(0xFFFFE08A) else FILLS[i % FILLS.size]) }
                    drawPath(paths.waters, Water)
                    if (zoom.scale > 5f) drawPath(paths.lanes, Color(0xFFA9A294), style = line(if (zoom.scale > 14f) 2.4f else 1f))
                    if (zoom.scale > 2.5f) drawPath(paths.small, Color(0xFFBDB6A6), style = line(1f))
                    drawPath(paths.roads, Color(0xFF9A9488), style = line(if (zoom.scale > 3f) 2f else 1f))
                    drawPath(paths.main, Color(0xFFB98412), style = line(3.2f))
                    drawPath(paths.main, MainRoad, style = line(2f))
                    CityMap.hoods.forEach { drawPath(paths.hoods.getValue(it), Color(0xFF6D7B86), style = line(0.8f)) }
                    hood?.let { drawPath(paths.hoods.getValue(it), KestelWebColors.Main, style = line(2.6f)) }
                }
                val dot = if (zoom.scale > 6f) 8.dp.toPx() else if (zoom.scale > 2.5f) 6.dp.toPx() else 4.dp.toPx()
                spots.forEach { s ->
                    val at = view.of(s.at)
                    val r = if (s === spot) dot * 1.5f else dot
                    drawCircle(Color.White, r + 1.5.dp.toPx(), at)
                    drawCircle(layerOf(s.kind).color, r, at)
                }
                pin?.let { p ->
                    val at = view.of(p)
                    drawCircle(Color(0xFFB3261E).copy(alpha = 0.22f), 20.dp.toPx(), at)
                    drawCircle(Color.White, 9.dp.toPx(), at)
                    drawCircle(Color(0xFFB3261E), 7.dp.toPx(), at)
                }
                val taken = mutableListOf<Rect>()
                pin?.let { taken += Rect(view.of(it), 12.dp.toPx()) }
                fun label(text: String, at: Offset, bold: Boolean, always: Boolean) {
                    if (at.x < 0 || at.y < 0 || at.x > size.width || at.y > size.height) return
                    val laid = measurer.measure(text, if (bold) name.copy(fontWeight = FontWeight.Bold) else name, softWrap = false, maxLines = 1)
                    val box = Rect(Offset(at.x - laid.size.width / 2f, at.y - laid.size.height / 2f), laid.size.toSize()).inflate(2f)
                    if (!always && taken.any { it.overlaps(box) }) return
                    taken += box
                    drawRect(Color.White.copy(alpha = 0.72f), box.topLeft, box.size)
                    drawText(laid, topLeft = Offset(at.x - laid.size.width / 2f, at.y - laid.size.height / 2f))
                }
                spot?.let { label(it.name, view.of(it.at) + Offset(0f, dot * 1.5f + 11.dp.toPx()), bold = true, always = true) }
                hood?.let { label(it.name, view.of(it.label), bold = true, always = spot == null) }
                CityMap.hoods.sortedByDescending { it.km2 }.forEach { if (it != hood) label(it.name, view.of(it.label), bold = false, always = false) }
                if (zoom.scale > 14f) CityMap.streets.forEach { label(it.name, view.of(it.label), bold = false, always = false) }
                if (zoom.scale > 9f) spots.forEach { s -> if (s !== spot) label(s.name, view.of(s.at) + Offset(0f, dot + 10.dp.toPx()), bold = false, always = false) }
            }
            Column(Modifier.align(Alignment.TopEnd).padding(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                val around = { spot?.at ?: hood?.label ?: TOWN }
                RoundAction(WebIcons.Add, stringResource(Res.string.web_map_zoom_in), onClick = {
                    // Until the map is enlarged, what is chosen comes to the middle; after that the middle stays.
                    val middle = Offset(canvas.width / 2, canvas.height / 2)
                    if (zoom.zoomed) zoom.transform(canvas, middle, Offset.Zero, 2f)
                    else View(canvas, paths.bounds, zoom).of(around()).let { at -> zoom.transform(canvas, at, middle - at, 4f) }
                })
                if (zoom.zoomed) {
                    RoundAction(WebIcons.Remove, stringResource(Res.string.web_map_zoom_out), onClick = { zoom.transform(canvas, Offset(canvas.width / 2, canvas.height / 2), Offset.Zero, 0.5f) })
                }
            }
            Text(
                "© OpenStreetMap", style = MaterialTheme.typography.labelSmall, color = Color(0xFF4A5560),
                modifier = Modifier.align(Alignment.BottomEnd).background(Color.White.copy(alpha = 0.75f)).padding(horizontal = 6.dp, vertical = 2.dp),
            )
        }
        Text(stringResource(if (onPin != null) Res.string.web_city_pin_hint else Res.string.web_city_hint), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), modifier = Modifier.padding(Spacing.m))
    }
}

/** Where the map opens when nothing is chosen: the town's square. */
private val TOWN = CityMap.point(40.2008, 29.2124)

@Composable
private fun HoodCard(hood: Hood, onPlace: (MapPlace) -> Unit) {
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m), modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
            Text(hood.name, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
            Chip(stringResource(Res.string.web_city_area, hood.km2.let { "${(it * 10 + 0.5).toInt() / 10},${(it * 10 + 0.5).toInt() % 10}" }), icon = WebIcons.Map)
            hood.place?.let { p -> NavyButton(stringResource(Res.string.web_city_open), onClick = { onPlace(p) }, icon = WebIcons.Home) }
        }
    }
}

@Composable
private fun SpotCard(spot: Spot) {
    val uri = LocalUriHandler.current
    val layer = layerOf(spot.kind)
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m), modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
            Chip(stringResource(layer.title), icon = layer.icon, container = layer.color, content = Color.White)
            Text(spot.name, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
            if (spot.note.isNotBlank()) Text(spot.note, style = MaterialTheme.typography.bodyMedium)
            NavyButton(stringResource(Res.string.web_city_way), onClick = { runCatching { uri.openUri(ExternalLinks.directions(spot.lat, spot.lng, spot.name)) } }, icon = WebIcons.Directions)
        }
    }
}

@Composable
private fun SpotRow(spot: Spot, metres: Int?) {
    val uri = LocalUriHandler.current
    val layer = layerOf(spot.kind)
    Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Box(Modifier.size(40.dp).background(layer.color, CircleShape), contentAlignment = Alignment.Center) { Icon(layer.icon, null, tint = Color.White, modifier = Modifier.size(22.dp)) }
        Column(Modifier.weight(1f)) {
            Text(spot.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            val far = metres?.let { if (it < 1000) stringResource(Res.string.web_city_metres, "${it / 50 * 50}") else stringResource(Res.string.web_city_km, "${it / 1000},${it % 1000 / 100}") }
            Text(listOfNotNull(stringResource(layer.title).takeIf { it != spot.name }, spot.note.takeIf { spot.kind == SpotKind.MARKET && it.isNotBlank() }, far).joinToString(" · "), style = MaterialTheme.typography.bodyMedium)
        }
        RoundAction(WebIcons.Directions, stringResource(Res.string.web_city_way) + ": " + spot.name, onClick = { runCatching { uri.openUri(ExternalLinks.directions(spot.lat, spot.lng, spot.name)) } })
    }
}
