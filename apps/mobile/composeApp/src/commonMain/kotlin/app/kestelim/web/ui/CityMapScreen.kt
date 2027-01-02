package app.kestelim.web.ui

import kotlinx.coroutines.delay
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.windowInsetsTopHeight
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.Pharmacies
import app.kestelim.web.source.DutyPharmacy
import app.kestelim.web.source.Hood
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MapPoint
import app.kestelim.web.source.Market
import app.kestelim.web.source.OpenArea
import app.kestelim.web.source.Spot
import app.kestelim.web.source.SpotKind
import kotlin.math.roundToInt
import kotlin.time.Duration.Companion.seconds
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

private val INK = Color(0xFF1F2A36)
private val SOFT = Color(0xFF4A5560)

/** What the map opens with when another page of the app leads to it (K-254). */
internal object MapLink {
    fun kind(kind: SpotKind) = "k:${kind.name}"
    fun hood(name: String) = "h:$name"
    fun point(lat: Double, lng: Double, name: String) = "p:${fixed(lat)},${fixed(lng)},$name"

    /** Five decimals: about a metre. */
    fun fixed(v: Double): String = (v * 100_000 + 0.5).toInt().let { "${it / 100_000}.${(it % 100_000).toString().padStart(5, '0')}" }
}

private fun MapChoice.link(): String = when (this) {
    is MapChoice.OfHood -> MapLink.hood(hood.name)
    is MapChoice.OfSpot -> "s:${spot.kind.name}|${spot.lat}|${spot.lng}|${spot.name}"
    is MapChoice.OfStreet -> "r:${street.name}"
    is MapChoice.OfPoint -> MapLink.point(CityMap.lat(at), CityMap.lng(at), name.orEmpty())
}

/** The choice behind a saved or handed-over text; null when it names nothing on the map. */
internal fun choiceOf(link: String, spots: List<Spot>): MapChoice? {
    val rest = link.drop(2)
    return when (link.take(2)) {
        "h:" -> CityMap.hoods.firstOrNull { it.name == rest }?.let(MapChoice::OfHood)
        "r:" -> CityMap.streets.firstOrNull { it.name == rest }?.let(MapChoice::OfStreet)
        "s:" -> rest.split('|', limit = 4).takeIf { it.size == 4 }?.let { (kind, lat, lng, name) ->
            spots.firstOrNull { it.kind.name == kind && it.name == name && it.lat.toString() == lat && it.lng.toString() == lng }?.let(MapChoice::OfSpot)
        }
        "p:" -> rest.split(',', limit = 3).takeIf { it.size == 3 }?.let { (lat, lng, name) ->
            val at = CityMap.point(lat.toDoubleOrNull() ?: return null, lng.toDoubleOrNull() ?: return null)
            // A place the map knows itself brings its own card.
            spots.filter { it.name == name && CityMap.metres(it.at, at) < 150 }.minByOrNull { CityMap.metres(it.at, at) }?.let(MapChoice::OfSpot) ?: MapChoice.OfPoint(at, name.ifBlank { null })
        }
        else -> null
    }
}

/**
 * Kestel on a map that fills the screen (K-254): search and kinds of places float above it, what is chosen comes up in a sheet from
 * below. Everything is drawn from the app's own data, so it works without a connection and nobody learns what is looked at.
 */
@Composable
fun CityMapScreen(
    duty: WebContentViewModel<DutyList>,
    areas: WebContentViewModel<List<OpenArea>>,
    markets: WebContentViewModel<List<Market>>,
    nowMs: Long,
    modifier: Modifier = Modifier,
    myPlace: String? = null,
    show: String? = null,
    onPlace: (MapPlace) -> Unit = {},
    onReport: (String) -> Unit = {},
) {
    val pharmacies = duty.state.collectAsStateWithLifecycle().value.content
    val open = areas.state.collectAsStateWithLifecycle().value.content
    val bazaars = markets.state.collectAsStateWithLifecycle().value.content
    val days = stringArrayResource(Res.array.web_city_days)
    val onDuty = stringResource(Res.string.web_near_duty)
    val spots = remember(pharmacies, open, bazaars, days, onDuty) {
        pharmacySpots(dutyToShow(pharmacies?.pharmacies.orEmpty(), nowMs), onDuty) +
            open.orEmpty().map { Spot(SpotKind.ASSEMBLY, it.name, it.lat, it.lng) } +
            CityMap.markets(bazaars.orEmpty(), days) +
            CityMap.spots
    }
    val home = remember(myPlace) { CityMap.hoods.firstOrNull { it.name == myPlace } }
    val camera = rememberMapCamera(home?.label ?: TOWN, if (home == null) TOWN_ZOOM else 0.4f)
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    val where = LocalWhereabouts.current
    LaunchedEffect(where) { where.arrive() }
    FollowMe(10.seconds)
    // The button was touched: as soon as the place is known the map goes there.
    var toMe by remember { mutableStateOf(false) }
    LaunchedEffect(toMe, where.point) {
        if (toMe) where.onMap?.let { me ->
            toMe = false
            // From another town both are shown: the user and Kestel.
            if (CityMap.hoodAt(me) != null) camera.show(scope, me, maxOf(camera.zoom, 1.4f))
            else camera.show(scope, Rect(minOf(me.x, TOWN.x), minOf(me.y, TOWN.y), maxOf(me.x, TOWN.x), maxOf(me.y, TOWN.y)).let { it.inflate(it.maxDimension * 0.22f + 500f) })
        }
    }
    // What there is to say about the place stands for a while, not for good.
    var telling by remember { mutableStateOf(false) }
    val outside = where.onMap?.let { CityMap.hoodAt(it) == null } == true
    LaunchedEffect(where.state, outside, toMe) {
        telling = where.state != Whereabouts.State.OFF && (where.state != Whereabouts.State.FOUND || outside)
        if (telling) { delay(10.seconds); telling = false }
    }

    var link by rememberSaveable { mutableStateOf(show?.takeUnless { it.startsWith("k:") }.orEmpty()) }
    var kindName by rememberSaveable { mutableStateOf(show?.takeIf { it.startsWith("k:") }?.drop(2).orEmpty()) }
    val kind = SpotKind.entries.firstOrNull { it.name == kindName }
    val chosen = remember(link, spots) { choiceOf(link, spots) }
    var query by rememberSaveable { mutableStateOf("") }
    var searching by rememberSaveable { mutableStateOf(false) }
    var info by rememberSaveable { mutableStateOf(false) }
    // The first look at what another page asked for; coming back keeps the map where it was.
    var arrived by rememberSaveable { mutableStateOf(show == null) }

    fun choose(c: MapChoice?, fly: Boolean = true) {
        link = c?.link().orEmpty()
        info = false
        if (c == null) return
        when (c) {
            is MapChoice.OfHood -> if (fly) camera.show(scope, Rect(c.hood.left, c.hood.top, c.hood.right, c.hood.bottom))
            is MapChoice.OfStreet -> camera.show(scope, c.street.lines.flatten().let { l -> Rect(l.minOf { it.x } - 40, l.minOf { it.y } - 40, l.maxOf { it.x } + 40, l.maxOf { it.y } + 40) })
            is MapChoice.OfSpot -> camera.show(scope, c.spot.at, if (fly) maxOf(camera.zoom, 1.4f) else camera.zoom)
            is MapChoice.OfPoint -> camera.show(scope, c.at, if (fly) maxOf(camera.zoom, 1.4f) else camera.zoom)
        }
    }
    fun look(k: SpotKind?) {
        kindName = k?.name.orEmpty()
        link = ""
        info = false
        if (k == null) return
        // Outings lie all over the district; of the others the nearest are wanted.
        val near = spots.filter { it.kind == k }.sortedBy { CityMap.metres(it.at, MapPoint(camera.x, camera.y)) }.take(if (k == SpotKind.TRIP) Int.MAX_VALUE else 8).map { it.at }
        if (near.isNotEmpty()) camera.show(scope, Rect(near.minOf { it.x } - 50, near.minOf { it.y } - 50, near.maxOf { it.x } + 50, near.maxOf { it.y } + 50))
    }
    fun closeSearch() { searching = false; query = ""; focus.clearFocus() }

    val ready = camera.size != Size.Zero && (kind == null || spots.any { it.kind == kind }) && (kind != null || chosen != null)
    LaunchedEffect(ready) {
        if (ready && !arrived) { arrived = true; if (chosen != null) choose(chosen) else look(kind) }
    }

    BoxWithConstraints(modifier.fillMaxSize().background(MapTiles.LAND)) {
        val high = maxHeight
        val seen = if (kind == null) spots else spots.filter { it.kind == kind || (chosen as? MapChoice.OfSpot)?.spot === it }
        KestelMap(
            camera, seen, chosen, only = kind, me = where.onMap, modifier = Modifier.fillMaxSize(),
            onTap = { spot, at ->
                focus.clearFocus()
                val hood = CityMap.hoodAt(at)
                when {
                    spot != null -> choose(MapChoice.OfSpot(spot), fly = false)
                    // Close up a tap beside things only puts away what was open.
                    chosen != null && (camera.zoom > 0.6f || (chosen as? MapChoice.OfHood)?.hood == hood) -> choose(null)
                    // On a single house: what is here?
                    kind == null && hood != null && camera.zoom > 1.2f -> choose(MapChoice.OfPoint(at), fly = false)
                    kind == null && hood != null -> choose(MapChoice.OfHood(hood), fly = false)
                    else -> choose(null)
                }
            },
            onHold = { at -> if (CityMap.hoodAt(at) != null) choose(MapChoice.OfPoint(at), fly = false) },
        )
        // The clock and signs of the phone stay readable above a light map.
        Spacer(Modifier.fillMaxWidth().windowInsetsTopHeight(WindowInsets.statusBars).background(KestelWebColors.Navy))

        val sheet: (@Composable ColumnScope.() -> Unit)? = when {
            info -> ({ MapInfo(camera) })
            chosen is MapChoice.OfSpot -> ({ SpotCard(chosen.spot, spots, onReport, onPlace) { choose(MapChoice.OfSpot(it)) } })
            chosen is MapChoice.OfHood -> ({ HoodCard(chosen.hood, spots, onPlace) { choose(MapChoice.OfSpot(it)) } })
            chosen is MapChoice.OfStreet -> ({ PointCard(chosen.street.name, chosen.street.label, spots, onReport) { choose(MapChoice.OfSpot(it)) } })
            chosen is MapChoice.OfPoint -> ({ PointCard(chosen.name, chosen.at, spots, onReport) { choose(MapChoice.OfSpot(it)) } })
            kind != null -> ({ KindList(kind, spots, camera) { choose(MapChoice.OfSpot(it)) } })
            else -> null
        }
        if (sheet == null) LaunchedEffect(Unit) { camera.covered = 0f }
        val density = LocalDensity.current
        val covered = with(density) { camera.covered.toDp() }
        if (!searching && covered < high * 0.6f) MapButtons(camera, covered, where.on, onMe = { toMe = true; where.turnOn() }, onInfo = { info = !info }, onZoom = { camera.zoomBy(scope, it) }, onTown = { choose(null); kindName = ""; camera.show(scope, TOWN, TOWN_ZOOM) })
        if (sheet != null && !searching) {
            key(info, link.ifEmpty { kindName }) {
                MapSheet(high, onHeight = { camera.covered = it.toFloat() }, onClose = { if (info) info = false else if (link.isNotEmpty()) link = "" else kindName = "" }, content = sheet)
            }
        }
        // One field for both states: a new one would lose the keyboard while the user types.
        Column(Modifier.statusBarsPadding().widthIn(max = 620.dp).then(if (searching) Modifier.fillMaxSize().background(KestelWebColors.Page) else Modifier)) {
            MapSearch(query, { query = it }, searching, { searching = it }, onBack = if (searching) ::closeSearch else null)
            if (searching) Results(query, spots, onKind = { closeSearch(); look(it) }) { closeSearch(); kindName = ""; choose(it) }
            else {
                KindRow(kind, spots, ::look)
                if (telling) Surface(shape = RoundedCornerShape(18.dp), color = Color.White, shadowElevation = 4.dp, modifier = Modifier.padding(12.dp)) {
                    WhereLine(where, Modifier.padding(horizontal = 16.dp, vertical = 11.dp))
                }
            }
        }
    }
}

/** The search field that floats on the map; with [onBack] it stands at the top of the results. */
@Composable
private fun MapSearch(query: String, onQuery: (String) -> Unit, active: Boolean, onActive: (Boolean) -> Unit, onBack: (() -> Unit)?) {
    val actions = LocalWebActions.current
    val hint = stringResource(Res.string.web_city_find)
    val focus = LocalFocusManager.current
    val field = rememberTypedText(query, onQuery)
    Surface(shape = RoundedCornerShape(28.dp), color = Color.White, shadowElevation = 5.dp, modifier = Modifier.padding(start = 12.dp, end = 12.dp, top = 10.dp).fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.heightIn(min = 54.dp)) {
            IconButton(onClick = { if (onBack != null) onBack() else actions.back() }, modifier = Modifier.size(52.dp)) { Icon(WebIcons.Back, stringResource(Res.string.web_city_back), tint = INK) }
            Box(Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                if (field.text.isEmpty()) Text(hint, style = MaterialTheme.typography.bodyLarge, color = Color(0xFF5B6672), maxLines = 1, overflow = TextOverflow.Ellipsis)
                BasicTextField(
                    field, lineLimits = TextFieldLineLimits.SingleLine, textStyle = MaterialTheme.typography.bodyLarge.copy(color = INK), cursorBrush = SolidColor(KestelWebColors.Main),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search), onKeyboardAction = { focus.clearFocus() },
                    modifier = Modifier.fillMaxWidth().padding(vertical = 14.dp).onFocusChanged { if (it.isFocused && !active) onActive(true) }.semantics { contentDescription = hint },
                )
            }
            if (field.text.isNotEmpty()) IconButton(onClick = { field.clearText() }, modifier = Modifier.size(52.dp)) { Icon(WebIcons.Clear, stringResource(Res.string.web_search_clear), tint = SOFT) }
            else Icon(WebIcons.Search, null, tint = KestelWebColors.Main, modifier = Modifier.padding(horizontal = 14.dp).size(24.dp))
        }
    }
}

@Composable
private fun KindRow(kind: SpotKind?, spots: List<Spot>, onKind: (SpotKind?) -> Unit) {
    LazyRow(Modifier.sideScroll().padding(top = 8.dp), contentPadding = PaddingValues(horizontal = 12.dp, vertical = 2.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(MAP_LAYERS.filter { l -> spots.any { it.kind == l.kind } }) { l ->
            val on = l.kind == kind
            Surface(
                shape = RoundedCornerShape(24.dp), color = if (on) l.color else Color.White, shadowElevation = 3.dp,
                modifier = Modifier.clip(RoundedCornerShape(24.dp)).selectable(on, role = Role.RadioButton) { onKind(if (on) null else l.kind) },
            ) {
                Row(Modifier.heightIn(min = 44.dp).padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                    Icon(l.icon, null, tint = if (on) Color.White else l.color, modifier = Modifier.size(18.dp))
                    Text(stringResource(l.title), style = MaterialTheme.typography.labelLarge, color = if (on) Color.White else INK)
                }
            }
        }
    }
}

@Composable
private fun BoxScope.MapButtons(camera: MapCamera, covered: Dp, located: Boolean, onMe: () -> Unit, onInfo: () -> Unit, onZoom: (Float) -> Unit, onTown: () -> Unit) {
    Column(Modifier.align(Alignment.BottomEnd).padding(end = 12.dp, bottom = covered + 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        FloatingButton(Art.Locate, stringResource(Res.string.web_locate), located, onMe)
        FloatingButton(WebIcons.InfoAccess, stringResource(Res.string.web_city_info), onClick = onInfo)
        FloatingButton(WebIcons.Home, stringResource(Res.string.web_city_town), onClick = onTown)
        Surface(shape = RoundedCornerShape(26.dp), color = Color.White, shadowElevation = 4.dp) {
            Column {
                IconButton(onClick = { onZoom(2f) }, modifier = Modifier.size(50.dp)) { Icon(WebIcons.Add, stringResource(Res.string.web_map_zoom_in), tint = INK) }
                HorizontalDivider(Modifier.size(width = 50.dp, height = 1.dp).padding(horizontal = 10.dp), color = Color(0xFFDDE3E9))
                IconButton(onClick = { onZoom(0.5f) }, modifier = Modifier.size(50.dp)) { Icon(WebIcons.Remove, stringResource(Res.string.web_map_zoom_out), tint = INK) }
            }
        }
    }
}

@Composable
private fun FloatingButton(icon: ImageVector, description: String, lit: Boolean = false, onClick: () -> Unit) {
    Surface(onClick = onClick, shape = CircleShape, color = if (lit) KestelWebColors.Main else Color.White, shadowElevation = 4.dp, modifier = Modifier.size(50.dp)) {
        Box(contentAlignment = Alignment.Center) { Icon(icon, description, tint = if (lit) Color.White else KestelWebColors.Main, modifier = Modifier.size(24.dp)) }
    }
}

/** Comes up from below over the map; its handle is drawn up for more, down to put it away. */
@Composable
private fun BoxScope.MapSheet(high: Dp, onHeight: (Int) -> Unit, onClose: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    var full by rememberSaveable { mutableStateOf(false) }
    var drawn by remember { mutableFloatStateOf(0f) }
    val far = with(LocalDensity.current) { 44.dp.toPx() }
    Surface(
        shape = RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp), color = Color.White, shadowElevation = 14.dp,
        modifier = Modifier.align(Alignment.BottomStart).offset { IntOffset(0, drawn.coerceAtLeast(0f).roundToInt()) }.widthIn(max = 520.dp).fillMaxWidth().onSizeChanged { onHeight(it.height) },
    ) {
        Column(Modifier.animateContentSize().heightIn(max = if (full) high * 0.86f else high * 0.42f)) {
            Row(
                Modifier.fillMaxWidth().height(Sizes.minTouchTarget).draggable(
                    rememberDraggableState { drawn += it }, Orientation.Vertical,
                    onDragStopped = { speed ->
                        val way = drawn + speed * 0.1f
                        drawn = 0f
                        if (way < -far) full = true else if (way > far) { if (full) full = false else onClose() }
                    },
                ),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Spacer(Modifier.size(Sizes.minTouchTarget))
                Box(Modifier.weight(1f).height(Sizes.minTouchTarget).clickable(onClickLabel = stringResource(if (full) Res.string.web_city_less else Res.string.web_city_more), role = Role.Button) { full = !full }, contentAlignment = Alignment.Center) {
                    Box(Modifier.size(width = 40.dp, height = 5.dp).background(Color(0xFFC3CCD6), CircleShape))
                }
                IconButton(onClick = onClose, modifier = Modifier.size(Sizes.minTouchTarget)) { Icon(WebIcons.Clear, stringResource(Res.string.web_city_close), tint = SOFT) }
            }
            Column(Modifier.verticalScroll(rememberScrollState()).padding(start = Spacing.l, end = Spacing.l, bottom = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m), content = content)
        }
    }
}

private class Found(val name: String, val sub: String?, val icon: ImageVector, val color: Color, val choice: MapChoice)

private const val MOST_FOUND = 25

private fun found(query: String, spots: List<Spot>): List<Found> =
    (CityMap.hoods.filter { SearchText.matches(it.name, query) }.map { Found(it.name, null, WebIcons.City, KestelWebColors.Main, MapChoice.OfHood(it)) } +
        spots.filter { SearchText.matches("${it.name} ${it.where.orEmpty()}", query) }.map { Found(it.name, it.where, layerOf(it.kind).icon, layerOf(it.kind).color, MapChoice.OfSpot(it)) } +
        CityMap.streets.filter { SearchText.matches(it.name, query) }.map { Found(it.name, CityMap.hoodAt(it.label)?.name, WebIcons.Road, Color(0xFF55606C), MapChoice.OfStreet(it)) }).take(MOST_FOUND)

@Composable
private fun Results(query: String, spots: List<Spot>, onKind: (SpotKind) -> Unit, onChoose: (MapChoice) -> Unit) {
    val found = remember(query, spots) { if (query.trim().length > 1) found(query, spots) else emptyList() }
    LazyColumn(Modifier.fillMaxSize().imePadding(), contentPadding = PaddingValues(12.dp)) {
        if (query.trim().length < 2) {
            item {
                RowGroup(MAP_LAYERS.filter { l -> spots.any { it.kind == l.kind } }) { l ->
                    ResultRow(stringResource(l.title), stringResource(Res.string.web_city_count, "${spots.count { it.kind == l.kind }}"), l.icon, l.color) { onKind(l.kind) }
                }
            }
        } else if (found.isEmpty()) {
            item { Text(stringResource(Res.string.web_search_none), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(Spacing.l).semantics { liveRegion = LiveRegionMode.Polite }) }
        } else {
            item { RowGroup(found) { f -> ResultRow(f.name, f.sub, f.icon, f.color) { onChoose(f.choice) } } }
        }
    }
}

@Composable
private fun ResultRow(name: String, sub: String?, icon: ImageVector, color: Color, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).heightIn(min = 60.dp).padding(horizontal = 14.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Box(Modifier.size(40.dp).background(color, CircleShape), contentAlignment = Alignment.Center) { Icon(icon, null, tint = Color.White, modifier = Modifier.size(22.dp)) }
        Column(Modifier.weight(1f)) {
            Text(name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            if (!sub.isNullOrBlank()) Text(sub, style = MaterialTheme.typography.bodyMedium, color = SOFT)
        }
    }
}

@Composable
private fun CardHead(title: String, sub: String?, icon: ImageVector, color: Color) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }) {
        Box(Modifier.size(48.dp).background(color, CircleShape), contentAlignment = Alignment.Center) { Icon(icon, null, tint = Color.White, modifier = Modifier.size(26.dp)) }
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() })
            if (!sub.isNullOrBlank()) Text(sub, style = MaterialTheme.typography.bodyMedium, color = SOFT)
        }
    }
}

/** The way there, a report about this very spot, and handing it on. */
@Composable
private fun Doings(lat: Double, lng: Double, name: String, onReport: (String) -> Unit, onGoogle: String? = null) {
    val uri = LocalUriHandler.current
    val share = rememberSharer()
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Doing(WebIcons.Directions, stringResource(Res.string.web_city_way), true) { runCatching { uri.openUri(if (onGoogle != null) ExternalLinks.googleSearch(onGoogle) else ExternalLinks.directions(lat, lng, name)) } }
        Doing(WebIcons.Campaign, stringResource(Res.string.web_city_report), false) { onReport("${MapLink.fixed(lat)},${MapLink.fixed(lng)}") }
        Doing(WebIcons.Share, stringResource(Res.string.web_city_share), false) { share(name, ExternalLinks.googleSearch(onGoogle ?: "${MapLink.fixed(lat)},${MapLink.fixed(lng)}")) }
    }
}

@Composable
private fun Doing(icon: ImageVector, text: String, first: Boolean, onClick: () -> Unit) {
    Surface(onClick = onClick, shape = RoundedCornerShape(24.dp), color = if (first) KestelWebColors.Main else KestelWebColors.Tint, contentColor = if (first) Color.White else KestelWebColors.Main) {
        Row(Modifier.heightIn(min = 46.dp).padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(icon, null, modifier = Modifier.size(18.dp))
            Text(text, style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
internal fun far(metres: Int): String = if (metres < 1000) stringResource(Res.string.web_city_metres, "${(metres / 10 * 10).coerceAtLeast(10)}") else stringResource(Res.string.web_city_km, "${metres / 1000},${metres % 1000 / 100}")

/** The nearest place of each everyday kind. */
@Composable
private fun Near(at: MapPoint, spots: List<Spot>, except: Spot?, onSpot: (Spot) -> Unit) {
    val near = remember(at, spots) {
        listOf(SpotKind.PHARMACY, SpotKind.HEALTH, SpotKind.WORSHIP, SpotKind.SCHOOL, SpotKind.ASSEMBLY)
            .mapNotNull { k -> spots.filter { it.kind == k && it !== except }.minByOrNull { CityMap.metres(it.at, at) } }.sortedBy { CityMap.metres(it.at, at) }
    }
    NearRows(stringResource(Res.string.web_city_near), at, near, onSpot)
}

@Composable
private fun NearRows(title: String, at: MapPoint, near: List<Spot>, onSpot: (Spot) -> Unit) {
    if (near.isEmpty()) return
    Text(title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.padding(top = Spacing.s).semantics { heading() })
    Column {
        near.forEachIndexed { i, s ->
            if (i > 0) HorizontalDivider(Modifier.padding(start = 68.dp), color = Color(0xFFE6EBF0))
            ResultRow(s.name, listOf(stringResource(layerOf(s.kind).title), far(CityMap.metres(s.at, at))).joinToString(" · "), layerOf(s.kind).icon, layerOf(s.kind).color) { onSpot(s) }
        }
    }
}

@Composable
private fun SpotCard(spot: Spot, spots: List<Spot>, onReport: (String) -> Unit, onPlace: (MapPlace) -> Unit, onSpot: (Spot) -> Unit) {
    val layer = layerOf(spot.kind)
    val away = LocalWhereabouts.current.metresTo(spot.lat, spot.lng)
    CardHead(spot.name, listOfNotNull(stringResource(layer.title), spot.where).joinToString(" · "), layer.icon, layer.color)
    if (away != null) Text(awayText(away), style = MaterialTheme.typography.titleSmall, color = Color(0xFFB3261E))
    SpotPhoto(FieldPhotos.of(spot), Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(16.dp)))
    if (spot.note.isNotBlank()) Text(spot.note, style = MaterialTheme.typography.bodyLarge)
    spot.guide?.let { g ->
        SightAge(g)
        Text(g.about, style = MaterialTheme.typography.bodyLarge)
        g.way?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = SOFT) }
    }
    if (spot.near) Text(stringResource(Res.string.web_city_near_only), style = MaterialTheme.typography.bodyMedium, color = SOFT)
    Doings(spot.lat, spot.lng, spot.name, onReport, spot.onGoogle)
    spot.page?.let { p -> NavyButton(stringResource(Res.string.web_city_open), onClick = { onPlace(p) }, icon = WebIcons.Home) }
    Near(spot.at, spots, spot, onSpot)
}

/** A street, or any spot under the finger, named after what is around it. */
@Composable
private fun PointCard(name: String?, at: MapPoint, spots: List<Spot>, onReport: (String) -> Unit, onSpot: (Spot) -> Unit) {
    val street = remember(at) { CityMap.streetNear(at)?.name }
    val hood = remember(at) { CityMap.hoodAt(at)?.name }
    val title = name ?: street?.let { stringResource(Res.string.web_city_by, it) } ?: hood ?: stringResource(Res.string.web_city_here)
    CardHead(title, listOfNotNull(street.takeIf { name != null && it != name }, hood.takeIf { it != title }).joinToString(" · "), if (name != null && street == name) WebIcons.Road else WebIcons.Place, Color(0xFFC5221F))
    Doings(CityMap.lat(at), CityMap.lng(at), title, onReport)
    Near(at, spots, null, onSpot)
}

@Composable
private fun HoodCard(hood: Hood, spots: List<Spot>, onPlace: (MapPlace) -> Unit, onSpot: (Spot) -> Unit) {
    CardHead(hood.name, stringResource(Res.string.web_city_area, (hood.km2 * 10 + 0.5).toInt().let { "${it / 10},${it % 10}" }), WebIcons.City, KestelWebColors.Main)
    hood.place?.let { p -> NavyButton(stringResource(Res.string.web_city_open), onClick = { onPlace(p) }, icon = WebIcons.Home) }
    val inside = remember(hood, spots) { spots.filter { it.hood == hood }.sortedBy { s -> MAP_LAYERS.indexOfFirst { it.kind == s.kind } } }
    if (inside.isEmpty()) return Near(hood.label, spots, null, onSpot)
    Text(stringResource(Res.string.web_city_inside, hood.name), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() })
    Column {
        inside.forEachIndexed { i, s ->
            if (i > 0) HorizontalDivider(Modifier.padding(start = 68.dp), color = Color(0xFFE6EBF0))
            ResultRow(s.name, stringResource(layerOf(s.kind).title).takeIf { it != s.name }, layerOf(s.kind).icon, layerOf(s.kind).color) { onSpot(s) }
        }
    }
    val centre = remember(hood, inside) { CityMap.heartOf(hood, inside) }
    NearRows(stringResource(Res.string.web_city_near_missing), centre, remember(hood, spots) { CityMap.nearestOfMissing(hood, spots) }, onSpot)
}

@Composable
private fun KindList(kind: SpotKind, spots: List<Spot>, camera: MapCamera, onSpot: (Spot) -> Unit) {
    val layer = layerOf(kind)
    val rows = remember(kind, spots) { MapPoint(camera.x, camera.y).let { at -> spots.filter { it.kind == kind }.sortedBy { CityMap.metres(it.at, at) } } }
    CardHead(stringResource(layer.title), stringResource(Res.string.web_city_count_near, "${rows.size}"), layer.icon, layer.color)
    Column {
        rows.forEachIndexed { i, s ->
            if (i > 0) HorizontalDivider(Modifier.padding(start = 68.dp), color = Color(0xFFE6EBF0))
            ResultRow(s.name, listOfNotNull(s.where, s.note.takeIf { it.isNotBlank() }).joinToString(" · "), layer.icon, layer.color) { onSpot(s) }
        }
    }
}

/** The official inquiries, the same spot from above, and what the map is good for. */
@Composable
private fun MapInfo(camera: MapCamera) {
    val browser = LocalInAppBrowser.current
    val uri = LocalUriHandler.current
    Text(stringResource(Res.string.web_city_map), style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() })
    Column {
        MenuRow(stringResource(Res.string.web_city_zoning), WebIcons.Construction, external = true, onClick = { browser.open(ExternalSites.ZONING_STATUS) })
        MenuRow(stringResource(Res.string.web_city_parcel), WebIcons.Landscape, external = true, onClick = { browser.open(ExternalSites.PARCEL) })
        MenuRow(stringResource(Res.string.web_city_above), WebIcons.Map, external = true, onClick = {
            val at = MapPoint(camera.x, camera.y)
            runCatching { uri.openUri("https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&zoom=17&center=${MapLink.fixed(CityMap.lat(at))}%2C${MapLink.fixed(CityMap.lng(at))}") }
        })
    }
    Text(stringResource(Res.string.web_city_hint), style = MaterialTheme.typography.bodyMedium)
    Text(stringResource(Res.string.web_city_note), style = MaterialTheme.typography.bodySmall, color = SOFT)
}

/** The whole screen as a map with a pin in its middle: the map is moved until the pin stands on the spot (K-254). */
@Composable
internal fun SpotPicker(start: MapPoint, zoom: Float, onPick: (MapPoint) -> Unit, onClose: () -> Unit) {
    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        val camera = remember { MapCamera(MAP_BOUNDS, start, zoom) }
        val scope = rememberCoroutineScope()
        var foot by remember { mutableIntStateOf(0) }
        Surface(color = MapTiles.LAND, modifier = Modifier.fillMaxSize()) {
            Column {
                Spacer(Modifier.fillMaxWidth().windowInsetsTopHeight(WindowInsets.statusBars).background(KestelWebColors.Navy))
                Box(Modifier.weight(1f)) {
                    KestelMap(camera, CityMap.spots, null, onTap = { _, at -> camera.show(scope, at) }, onHold = { camera.show(scope, it) }, modifier = Modifier.fillMaxSize())
                    androidx.compose.foundation.Canvas(Modifier.fillMaxSize()) { pin(Offset(size.width / 2, size.height / 2), Color(0xFFC5221F), null) }
                    Surface(shape = RoundedCornerShape(24.dp), color = Color.White, shadowElevation = 4.dp, modifier = Modifier.align(Alignment.TopCenter).padding(12.dp)) {
                        Text(stringResource(Res.string.web_city_pin_hint), style = MaterialTheme.typography.labelLarge, color = INK, modifier = Modifier.padding(horizontal = 18.dp, vertical = 12.dp))
                    }
                    MapButtonsSmall({ camera.zoomBy(scope, it) })
                }
                Surface(color = Color.White, shadowElevation = 14.dp, modifier = Modifier.fillMaxWidth().onSizeChanged { foot = it.height }) {
                    Column(Modifier.windowInsetsPadding(WindowInsets.navigationBars).padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        val at = MapPoint(camera.x, camera.y)
                        val hood = CityMap.hoodAt(at)
                        val street = CityMap.streetNear(at)?.name
                        Text(hood?.name ?: stringResource(Res.string.web_city_not_kestel), style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
                        Text(if (hood != null && street != null) stringResource(Res.string.web_city_by, street) else "", style = MaterialTheme.typography.bodyMedium, color = SOFT)
                        NavyButton(stringResource(Res.string.web_city_pick), onClick = { if (hood != null) onPick(at) }, icon = WebIcons.Check, container = if (hood != null) KestelWebColors.Main else Color(0xFF6B7783))
                        NavyButton(stringResource(Res.string.web_city_cancel), onClick = onClose, container = Color(0xFF55606C))
                    }
                }
            }
        }
    }
}

@Composable
internal fun BoxScope.MapButtonsSmall(onZoom: (Float) -> Unit) {
    Column(Modifier.align(Alignment.BottomEnd).padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        FloatingButton(WebIcons.Add, stringResource(Res.string.web_map_zoom_in)) { onZoom(2f) }
        FloatingButton(WebIcons.Remove, stringResource(Res.string.web_map_zoom_out)) { onZoom(0.5f) }
    }
}

/** Every pharmacy of the district (K-284); the note of those [duty] names begins with [label]. */
internal fun pharmacySpots(duty: List<DutyPharmacy>, label: String): List<Spot> {
    val night = duty.mapNotNull { p -> Spot(SpotKind.PHARMACY, Pharmacies.nameOf(p.name), p.lat ?: return@mapNotNull null, p.lng ?: return@mapNotNull null, "$label · ${p.address}") }
    return night + Pharmacies.ALL.filter { p -> duty.none { it.lat != null && Pharmacies.same(it.name, p.name) } }.map {
        Spot(SpotKind.PHARMACY, it.name, it.lat, it.lng, "${it.address} · ${readable(it.phone)}", "${it.name}, ${it.address}, Kestel, Bursa".takeIf { _ -> it.near }, it.near)
    }
}
