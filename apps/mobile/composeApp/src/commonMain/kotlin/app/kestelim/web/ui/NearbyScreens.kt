package app.kestelim.web.ui

import app.kestelim.core.ExternalLinks
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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

/* What there is in Kestel, the nearest first (K-284). The app asks for no location (K-195): it measures from the user's own neighbourhood, else from the town. */

internal class NearKind(val kind: SpotKind, val title: StringResource, val about: StringResource, val icon: ImageVector, val tone: Tone)

internal val NEAR_KINDS = listOf(
    NearKind(SpotKind.PHARMACY, Res.string.web_near_pharmacies, Res.string.web_near_pharmacies_sub, WebIcons.Pharmacy, Tone.RED),
    NearKind(SpotKind.TRIP, Res.string.web_near_sights, Res.string.web_near_sights_sub, WebIcons.Landscape, Tone.GREEN),
    NearKind(SpotKind.SCHOOL, Res.string.web_near_schools, Res.string.web_near_schools_sub, WebIcons.Guide, Tone.AMBER),
    NearKind(SpotKind.HEALTH, Res.string.web_near_health, Res.string.web_near_health_sub, WebIcons.Emergency, Tone.RED),
    NearKind(SpotKind.WORSHIP, Res.string.web_near_worship, Res.string.web_near_worship_sub, WebIcons.Mosque, Tone.GREEN),
    NearKind(SpotKind.SPORT, Res.string.web_near_sport, Res.string.web_near_sport_sub, WebIcons.Flag, Tone.BLUE),
)

/** Every place of one [kind], with search, distance and the way there. */
@Composable
internal fun NearScreen(kind: NearKind, duty: WebContentViewModel<DutyList>?, nowMs: Long, mine: MapPlace?, onChangePlace: () -> Unit, onDuty: () -> Unit, modifier: Modifier = Modifier) {
    val label = stringResource(Res.string.web_near_duty)
    val list = duty?.state?.collectAsStateWithLifecycle()?.value?.content?.pharmacies.orEmpty()
    val night = remember(list, nowMs) { dutyToShow(list, nowMs) }
    val from = remember(mine) { CityMap.hoods.firstOrNull { it.name == mine?.name }?.label ?: TOWN }
    val rows = remember(kind, night, from, label) {
        (if (kind.kind == SpotKind.PHARMACY) pharmacySpots(night, label) else CityMap.spots.filter { it.kind == kind.kind }).map { it to CityMap.metres(it.at, from) }.sortedBy { it.second }
    }
    var query by rememberSaveable { mutableStateOf("") }
    val found = remember(rows, query) { if (query.isBlank()) rows else rows.filter { (s, _) -> SearchText.matches("${s.name} ${s.where.orEmpty()} ${s.hood?.name.orEmpty()}", query) } }
    val actions = LocalWebActions.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(kind.title)) }
        padded("search") { SearchField(query, { query = it }, stringResource(Res.string.web_near_search)) }
        padded("from") {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    if (mine == null) stringResource(Res.string.web_near_from_town) else stringResource(Res.string.web_near_from, mine.name),
                    style = MaterialTheme.typography.bodySmall, color = Grey, modifier = Modifier.weight(1f),
                )
                TextButton(onChangePlace, Modifier.heightIn(min = Sizes.minTouchTarget)) { Text(stringResource(Res.string.web_near_change), style = MaterialTheme.typography.labelLarge) }
            }
        }
        if (kind.kind == SpotKind.PHARMACY && query.isBlank()) padded("duty") { MenuCard(stringResource(Res.string.web_item_pharmacy), stringResource(Res.string.web_near_duty_sub), WebIcons.Pharmacy, Tone.RED, onDuty) }
        padded("map") { NavyButton(stringResource(Res.string.web_near_on_map, found.size.toString()), onClick = { actions.map(MapLink.kind(kind.kind)) }, icon = WebIcons.Map) }
        if (found.isEmpty()) padded("none") { Text(stringResource(Res.string.web_near_none), style = MaterialTheme.typography.bodyLarge, color = Grey) }
        rows(found, key = { (s, _) -> "${s.name}-${s.lat}-${s.lng}" }) { (s, metres) -> NearCard(s, metres, first = query.isBlank() && s === rows.first().first, onDuty = kind.kind == SpotKind.PHARMACY && night.any { Pharmacies.same(it.name, s.name) }, kind = kind) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun NearCard(s: Spot, metres: Int, first: Boolean, onDuty: Boolean, kind: NearKind) {
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    val phone = remember(s) { if (kind.kind == SpotKind.PHARMACY) Pharmacies.ALL.firstOrNull { Pharmacies.same(it.name, s.name) }?.phone else null }
    val photo = remember(s) { s.page?.let { p -> p.sights.firstOrNull { s.tellsOf(p, it) }?.let { PlacePhotos.of(p, it) } } ?: s.where?.takeIf { kind.kind == SpotKind.TRIP }?.let { w -> TourismMap.ALL.firstOrNull { it.name == w } }?.let { PlacePhotos.of(it).firstOrNull() } }
    val village = remember(s) { s.page ?: TourismMap.ALL.firstOrNull { it.name == s.where } }
    WebCard(onClick = { actions.map(MapLink.point(s.lat, s.lng, s.name)) }, modifier = Modifier.pageSide(), padding = PaddingValues(Spacing.m)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            if (photo != null && village != null) PlacePicture(village, Modifier.size(84.dp).clip(RoundedCornerShape(14.dp)), photo)
            else Box(Modifier.size(if (kind.kind == SpotKind.TRIP) 84.dp else 58.dp).background(kind.tone.container, RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) { ArtIcon(kind.icon, 38.dp, kind.tone.tint) }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(s.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy, maxLines = 3, overflow = TextOverflow.Ellipsis)
                s.where?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Grey) }
                FlowRow(Modifier.padding(top = 3.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Chip(far(metres), container = Color(0xFFDDF1EC), content = Color(0xFF0B6B5C))
                    if (onDuty) Chip(stringResource(Res.string.web_near_duty), container = Color(0xFFFDECEC), content = Color(0xFFB3261E))
                    if (first) Chip(stringResource(Res.string.web_near_first))
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                if (phone != null) RoundAction(WebIcons.Call, stringResource(Res.string.web_near_call, s.name), onClick = { runCatching { uri.openUri(ExternalLinks.tel(phone)) } }, container = Color(0xFF0B6B5C))
                RoundAction(WebIcons.Directions, stringResource(Res.string.web_today_directions, s.name), onClick = { runCatching { uri.openUri(if (s.near) ExternalLinks.mapSearch(s.onGoogle ?: "${s.name}, Kestel, Bursa") else ExternalLinks.directions(s.lat, s.lng, s.name)) } })
            }
        }
    }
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
            androidx.compose.material3.Icon(WebIcons.Chevron, null, tint = Color(0xFF8796A6))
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
