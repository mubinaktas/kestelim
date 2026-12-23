package app.kestelim.web.ui

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.foundation.layout.width
import androidx.compose.ui.draw.rotate
import app.kestelim.web.source.SightGuide
import app.kestelim.web.source.Sight
import app.kestelim.web.source.MapGuide
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.runtime.key
import androidx.compose.material3.Icon
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.clickable
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculateCentroid
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.toSize
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.SightKind
import app.kestelim.web.source.TourismMap
import kotlinx.coroutines.launch

internal val Ground = Color(0xFFF6F3EC)
internal val Town = Color(0xFFD8CDB8)
internal val Water = Color(0xFF6D9BFF)
internal val MainRoad = Color(0xFFF0B72F)
internal val Road = Color(0xFFB4B4B4)
private val WithSights = Color(0xFF12873A)
private val Plain = Color(0xFFE08A00)
internal val Way = Color(0xFF0B6B5C)
internal const val HISTORY = "https://www.kestel.bel.tr/upload/tarihimerkezler"

/** The published picture this map was drawn from (K-212). Loaded at run time. */
private const val ORIGINAL = "https://www.kestel.bel.tr/upload/icerikler/1669199104.jpg"

/** The municipality's history and tourism map as a drawing that stays sharp, with what there is to see at each place. */
@Composable
fun TourismMapScreen(modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}) {
    var chosen by rememberSaveable { mutableIntStateOf(0) }
    val list = rememberScreenListState()
    val scope = rememberCoroutineScope()
    val actions = LocalWebActions.current
    // The map goes to the top of the window, so that what is said of the place shows under it.
    fun choose(place: MapPlace) {
        chosen = TourismMap.PLACES.indexOf(place)
        scope.launch { list.animateScrollToItem(1) }
    }
    LazyColumn(modifier.fillMaxSize(), state = list, contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { CompositionLocalProvider(LocalSiteBanner provides Banner("$HISTORY/4VCCzc4fgiv7Txj.webp")) { PageHeader(stringResource(Res.string.web_item_tourism_map)) } }
        padded("map") { MapCard(chosen, onChoose = { choose(TourismMap.PLACES[it]) }) }
        padded("place") { PlaceCard(TourismMap.PLACES[chosen], onOpen = { onPlace(TourismMap.PLACES[chosen]) }) }
        val (sights, villages) = TourismMap.PLACES.partition { it.sights.isNotEmpty() }
        padded("t1") { SectionTitle(stringResource(Res.string.web_map_sights)) }
        padded("sights") { RowGroup(sights, inset = 98.dp) { p -> PlaceRow(p, onClick = { onPlace(p) }) } }
        padded("t2") { SectionTitle(stringResource(Res.string.web_map_more)) }
        padded("more") {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                Text(stringResource(Res.string.web_map_more_note), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560))
                RowGroup(TourismMap.ADDED) { l -> MenuRow(l.title, WebIcons.Place, external = false, onClick = { actions.open(l.url, l.title, null) }) }
            }
        }
        padded("t3") { SectionTitle(stringResource(Res.string.web_map_villages)) }
        padded("villages") { RowGroup(villages, inset = 98.dp) { p -> PlaceRow(p, onClick = { onPlace(p) }) } }
        padded("t5") { SectionTitle(stringResource(Res.string.web_map_hoods)) }
        padded("hoods") { RowGroup(TourismMap.HOODS, inset = 98.dp) { p -> PlaceRow(p, onClick = { onPlace(p) }) } }
        padded("t4") { SectionTitle(stringResource(Res.string.web_map_original)) }
        padded("original") {
            EnlargeableImage(listOf(ORIGINAL), 0, Modifier.fillMaxWidth().aspectRatio(1772f / 1266f).clip(RoundedCornerShape(15.dp))) { NewsPhoto(ORIGINAL, Modifier.fillMaxSize()) }
        }
        padded("note") { Text(stringResource(Res.string.web_map_note), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560)) }
    }
}

private fun path(points: List<Pair<Float, Float>>, closed: Boolean) = Path().apply {
    points.forEachIndexed { i, (x, y) -> if (i == 0) moveTo(x, y) else lineTo(x, y) }
    if (closed) close()
}

internal class MapPaths {
    val town = path(TourismMap.TOWN, true)
    val lakes = TourismMap.LAKES.map { path(it, true) }
    val roads = TourismMap.ROADS.map { path(it, false) }
    val main = TourismMap.MAIN_ROADS.map { path(it, false) }
}

/** Where a point of the municipality's picture stands on a canvas of [size], enlarged as [zoom] says. */
internal fun onCanvas(x: Float, y: Float, size: Size, zoom: ZoomState): Offset {
    val fit = size.width / TourismMap.WIDTH
    val center = Offset(size.width / 2, size.height / 2)
    return (Offset((x - TourismMap.LEFT) * fit, (y - TourismMap.TOP) * fit) - center) * zoom.scale + center + zoom.offset
}

@Composable
private fun MapCard(chosen: Int, onChoose: (Int) -> Unit) {
    val paths = remember { MapPaths() }
    val zoom = remember { ZoomState() }
    var canvas by remember { mutableStateOf(Size.Zero) }
    val measurer = rememberTextMeasurer(cacheSize = 96)
    val name = MaterialTheme.typography.labelMedium.copy(color = KestelWebColors.Navy)
    val description = stringResource(Res.string.web_map_description)
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        // On a wide window the map stays low enough for the place's card to show under it.
        val window = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.height.toDp() }
        val widest = if (window > 0.dp) maxOf(window * 0.48f, 260.dp) * (TourismMap.WIDTH / TourismMap.HEIGHT) else Dp.Infinity
        Box(Modifier.fillMaxWidth().background(Ground)) { Box(Modifier.align(Alignment.Center).widthIn(max = widest).fillMaxWidth().aspectRatio(TourismMap.WIDTH / TourismMap.HEIGHT)) {
            Canvas(
                Modifier.fillMaxSize().onSizeChanged { canvas = it.toSize() }.clipToBounds().semantics { contentDescription = description }
                    .pointerInput(Unit) {
                        detectTapGestures(onDoubleTap = { zoom.toggle(size.toSize(), it) }) { tap ->
                            val near = TourismMap.PLACES.indices.minBy { (onCanvas(TourismMap.PLACES[it].x, TourismMap.PLACES[it].y, size.toSize(), zoom) - tap).getDistance() }
                            if ((onCanvas(TourismMap.PLACES[near].x, TourismMap.PLACES[near].y, size.toSize(), zoom) - tap).getDistance() < 32.dp.toPx()) onChoose(near)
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
                val fit = size.width / TourismMap.WIDTH
                val total = fit * zoom.scale
                val origin = onCanvas(TourismMap.LEFT, TourismMap.TOP, size, zoom)
                fun line(width: Float) = Stroke(width.dp.toPx() * (0.7f + 0.3f * zoom.scale) / total, cap = StrokeCap.Round, join = StrokeJoin.Round)
                withTransform({
                    translate(origin.x, origin.y)
                    scale(total, total, Offset.Zero)
                    translate(-TourismMap.LEFT, -TourismMap.TOP)
                }) {
                    drawPath(paths.town, Town)
                    paths.roads.forEach { drawPath(it, Road, style = line(1.6f)) }
                    paths.lakes.forEach { drawPath(it, Water) }
                    paths.main.forEach { drawPath(it, Color(0xFFB98412), style = line(3.6f)) }
                    paths.main.forEach { drawPath(it, MainRoad, style = line(2.4f)) }
                }
                val taken = mutableListOf<Rect>()
                val places = TourismMap.PLACES
                places.forEachIndexed { i, p ->
                    val at = onCanvas(p.x, p.y, size, zoom)
                    val r = (if (i == chosen) 8.5f else if (p.sights.isNotEmpty()) 6f else 4.2f).dp.toPx()
                    drawCircle(Color.White, r + 1.5.dp.toPx(), at)
                    drawCircle(if (i == chosen) Color(0xFFB3261E) else if (p.sights.isNotEmpty()) WithSights else Plain, r, at)
                    taken += Rect(at, r)
                }
                fun label(text: String, x: Float, y: Float, style: TextStyle, gap: Float, always: Boolean = false) {
                    val at = onCanvas(x, y, size, zoom)
                    if (at.x < 0 || at.y < 0 || at.x > size.width || at.y > size.height) return
                    val laid = measurer.measure(text, style, softWrap = false, maxLines = 1)
                    val w = laid.size.width.toFloat()
                    val h = laid.size.height.toFloat()
                    val spots = listOf(Offset(at.x - w / 2, at.y - gap - h), Offset(at.x - w / 2, at.y + gap), Offset(at.x + gap, at.y - h / 2), Offset(at.x - gap - w, at.y - h / 2))
                        .map { Offset(it.x.coerceIn(2f, maxOf(2f, size.width - w - 2f)), it.y.coerceIn(0f, size.height - h)) }
                    val spot = spots.firstOrNull { o -> taken.none { it.overlaps(Rect(o, Size(w, h))) } } ?: if (always) spots[0] else return
                    val box = Rect(spot, Size(w, h))
                    taken += box
                    drawRect(Ground.copy(alpha = 0.78f), box.topLeft, box.size)
                    drawText(laid, topLeft = spot)
                }
                val gap = 9.dp.toPx()
                label(places[chosen].name, places[chosen].x, places[chosen].y, name.copy(color = Color(0xFFB3261E), fontWeight = FontWeight.Bold), gap + 2.dp.toPx(), always = true)
                places.forEachIndexed { i, p -> if (i != chosen && p.sights.isNotEmpty()) label(p.name, p.x, p.y, name, gap) }
                places.forEachIndexed { i, p -> if (i != chosen && p.sights.isEmpty()) label(p.name, p.x, p.y, name.copy(fontWeight = FontWeight.Normal, fontSize = name.fontSize * 0.92f), gap) }
                if (zoom.scale > 1.4f) {
                    TourismMap.WATER_NAME.let { label(it.name, it.x, it.y, name.copy(color = Color(0xFF1D4FB8)), 0f) }
                    TourismMap.ROAD_NAMES.forEach { label(it.name, it.x, it.y, name.copy(color = Color(0xFF6B5200), fontSize = 11.sp), 4.dp.toPx()) }
                }
            }
            Column(Modifier.align(Alignment.TopEnd).padding(Spacing.s)) {
                RoundAction(
                    if (zoom.zoomed) WebIcons.ZoomOut else WebIcons.ZoomIn,
                    stringResource(if (zoom.zoomed) Res.string.web_map_zoom_out else Res.string.web_map_zoom_in),
                    // Enlarges around the chosen place.
                    onClick = {
                        if (zoom.zoomed) zoom.reset() else TourismMap.PLACES[chosen].let { p -> zoom.toggle(canvas, onCanvas(p.x, p.y, canvas, zoom)) }
                    },
                )
            }
        } }
        Text(stringResource(Res.string.web_map_hint), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), modifier = Modifier.padding(Spacing.m))
    }
}

internal fun MapPlace.address() = if (name.startsWith("Kestel")) "Kestel, Bursa" else if (this in TourismMap.HOODS && !name.endsWith("Mahalle")) "$name Mahallesi, Kestel, Bursa" else "$name, Kestel, Bursa"

/** What there is to know about the chosen place, what to see there and how to go (K-221). */
@Composable
private fun PlaceCard(place: MapPlace, onOpen: () -> Unit) {
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    val guide = MapGuide.of(place)
    fun go(address: String) { runCatching { uri.openUri(ExternalLinks.directionsTo(address)) } }
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        PlacePicture(place, Modifier.fillMaxWidth().aspectRatio(1.9f))
        Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(place.name, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading(); liveRegion = LiveRegionMode.Polite })
                guide?.formerly?.let { Chip(stringResource(Res.string.web_map_formerly, it), icon = WebIcons.Place) }
            }
            guide?.let { Text(it.about, style = MaterialTheme.typography.bodyLarge) }
            if (place.sights.isNotEmpty()) {
                Text(stringResource(Res.string.web_map_see), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                // Those with something to tell come first.
                key(place.name) { place.sights.sortedBy { MapGuide.of(place, it) == null }.forEach { SightRow(it, MapGuide.of(place, it), onDirections = { go("${it.name}, ${place.address()}") }) } }
            }
            guide?.let { WayBox(it.way) }
            NavyButton(stringResource(Res.string.web_directions), onClick = { go(place.address()) }, icon = WebIcons.Directions, container = Way)
            NavyButton(stringResource(Res.string.web_place_open, place.name), onClick = onOpen, icon = WebIcons.Guide)
            place.links.forEach { l -> NavyButton(l.title, onClick = { actions.open(l.url, l.title, null) }, icon = WebIcons.Guide) }
        }
    }
}

@Composable
internal fun WayBox(way: String) {
    Row(Modifier.fillMaxWidth().background(Color(0xFFE8F3F0), RoundedCornerShape(12.dp)).padding(Spacing.m), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Icon(WebIcons.Directions, null, tint = Way, modifier = Modifier.size(24.dp))
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(stringResource(Res.string.web_map_way), style = MaterialTheme.typography.titleSmall, color = Way)
            Text(way, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

/** A sight; a tap opens what it is and how to reach it. */
@Composable
private fun SightRow(sight: Sight, guide: SightGuide?, onDirections: () -> Unit) {
    var open by rememberSaveable { mutableStateOf(false) }
    val color = sight.kind.color
    val state = stringResource(if (open) Res.string.web_expanded else Res.string.web_collapsed)
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(color.copy(alpha = 0.07f))) {
        Row(
            Modifier.fillMaxWidth().clickable(role = Role.Button) { open = !open }.semantics(mergeDescendants = true) { stateDescription = state }.heightIn(min = 56.dp).padding(horizontal = Spacing.m, vertical = Spacing.s),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            Column(Modifier.weight(1f)) {
                Text(sight.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                Text(stringResource(sight.kind.label), style = MaterialTheme.typography.bodySmall, color = color)
            }
            Icon(WebIcons.ExpandMore, null, tint = color, modifier = Modifier.rotate(if (open) 180f else 0f))
        }
        AnimatedVisibility(open) {
            Column(Modifier.padding(start = Spacing.m, end = Spacing.m, bottom = Spacing.m), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                Text(guide?.about ?: stringResource(Res.string.web_map_only_marked), style = MaterialTheme.typography.bodyMedium)
                guide?.way?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Way) }
                NavyButton(stringResource(Res.string.web_map_go_sight), onClick = onDirections, icon = WebIcons.Directions, container = Way)
            }
        }
    }
}

internal val SightKind.label
    get() = when (this) {
        SightKind.NATURE -> Res.string.web_map_nature
        SightKind.HISTORY -> Res.string.web_map_history
        SightKind.FAITH -> Res.string.web_map_faith
        SightKind.TREE -> Res.string.web_map_tree
    }
internal val SightKind.color
    get() = when (this) {
        SightKind.NATURE -> Color(0xFF0B6B5C)
        SightKind.HISTORY -> Color(0xFF8A4310)
        SightKind.FAITH -> KestelWebColors.Main
        SightKind.TREE -> Color(0xFF3B6B14)
    }
