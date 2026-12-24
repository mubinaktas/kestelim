package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.web_album_all
import app.kestelim.resources.web_album_credit
import app.kestelim.resources.web_album_history
import app.kestelim.resources.web_album_nature
import app.kestelim.resources.web_album_town
import app.kestelim.resources.web_album_village
import app.kestelim.resources.web_photo_of_day
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.MapPlace
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** Parts of the gallery (K-233). */
internal enum class Album(val label: StringResource) {
    NATURE(Res.string.web_album_nature), HISTORY(Res.string.web_album_history), VILLAGE(Res.string.web_album_village), TOWN(Res.string.web_album_town),
}

private const val BURSA = "https://fotograf.bursa.com.tr/galeri"

/** From the metropolitan municipality's photo archive, which may be used when it is named. */
internal const val ALACAM_AUTUMN_PHOTO = "$BURSA/2012/01/Hayri-Yildirim-Alacamda-Sis-ve-Renkler-1024x673.jpg"
internal const val PLANE_ROAD_PHOTO = "$BURSA/2026/05/Kestek-Dudakli-2-1024x683.jpg"
internal const val LAKE_PHOTO = "$BURSA/2026/05/Kestel-Golbasi-Goleti--1024x576.jpg"
internal const val VANI_SQUARE_PHOTO = "$BURSA/2026/05/VANI-MEHMED-EFENDI-CAMI-VE-TURBESI-5-1024x662.jpg"
internal const val PARK_PHOTO = "$BURSA/2016/06/KESTEL-PARKI-HAZIRAN-2016-1-1024x576.jpg"
internal const val TOWN_PHOTO = "$BURSA/2016/06/KESTEL-PARKI-HAZIRAN-2016-2-1024x540.jpg"
internal const val METRO_PHOTO = "$BURSA/2011/08/BURSARAY-KESTEL-HATTI-HAZIRAN-2014-2-1024x576.jpg"
internal const val VILLAGE_PHOTO = "https://www.kestel.bel.tr/upload/habergaleri/mWLAqVEUTR4BPX9.webp"

private fun title(photo: PlacePhoto, place: MapPlace?): String = if (place == null || place.name in photo.shows || place.name.startsWith("Kestel")) photo.shows else "${photo.shows}, ${place.name}"

internal fun LazyListScope.kestelAlbum(chosen: Album?, onChoose: (Album?) -> Unit) {
    padded("albums") {
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            (listOf<Album?>(null) + Album.entries).forEach { a ->
                FilterChip(modifier = Modifier.heightIn(min = 48.dp), selected = a == chosen, onClick = { onChoose(a) }, label = { Text(stringResource(a?.label ?: Res.string.web_album_all)) })
            }
        }
    }
    val shown = PlacePhotos.gallery.filter { chosen == null || it.first.album == chosen }
    val urls = shown.map { it.first.url }
    // One large, then two side by side.
    var i = 0
    while (i < shown.size) {
        val row = if (i % 3 == 0) listOf(i) else listOfNotNull(i, (i + 1).takeIf { it < shown.size })
        padded("album-${shown[i].first.url}") {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                row.forEach { n ->
                    val (photo, place) = shown[n]
                    EnlargeableImage(urls, n, Modifier.weight(1f).aspectRatio(if (row.size == 1) 1.6f else 0.95f).clip(RoundedCornerShape(14.dp))) {
                        Box(Modifier.fillMaxSize()) {
                            NewsPhoto(photo.url, Modifier.matchParentSize(), alignment = if (photo.top) Alignment.TopCenter else Alignment.Center)
                            Caption(title(photo, place), Modifier.align(Alignment.BottomStart))
                        }
                    }
                }
            }
        }
        i += row.size
    }
    padded("albumCredit") { Text(stringResource(Res.string.web_album_credit), style = MaterialTheme.typography.bodySmall, color = Grey) }
}

@Composable
private fun Caption(text: String, modifier: Modifier) {
    Box(modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xCC0B1F36)))).padding(start = 10.dp, end = 10.dp, top = 28.dp, bottom = 10.dp)) {
        Text(text, style = MaterialTheme.typography.titleSmall, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
    }
}

/** "Günün Fotoğrafı" of the home page: another corner of Kestel every day. */
@Composable
internal fun PhotoOfDay(epochDay: Long, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val (photo, place) = PlacePhotos.ofDay(epochDay)
    WebCard(onClick = onClick, modifier = modifier, padding = PaddingValues(0.dp)) {
        NewsPhoto(photo.url, Modifier.fillMaxWidth().aspectRatio(1.6f), alignment = if (photo.top) Alignment.TopCenter else Alignment.Center)
        Column(Modifier.padding(14.dp)) {
            Text(stringResource(Res.string.web_photo_of_day), style = MaterialTheme.typography.labelMedium, color = KestelWebColors.Teal)
            Text(title(photo, place), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            photo.credit?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = Grey) }
        }
    }
}
