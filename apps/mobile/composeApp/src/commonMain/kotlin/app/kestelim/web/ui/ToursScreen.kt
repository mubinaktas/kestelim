package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.web_item_tours
import app.kestelim.resources.web_stat_men
import app.kestelim.resources.web_stat_places
import app.kestelim.resources.web_stat_population
import app.kestelim.resources.web_stat_women
import app.kestelim.resources.web_stats
import app.kestelim.resources.web_tour_by_car
import app.kestelim.resources.web_tour_history
import app.kestelim.resources.web_tour_history_about
import app.kestelim.resources.web_tour_glacial
import app.kestelim.resources.web_tour_glacial_about
import app.kestelim.resources.web_tour_lake
import app.kestelim.resources.web_tour_lake_about
import app.kestelim.resources.web_tour_mansions
import app.kestelim.resources.web_tour_mansions_about
import app.kestelim.resources.web_tour_on_foot
import app.kestelim.resources.web_tour_open
import app.kestelim.resources.web_tour_villages
import app.kestelim.resources.web_tour_villages_about
import app.kestelim.resources.web_tour_waterfalls
import app.kestelim.resources.web_tour_waterfalls_about
import app.kestelim.resources.web_tours_note
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.Sight
import app.kestelim.web.source.TourismMap
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** A day out (K-234): sights the app already tells about, in the order of the road. */
internal class Tour(val title: StringResource, val about: StringResource, val onFoot: Boolean, vararg names: Pair<String, String>, private val from: String? = null) {
    val stops: List<Pair<MapPlace, Sight>> = names.map { (village, sight) ->
        val place = TourismMap.PLACES.first { it.name == village }
        place to place.sights.first { it.name == sight }
    }

    /** Every stop in one way, from where the phone is or, for a walk up the mountain, from the village it starts in ([from]). Google's address, as Apple's map takes no stops; it opens in the app or the browser. */
    val url: String
        get() {
            // One stop the map cannot find spoils the whole way: only names it knows, else the village.
            val at = stops.map { (p, s) -> if (s.name in ON_MAPS) "${s.name}, ${p.address()}" else (if (from != null) CityMap.pointOf(p, s) else null) ?: p.address() }.distinct().map(ExternalLinks::percentEncode)
            val start = from?.let { "&origin=${ExternalLinks.percentEncode(it)}" }.orEmpty()
            return "https://www.google.com/maps/dir/?api=1$start&destination=${at.last()}&waypoints=${at.dropLast(1).joinToString("%7C")}&travelmode=${if (onFoot) "walking" else "driving"}"
        }
}

private val ON_MAPS = setOf(
    "Küreklidere Şelalesi", "Saitabat Şelalesi", "Alaçam Şelalesi", "Gölbaşı Göleti", "Gölbaşı Piknik Alanı", "Kestel Kalesi", "Vani Mehmet Camii", "Vani Mehmet Hamamı",
)

internal val TOURS by lazy {
    listOf(
        Tour(Res.string.web_tour_waterfalls, Res.string.web_tour_waterfalls_about, false, "Derekızık" to "Küreklidere Şelalesi", "Saitabat" to "Saitabat Şelalesi", "Alaçam" to "Alaçam Şelalesi"),
        Tour(Res.string.web_tour_lake, Res.string.web_tour_lake_about, false, "Dudaklı" to "Çınarlı Yol", "Gölbaşı" to "Gölbaşı Göleti", "Gölbaşı" to "Gölbaşı Piknik Alanı", "Turanköy" to "Göl ve Ova Manzarası"),
        Tour(Res.string.web_tour_glacial, Res.string.web_tour_glacial_about, true, "Alaçam" to "Aynalı Göl", "Alaçam" to "Kara Göl", "Alaçam" to "Kilimli Göl", "Alaçam" to "Buzlu Göl", from = "Alaçam, Kestel, Bursa"),
        Tour(Res.string.web_tour_history, Res.string.web_tour_history_about, true, "Kestel Merkez" to "Kestel Kalesi", "Kestel Merkez" to "Vani Mehmet Camii", "Kestel Merkez" to "Vani Mehmet Hamamı"),
        Tour(Res.string.web_tour_villages, Res.string.web_tour_villages_about, false, "Aksu" to "Çınar", "Aksu" to "Hamam", "Babasultan" to "Cami", "Babasultan" to "Türbe", "Babasultan" to "Çınar"),
        Tour(Res.string.web_tour_mansions, Res.string.web_tour_mansions_about, false, "Barakfakih" to "Tarihî Konak", "Kayacık" to "Tarihî Konaklar", "Ağlaşan" to "Ağlaşan Camii"),
    )
}

@Composable
fun ToursScreen(modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}) {
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_tours)) }
        TOURS.forEachIndexed { i, tour -> padded("tour$i") { TourCard(tour, onPlace) } }
        padded("note") { Text(stringResource(Res.string.web_tours_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
    }
}

@Composable
private fun TourCard(tour: Tour, onPlace: (MapPlace) -> Unit) {
    val uri = LocalUriHandler.current
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        tour.stops.firstNotNullOfOrNull { (p, s) -> PlacePhotos.of(p, s) }?.let { NewsPhoto(it.url, Modifier.cardPhoto(1.9f)) }
        Column(Modifier.padding(start = Spacing.l, end = Spacing.l, top = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Text(stringResource(tour.title), style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
            Text(stringResource(if (tour.onFoot) Res.string.web_tour_on_foot else Res.string.web_tour_by_car, "${tour.stops.size}"), style = MaterialTheme.typography.labelLarge, color = Way)
            Text(stringResource(tour.about), style = MaterialTheme.typography.bodyMedium)
        }
        Column(Modifier.padding(vertical = Spacing.s)) {
            tour.stops.forEachIndexed { i, (place, sight) -> StopRow(i + 1, place, sight) { onPlace(place) } }
        }
        Column(Modifier.padding(start = Spacing.l, end = Spacing.l, bottom = Spacing.l)) {
            NavyButton(stringResource(Res.string.web_tour_open), onClick = { runCatching { uri.openUri(tour.url) } }, icon = WebIcons.Directions, container = Way)
        }
    }
}

@Composable
private fun StopRow(number: Int, place: MapPlace, sight: Sight, onClick: () -> Unit) {
    // The sight's own photo or the village from above, never the photo of something else there.
    val photo = PlacePhotos.of(place, sight) ?: PlacePhotos.of(place).firstOrNull { it.isFromAbove }
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).heightIn(min = 64.dp).padding(horizontal = Spacing.l, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Box(Modifier.size(28.dp).background(Way, CircleShape), contentAlignment = Alignment.Center) { CappedFontScale(1.1f) { Text("$number", style = MaterialTheme.typography.labelLarge, color = Color.White) } }
        Column(Modifier.weight(1f)) {
            CappedFontScale(1.15f) { Text(sight.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy) }
            Text(place.name, style = MaterialTheme.typography.bodySmall, color = Grey)
        }
        photo?.let { PlacePicture(place, Modifier.size(70.dp, 52.dp).clip(RoundedCornerShape(10.dp)), it) }
        Icon(WebIcons.Chevron, null, tint = KestelWebColors.Teal)
    }
}

/** The district in numbers, under "Kestel Hakkında": the metropolitan municipality's open data for 2025 (K-234). */
internal fun LazyListScope.kestelNumbers() {
    padded("numbersTitle") { SectionTitle(stringResource(Res.string.web_stats)) }
    padded("numbers") {
        TileGrid(listOf(Res.string.web_stat_population to "77.374", Res.string.web_stat_places to "${TourismMap.ALL.size - 1}", Res.string.web_stat_women to "38.566", Res.string.web_stat_men to "38.808"), wide = 2, inset = 0.dp) { (label, value), m ->
            WebCard(onClick = null, modifier = m) {
                Text(value, style = MaterialTheme.typography.headlineMedium, color = KestelWebColors.Teal, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
                Text(stringResource(label), style = MaterialTheme.typography.bodyMedium, color = Grey, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
            }
        }
    }
}
