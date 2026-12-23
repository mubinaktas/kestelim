package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.MapGuide
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.Sight
import app.kestelim.web.source.TourismMap
import org.jetbrains.compose.resources.stringResource

/** A photo taken at a place, and what it shows. [top]: its upper part must stay in sight when it is cut. */
internal class PlacePhoto(val url: String, val shows: String, val top: Boolean = false)

/**
 * Photos of the municipalities taken at the place itself, loaded at run time (K-223). Computer drawings of projects
 * are left out; a place without a photo is shown by where it stands on the map.
 */
internal object PlacePhotos {
    private const val SITE = "https://www.kestel.bel.tr/upload"
    private const val PROJECTS = "https://kesteledeger.com/storage//images/projects"
    private val castle = PlacePhoto("$HISTORY/34lw5ZkgEz8lr3K.webp", "Kestel Kalesi")
    private val mosque = PlacePhoto(ExternalSites.VANI_MOSQUE_PHOTO, "Vani Mehmet Camii")

    private val all: Map<String, List<PlacePhoto>> = mapOf(
        "Kestel Merkez" to listOf(castle, mosque),
        "Saitabat" to listOf(PlacePhoto("$HISTORY/4VCCzc4fgiv7Txj.webp", "Saitabat Şelalesi")),
        "Babasultan" to listOf(PlacePhoto(ExternalSites.BABA_SULTAN_MOSQUE_PHOTO, "Baba Sultan Camisi", top = true)),
        "Derekızık" to listOf(PlacePhoto("$HISTORY/SIdf2eBe5sjnhen.webp", "Küreklidere Şelalesi")),
        "Alaçam" to listOf(PlacePhoto("$HISTORY/CvL79t6X0x352SL.webp", "Alaçam Şelalesi")),
        "Aksu" to listOf(PlacePhoto("https://belediye-assets.s3.eu-central-1.amazonaws.com/public/files/places/images/6b000dd4bd2d2.webp", "Köy meydanı: çınar ve çeşme")),
        "Ağlaşan" to listOf(PlacePhoto(ExternalSites.AGLASAN_MOSQUE_PHOTO, "Ağlaşan Camii")),
        "Çataltepe" to listOf(PlacePhoto("$PROJECTS/cataltepe-muhtarlik-binasi-6ac7922b785e0.jpg", "Muhtarlık ve sağlık evi")),
        "Erdoğan" to listOf(PlacePhoto("$PROJECTS/erdogan-mahallesi-voleybol-sahasi-6ac7923147cd8.jpg", "Voleybol sahası")),
        "Kozluören" to listOf(
            PlacePhoto("$PROJECTS/vlcsnap-2026-11-26-10h10m39s853pngppu.jpg", "Kozluören Yağlı Güreşleri"),
            PlacePhoto("$SITE/haberler/kestel-belediyesi-525-geleneksel-kozluoren-yagli-guresleri-icin-geri-sayim-basladi.webp", "Er meydanı"),
        ),
        "Burhaniye" to listOf(PlacePhoto("$SITE/habergaleri/evQ1bkga2BZZfQQ.webp", "Köy içinde doğal gaz çalışması")),
        "Gözede" to listOf(PlacePhoto("$SITE/habergaleri/8XuO0UVp6lAxaAd.webp", "Yapımı süren çok amaçlı salon")),
        "Şevketiye" to listOf(
            PlacePhoto("$SITE/habergaleri/sR1qwbGMLNiG0Ld.jfif", "Yapımı süren Şevketiye Göleti"),
            PlacePhoto("$SITE/habergaleri/XKSZJvpGcEfddah.jfif", "Gölet alanı"),
        ),
        "Serme" to listOf(
            PlacePhoto("$SITE/habergaleri/mWLAqVEUTR4BPX9.webp", "Serme’nin havadan görünüşü"),
            PlacePhoto("$SITE/haberler/kestel-belediyesinden-kirsala-yeni-hizmet-sermeye-koy-kahvesi.webp", "Köy kahvesi"),
        ),
        "Kale" to listOf(castle),
        "Vani Mehmet" to listOf(mosque),
    )

    /** Which photo shows which sight. */
    private val sights = mapOf("Vani Mehmet Camii" to mosque, "Kestel Kalesi" to castle)

    fun of(place: MapPlace): List<PlacePhoto> = all[place.name].orEmpty()

    fun of(place: MapPlace, sight: Sight): PlacePhoto? = when {
        place.name == "Kestel Merkez" -> sights[sight.name]
        place.name == "Babasultan" && sight.name == "Cami" -> of(place).first()
        place.name == "Aksu" && (sight.name == "Çınar" || sight.name == "Çeşmeler") -> of(place).first()
        else -> of(place).firstOrNull { it.shows == sight.name }
    }
}

private val PATHS by lazy { MapPaths() }

/** The part of the municipality's map around [place], with the place marked. */
@Composable
internal fun PlaceDrawing(place: MapPlace, modifier: Modifier = Modifier) {
    Canvas(modifier.background(Ground).clipToBounds()) {
        val scale = maxOf(size.width / 150f, size.height / 105f)
        val center = Offset(size.width / 2, size.height / 2)
        fun line(width: Float) = Stroke(width.dp.toPx() / scale, cap = StrokeCap.Round, join = StrokeJoin.Round)
        withTransform({
            translate(center.x - place.x * scale, center.y - place.y * scale)
            scale(scale, scale, Offset.Zero)
        }) {
            drawPath(PATHS.town, Town)
            PATHS.roads.forEach { drawPath(it, Road, style = line(2f)) }
            PATHS.lakes.forEach { drawPath(it, Water) }
            PATHS.main.forEach { drawPath(it, Color(0xFFB98412), style = line(4.4f)) }
            PATHS.main.forEach { drawPath(it, MainRoad, style = line(3f)) }
        }
        val r = (size.minDimension * 0.09f).coerceIn(5.dp.toPx(), 10.dp.toPx())
        drawCircle(Color.White, r + 2.dp.toPx(), center)
        drawCircle(Color(0xFFB3261E), r, center)
    }
}

/** The place in a photo of its own; the map around it while the photo loads and when there is none. */
@Composable
internal fun PlacePicture(place: MapPlace, modifier: Modifier = Modifier) {
    val photo = PlacePhotos.of(place).firstOrNull()
    var failed by remember(place) { mutableStateOf(false) }
    Box(modifier.clipToBounds()) {
        PlaceDrawing(place, Modifier.matchParentSize())
        if (photo != null && !failed) {
            RemoteImage(
                url = photo.url, description = null, contentScale = ContentScale.Crop, alignment = if (photo.top) Alignment.TopCenter else Alignment.Center,
                onError = { failed = true }, modifier = Modifier.matchParentSize(),
            )
        }
    }
}

/** A row of a list of places, with the place's picture. */
@Composable
internal fun PlaceRow(place: MapPlace, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).heightIn(min = 72.dp).padding(horizontal = 14.dp, vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        PlacePicture(place, Modifier.size(70.dp, 56.dp).clip(RoundedCornerShape(10.dp)))
        Column(Modifier.weight(1f)) {
            Text(place.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            val told = place.sights.filter { MapGuide.of(place, it) != null }.take(3).joinToString(", ") { it.name }
            if (told.isNotEmpty()) Text(told, style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Icon(WebIcons.Chevron, null, tint = KestelWebColors.Teal)
    }
}

/** The name the municipality's list of mukhtars has for a place. */
internal fun mukhtarOf(place: MapPlace, all: List<MukhtarItem>): MukhtarItem? {
    val name = when (place.name) { "Turan" -> "Turanköy"; "Şükraniye" -> "Kazancı"; else -> place.name }
    return all.firstOrNull { it.neighborhood.trim().removeSuffix(" Mahallesi") == name }
}

private enum class PlaceTab { ABOUT, SIGHTS, WAY, MUKHTAR }

/** Everything on one village or neighbourhood, in tabs: what it is, what to see, how to go, whom to call (K-223). */
@Composable
internal fun PlaceScreen(place: MapPlace, mukhtars: WebContentViewModel<List<MukhtarItem>>, modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}, onMukhtars: () -> Unit = {}, mine: MyPlace? = null) {
    val guide = MapGuide.of(place)
    val photos = PlacePhotos.of(place)
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    val tabs = PlaceTab.entries.filter { it != PlaceTab.SIGHTS || place.sights.isNotEmpty() }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val state by mukhtars.state.collectAsStateWithLifecycle()
    fun go(address: String) { runCatching { uri.openUri(ExternalLinks.directionsTo(address)) } }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") {
            CompositionLocalProvider(LocalSiteBanner provides Banner(null, tall = true, picture = { PlacePicture(place, it) })) { PageHeader(place.name) }
        }
        item(key = "tabs") {
            WebTabs(tabs.map {
                stringResource(when (it) {
                    PlaceTab.ABOUT -> Res.string.web_place_about
                    PlaceTab.SIGHTS -> Res.string.web_place_sights
                    PlaceTab.WAY -> Res.string.web_place_way
                    PlaceTab.MUKHTAR -> Res.string.web_place_mukhtar
                })
            }, tab) { tab = it }
        }
        when (tabs[tab]) {
            PlaceTab.ABOUT -> {
                if (mine != null && place in MyPlace.CHOICES) padded("mine") {
                    val chosen by mine.place.collectAsStateWithLifecycle()
                    if (chosen == place) Chip(stringResource(Res.string.web_my_place_is), icon = WebIcons.Check)
                    else NavyButton(stringResource(Res.string.web_my_place_set), onClick = { mine.set(place) }, icon = WebIcons.Home, container = KestelWebColors.Teal)
                }
                padded("about") {
                    WebCard(onClick = null) {
                        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                            guide?.formerly?.let { Chip(stringResource(Res.string.web_map_formerly, it), icon = WebIcons.Place) }
                            Text(guide?.about.orEmpty(), style = MaterialTheme.typography.bodyLarge)
                        }
                    }
                }
                if (photos.isNotEmpty()) {
                    padded("photosTitle") { SectionTitle(stringResource(Res.string.web_place_photos)) }
                    photos.forEachIndexed { i, p ->
                        padded("photo$i") {
                            WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                                EnlargeableImage(photos.map { it.url }, i, Modifier.fillMaxWidth().aspectRatio(1.6f)) {
                                    NewsPhoto(p.url, Modifier.fillMaxSize(), alignment = if (p.top) Alignment.TopCenter else Alignment.Center)
                                }
                                Text(p.shows, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, modifier = Modifier.padding(Spacing.m))
                            }
                        }
                    }
                }
                if (place.links.isNotEmpty()) padded("links") {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        place.links.forEach { l -> NavyButton(l.title, onClick = { actions.open(l.url, l.title, null) }, icon = WebIcons.Guide) }
                    }
                }
            }
            PlaceTab.SIGHTS -> place.sights.sortedBy { MapGuide.of(place, it) == null }.forEachIndexed { i, s ->
                padded("sight$i") { SightCard(place, s, onDirections = { go("${s.name}, ${place.address()}") }) }
            }
            PlaceTab.WAY -> {
                guide?.let { padded("way") { WayBox(it.way) } }
                padded("go") { NavyButton(stringResource(Res.string.web_directions), onClick = { go(place.address()) }, icon = WebIcons.Directions, container = Way) }
                if (place in TourismMap.PLACES) padded("map") {
                    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                        PlaceDrawing(place, Modifier.fillMaxWidth().aspectRatio(1.5f))
                        Text(stringResource(Res.string.web_place_on_map), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), modifier = Modifier.padding(Spacing.m))
                    }
                }
            }
            PlaceTab.MUKHTAR -> {
                val mukhtar = state.content?.let { mukhtarOf(place, it) }
                when {
                    mukhtar != null -> padded("mukhtar") { MukhtarCard(mukhtar) }
                    state.content == null && state.isLoading -> item(key = "wait") { SkeletonCard(Modifier.pageSide()) }
                    else -> padded("none") {
                        WebCard(onClick = null) { Text(stringResource(if (place.name == "Kestel Merkez") Res.string.web_place_town_mukhtar else Res.string.web_place_no_mukhtar), style = MaterialTheme.typography.bodyLarge) }
                    }
                }
                padded("all") { NavyButton(stringResource(Res.string.web_place_all_mukhtars), onClick = onMukhtars, icon = WebIcons.Person) }
            }
        }
        val near = if (place in TourismMap.HOODS) TourismMap.HOODS - place
        else TourismMap.PLACES.filter { it != place }.sortedBy { (Offset(it.x, it.y) - Offset(place.x, place.y)).getDistanceSquared() }.take(4)
        padded("nearTitle") { SectionTitle(stringResource(if (place in TourismMap.HOODS) Res.string.web_map_hoods else Res.string.web_place_near)) }
        padded("near") { RowGroup(near, inset = 98.dp) { p -> PlaceRow(p, onClick = { onPlace(p) }) } }
    }
}

/** A sight with its photo, if there is one that shows it, what it is and how to reach it. */
@Composable
private fun SightCard(place: MapPlace, sight: Sight, onDirections: () -> Unit) {
    val guide = MapGuide.of(place, sight)
    val photo = PlacePhotos.of(place, sight)
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        if (photo != null) NewsPhoto(photo.url, Modifier.fillMaxWidth().aspectRatio(1.9f), alignment = if (photo.top) Alignment.TopCenter else Alignment.Center)
        Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(sight.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            Text(stringResource(sight.kind.label), style = MaterialTheme.typography.bodySmall, color = sight.kind.color)
            Text(guide?.about ?: stringResource(Res.string.web_map_only_marked), style = MaterialTheme.typography.bodyMedium)
            guide?.way?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Way) }
            NavyButton(stringResource(Res.string.web_map_go_sight), onClick = onDirections, icon = WebIcons.Directions, container = Way)
        }
    }
}

private class Highlight(val title: String, val place: String, val photo: String, val top: Boolean = false)

private val HIGHLIGHTS = listOf(
    Highlight("Saitabat Şelalesi", "Saitabat", "$HISTORY/4VCCzc4fgiv7Txj.webp"),
    Highlight("Aksu Köyü", "Aksu", "https://belediye-assets.s3.eu-central-1.amazonaws.com/public/files/places/images/6b000dd4bd2d2.webp"),
    Highlight("Küreklidere Şelalesi", "Derekızık", "$HISTORY/SIdf2eBe5sjnhen.webp"),
    Highlight("Alaçam Şelalesi", "Alaçam", "$HISTORY/CvL79t6X0x352SL.webp"),
    Highlight("Kestel Kalesi", "Kestel Merkez", "$HISTORY/34lw5ZkgEz8lr3K.webp"),
    Highlight("Baba Sultan Camisi", "Babasultan", ExternalSites.BABA_SULTAN_MOSQUE_PHOTO, top = true),
)

/** The best known sights in photos, all in sight at once within the page; each opens the page of its village (K-225). */
@Composable
internal fun ExploreGrid(onOpen: (MapPlace) -> Unit) {
    val window = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.width.toDp() }
    TileGrid(HIGHLIGHTS, wide = if (window > 600.dp) 3 else 2) { h, m ->
        WebCard(onClick = { onOpen(TourismMap.PLACES.first { it.name == h.place }) }, modifier = m, padding = PaddingValues(0.dp)) {
            NewsPhoto(h.photo, Modifier.fillMaxWidth().aspectRatio(1.45f), alignment = if (h.top) Alignment.TopCenter else Alignment.Center)
            Column(Modifier.padding(horizontal = Spacing.m, vertical = Spacing.s)) {
                Text(h.title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                Text(h.place, style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560))
            }
        }
    }
}
