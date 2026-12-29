package app.kestelim.web.ui

import kotlin.time.Duration.Companion.seconds
import kotlin.math.roundToInt
import app.kestelim.web.source.MapPoint
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.Rect
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.IconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import app.kestelim.core.ExternalLinks
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.OpenArea
import app.kestelim.web.source.Pharmacies
import app.kestelim.web.source.Spot
import app.kestelim.web.source.SpotKind
import app.kestelim.web.source.TourismMap
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/* What there is in Kestel, the nearest first (K-284). It measures from where the user stands (K-290), else from their own neighbourhood or the town. */

internal class NearKind(val kind: SpotKind, val title: StringResource, val about: StringResource, val icon: ImageVector, val tone: Tone)

internal val NEAR_KINDS = listOf(
    NearKind(SpotKind.PHARMACY, Res.string.web_near_pharmacies, Res.string.web_near_pharmacies_sub, WebIcons.Pharmacy, Tone.RED),
    NearKind(SpotKind.TRIP, Res.string.web_near_sights, Res.string.web_near_sights_sub, WebIcons.Landscape, Tone.GREEN),
    NearKind(SpotKind.SCHOOL, Res.string.web_near_schools, Res.string.web_near_schools_sub, WebIcons.Guide, Tone.AMBER),
    NearKind(SpotKind.HEALTH, Res.string.web_near_health, Res.string.web_near_health_sub, WebIcons.Emergency, Tone.RED),
    NearKind(SpotKind.WORSHIP, Res.string.web_near_worship, Res.string.web_near_worship_sub, WebIcons.Mosque, Tone.GREEN),
    NearKind(SpotKind.SPORT, Res.string.web_near_sport, Res.string.web_near_sport_sub, WebIcons.Flag, Tone.BLUE),
)

/** Every place of one [kind], the nearest first, as a list or on the map; a touch tells more about one (K-290). */
@Composable
internal fun NearScreen(kind: NearKind, duty: WebContentViewModel<DutyList>?, nowMs: Long, mine: MapPlace?, onChangePlace: () -> Unit, onDuty: () -> Unit, modifier: Modifier = Modifier) {
    val label = stringResource(Res.string.web_near_duty)
    val list = duty?.state?.collectAsStateWithLifecycle()?.value?.content?.pharmacies.orEmpty()
    if (duty != null) { RetryOnReturn(duty); KeepFresh(duty) }
    val night = remember(list, nowMs) { dutyToShow(list, nowMs) }
    val where = LocalWhereabouts.current
    LaunchedEffect(where) { where.arrive() }
    FollowMe(10.seconds)
    val from = remember(mine) { CityMap.hoods.firstOrNull { it.name == mine?.name }?.label ?: TOWN }
    val spots = remember(kind, night, label) { if (kind.kind == SpotKind.PHARMACY) pharmacySpots(night, label) else CityMap.spots.filter { it.kind == kind.kind } }
    val rows = remember(spots, from, where.point) { spots.map { it to (where.metresTo(it.lat, it.lng) ?: CityMap.metres(it.at, from)) }.sortedBy { it.second } }
    var query by rememberSaveable { mutableStateOf("") }
    val found = remember(rows, query) { if (query.isBlank()) rows else rows.filter { (s, _) -> SearchText.matches("${s.name} ${s.where.orEmpty()} ${s.hood?.name.orEmpty()}", query) } }
    var onMap by rememberSaveable { mutableStateOf(false) }
    var openKey by rememberSaveable { mutableStateOf<String?>(null) }
    val open = rows.firstOrNull { keyOf(it.first) == openKey }
    fun isOpen(s: Spot) = kind.kind == SpotKind.PHARMACY && night.any { Pharmacies.same(it.name, s.name) }

    val head: @Composable () -> Unit = {
        PageHeader(stringResource(kind.title)) {
            HeaderAction(Art.Locate, stringResource(if (where.on) Res.string.web_locate_off else Res.string.web_locate), lit = where.on) { if (where.on) where.turnOff() else where.turnOn() }
            HeaderAction(if (onMap) Art.Rows else Art.Map, stringResource(if (onMap) Res.string.web_near_list else Res.string.web_show_on_map)) { onMap = !onMap }
        }
    }
    val search: @Composable () -> Unit = { SearchField(query, { query = it }, stringResource(Res.string.web_near_search)) }
    if (onMap) Column(modifier.fillMaxSize()) {
        head()
        Box(Modifier.pageSide().padding(vertical = Spacing.s)) { search() }
        NearMap(kind, found.map { it.first }, open?.first, where.onMap) { openKey = it?.let(::keyOf) }
    } else LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item { head() }
        padded("search") { search() }
        padded("from") { From(where, mine, onChangePlace) }
        if (kind.kind == SpotKind.PHARMACY && query.isBlank()) padded("duty") {
            val first = night.firstOrNull()
            MenuCard(stringResource(Res.string.web_item_pharmacy), first?.let { Pharmacies.nameOf(it.name) } ?: stringResource(Res.string.web_near_duty_sub), WebIcons.Pharmacy, Tone.RED, onDuty)
        }
        if (found.isEmpty()) padded("none") { Text(stringResource(Res.string.web_near_none), style = MaterialTheme.typography.bodyLarge, color = Grey) }
        rows(found, key = { (s, _) -> keyOf(s) }) { (s, metres) -> NearCard(s, metres, first = query.isBlank() && s === rows.first().first, onDuty = isOpen(s), kind = kind) { openKey = keyOf(s) } }
    }
    if (open != null) NearSheet(open.first, open.second, isOpen(open.first), kind, located = where.point != null, night.firstOrNull { Pharmacies.same(it.name, open.first.name) }?.address) { openKey = null }
}

private fun keyOf(s: Spot) = "${s.name}-${s.lat}-${s.lng}"

/** From where the distances are counted. */
@Composable
private fun From(where: Whereabouts, mine: MapPlace?, onChangePlace: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        Column(Modifier.weight(1f)) {
            whereText(where)?.let { Text(it, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = KestelWebColors.Navy, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }) }
            Text(
                if (where.point != null) stringResource(Res.string.web_near_from_here) else if (mine == null) stringResource(Res.string.web_near_from_town) else stringResource(Res.string.web_near_from, mine.name),
                style = MaterialTheme.typography.bodySmall, color = Grey,
            )
        }
        if (where.point == null && where.state != Whereabouts.State.ASKING) TextButton(onChangePlace, Modifier.heightIn(min = Sizes.minTouchTarget)) { Text(stringResource(Res.string.web_near_change), style = MaterialTheme.typography.labelLarge) }
    }
}

@Composable
private fun ColumnScope.NearMap(kind: NearKind, spots: List<Spot>, chosen: Spot?, me: MapPoint?, onSpot: (Spot?) -> Unit) {
    val camera = rememberMapCamera(TOWN, TOWN_ZOOM)
    val scope = rememberCoroutineScope()
    var arrived by rememberSaveable { mutableStateOf(false) }
    // The nearest ones and the user together, unless the user is far from Kestel.
    LaunchedEffect(camera.size != Size.Zero, me != null) {
        if (camera.size == Size.Zero || arrived && me == null || spots.isEmpty()) return@LaunchedEffect
        arrived = true
        val near = me?.takeIf { CityMap.hoodAt(it) != null }
        val seen = (if (kind.kind == SpotKind.TRIP) spots else spots.take(if (near != null) 4 else 12)).map { it.at } + listOfNotNull(near)
        camera.show(scope, Rect(seen.minOf { it.x } - 60, seen.minOf { it.y } - 60, seen.maxOf { it.x } + 60, seen.maxOf { it.y } + 60))
    }
    Box(Modifier.weight(1f).fillMaxWidth()) {
        KestelMap(camera, spots, chosen?.let(MapChoice::OfSpot), only = kind.kind, me = me, onTap = { s, _ -> onSpot(s) }, onHold = {}, modifier = Modifier.fillMaxSize())
        MapButtonsSmall { camera.zoomBy(scope, it) }
    }
}

@Composable
private fun NearCard(s: Spot, metres: Int, first: Boolean, onDuty: Boolean, kind: NearKind, onClick: () -> Unit) {
    val (village, photo) = pictureOf(s, kind)
    WebCard(onClick = onClick, modifier = Modifier.pageSide(), padding = PaddingValues(Spacing.m)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            if (photo != null && village != null) PlacePicture(village, Modifier.size(76.dp).clip(RoundedCornerShape(14.dp)), photo)
            else Box(Modifier.size(if (kind.kind == SpotKind.TRIP) 76.dp else 54.dp).background(kind.tone.container, RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) { ArtIcon(kind.icon, 36.dp, kind.tone.tint) }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(s.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy, maxLines = 3, overflow = TextOverflow.Ellipsis)
                (s.where ?: s.hood?.name)?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Grey) }
                if (onDuty) Chip(stringResource(Res.string.web_near_duty), container = Color(0xFFFDECEC), content = Color(0xFFB3261E))
            }
            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(5.dp)) {
                if (first) Text(capitals(stringResource(Res.string.web_near_first)), style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = Color(0xFF0B6B3A))
                Text(
                    far(metres), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = Color(0xFF0B6B3A), maxLines = 1,
                    modifier = Modifier.background(Color(0xFFDDF3E6), RoundedCornerShape(20.dp)).padding(horizontal = 11.dp, vertical = 6.dp),
                )
            }
        }
    }
}

/** The village and its photo of this very sight, where there is one. */
@Composable
private fun pictureOf(s: Spot, kind: NearKind) = remember(s) {
    val village = s.page ?: TourismMap.ALL.firstOrNull { it.name == s.where }
    village to (s.page?.let { p -> p.sights.firstOrNull { s.tellsOf(p, it) }?.let { PlacePhotos.of(p, it) } } ?: s.where?.takeIf { kind.kind == SpotKind.TRIP }?.let { w -> TourismMap.ALL.firstOrNull { it.name == w } }?.let { PlacePhotos.of(it).firstOrNull() })
}

/** Comes up from below when a place is touched: where it is, how far, the way there and its telephone. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NearSheet(s: Spot, metres: Int, onDuty: Boolean, kind: NearKind, located: Boolean, address: String?, onClose: () -> Unit) {
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    val phone = remember(s) { if (kind.kind == SpotKind.PHARMACY) Pharmacies.ALL.firstOrNull { Pharmacies.same(it.name, s.name) }?.phone else null }
    val street = remember(s) { CityMap.streetNear(s.at, 40)?.name }
    val at = address?.ifBlank { null } ?: listOfNotNull(s.where ?: s.hood?.name, street?.takeIf { !s.near }?.let { stringResource(Res.string.web_city_by, it) }, "Kestel/Bursa").joinToString(" · ")
    ModalBottomSheet(onDismissRequest = onClose, containerColor = Color.White, dragHandle = { Box(Modifier.padding(vertical = 10.dp).size(width = 40.dp, height = 5.dp).background(Color(0xFFC3CCD6), RoundedCornerShape(3.dp))) }) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(start = Spacing.l, end = Spacing.l, bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                Box(Modifier.size(56.dp).background(kind.tone.container, RoundedCornerShape(16.dp)), contentAlignment = Alignment.Center) { ArtIcon(kind.icon, 38.dp, kind.tone.tint) }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(s.name, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() })
                    if (onDuty) Chip(stringResource(Res.string.web_near_duty), container = Color(0xFFFDECEC), content = Color(0xFFB3261E))
                }
                IconButton(onClick = onClose, modifier = Modifier.size(Sizes.minTouchTarget)) { Icon(WebIcons.Clear, stringResource(Res.string.web_city_close), tint = Grey) }
            }
            Text(at, style = MaterialTheme.typography.bodyLarge)
            Text(if (located) awayText(metres) else stringResource(Res.string.web_near_from_centre, far(metres)), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color(0xFFB3261E))
            NavyButton(stringResource(Res.string.web_directions), onClick = { runCatching { uri.openUri(if (s.near) ExternalLinks.mapSearch(s.onGoogle ?: "${s.name}, Kestel, Bursa") else ExternalLinks.directions(s.lat, s.lng, s.name)) } }, icon = WebIcons.Directions)
            if (phone != null) NavyButton(stringResource(Res.string.web_call) + ": " + readable(phone), onClick = { runCatching { uri.openUri(ExternalLinks.tel(phone)) } }, icon = WebIcons.Call, oneLine = true, container = Color(0xFF0B6B5C))
            NavyButton(stringResource(Res.string.web_show_on_map), onClick = { onClose(); actions.map(MapLink.point(s.lat, s.lng, s.name)) }, icon = WebIcons.Map, container = Color(0xFF3A5B7E))
        }
    }
}

/** "350 m uzaklıkta · yürüyerek yaklaşık 6 dk": ways are about a third longer than the straight line. */
@Composable
internal fun awayText(metres: Int): String {
    val away = stringResource(Res.string.web_near_away, far(metres))
    return if (metres > 3_000) away else "$away · " + stringResource(Res.string.web_near_walk, "${(metres * 1.3 / 75).roundToInt().coerceAtLeast(1)}")
}

@Composable
internal fun MenuCard(title: String, text: String, icon: ImageVector, tone: Tone, onClick: () -> Unit, modifier: Modifier = Modifier) {
    WebCard(onClick = onClick, modifier = modifier, padding = PaddingValues(Spacing.m)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            IconBadge(icon, size = 48.dp, container = tone.container, tint = tone.tint)
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                Text(text, style = MaterialTheme.typography.bodySmall, color = Grey)
            }
            Icon(WebIcons.Chevron, null, tint = Color(0xFF8796A6))
        }
    }
}

/** "Keşfet", a tab of its own (K-284): how many of each kind there are, then trips, then the best known sights. */
@Composable
internal fun ExploreScreen(areas: WebContentViewModel<List<OpenArea>>, go: (String) -> Unit, modifier: Modifier = Modifier) {
    val open = areas.state.collectAsStateWithLifecycle().value.content
    Column(modifier.fillMaxSize()) {
    TabHead(stringResource(Res.string.web_explore_tab), stringResource(Res.string.web_explore_eyebrow))
    LazyColumn(Modifier.weight(1f), state = rememberScreenListState(), contentPadding = PaddingValues(top = Spacing.l, bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        padded("about") { Text(stringResource(Res.string.web_explore_about), style = MaterialTheme.typography.bodyMedium, color = Grey) }
        padded("areas") {
            WebCard(onClick = { go(Routes.AFAD) }, padding = PaddingValues(Spacing.l)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    IconBadge(WebIcons.Assembly, size = 48.dp, container = Tone.GREEN.container, tint = Tone.GREEN.tint)
                    Column(Modifier.weight(1f)) {
                        Text(stringResource(Res.string.web_near_areas), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy)
                        Text(stringResource(Res.string.web_near_areas_sub), style = MaterialTheme.typography.bodySmall, color = Grey)
                    }
                    if (!open.isNullOrEmpty()) Text("${open.size}", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = KestelWebColors.Main)
                }
            }
        }
        item(key = "kinds") {
            TileGrid(NEAR_KINDS, wide = 2) { k, m ->
                WebCard(onClick = { go(Routes.near(k.kind)) }, modifier = m, padding = PaddingValues(14.dp)) {
                    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.weight(1f)) { ArtIcon(k.icon, 46.dp, if (k.tone == Tone.RED) k.tone.tint else KestelWebColors.Main) }
                            Text("${count(k.kind)}", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = KestelWebColors.Main)
                        }
                        Text(stringResource(k.title), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy)
                        Text(stringResource(k.about), style = MaterialTheme.typography.bodySmall, color = Grey)
                    }
                }
            }
        }
        item(key = "waysTitle") { SectionHeader(stringResource(Res.string.web_explore_ways), Modifier.padding(top = Spacing.s)) }
        padded("ways") {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                MenuCard(stringResource(Res.string.web_city_map), stringResource(Res.string.web_explore_map_sub), WebIcons.Map, Tone.BLUE, { go(Routes.CITY_MAP) })
                MenuCard(stringResource(Res.string.web_item_tours), stringResource(Res.string.web_explore_tours_sub), WebIcons.Signpost, Tone.GREEN, { go(Routes.TOURS) })
                MenuCard(stringResource(Res.string.web_explore_hoods), stringResource(Res.string.web_explore_hoods_sub), WebIcons.Place, Tone.AMBER, { go(Routes.TOURISM_MAP) })
                MenuCard(stringResource(Res.string.web_item_visited), stringResource(Res.string.web_explore_visited_sub), WebIcons.Verified, Tone.GREEN, { go(Routes.VISITED) })
                MenuCard(stringResource(Res.string.web_markets), stringResource(Res.string.web_explore_markets_sub), WebIcons.Market, Tone.AMBER, { go(Routes.MARKETS) })
            }
        }
        item(key = "sightsTitle") { SectionHeader(stringResource(Res.string.web_explore), Modifier.padding(top = Spacing.s), onSeeAll = { go(Routes.near(SpotKind.TRIP)) }) }
        item(key = "sights") { ExploreGrid { go(Routes.place(it)) } }
    }
    }
}

private fun count(kind: SpotKind) = if (kind == SpotKind.PHARMACY) Pharmacies.ALL.size else CityMap.spots.count { it.kind == kind }
