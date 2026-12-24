package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.lf_call
import app.kestelim.resources.web_director_contact
import app.kestelim.resources.web_director_none
import app.kestelim.resources.web_gallery_all_videos
import app.kestelim.resources.web_gallery_photos
import app.kestelim.resources.web_gallery_videos
import app.kestelim.resources.web_item_gallery
import app.kestelim.resources.web_item_kestel_guide
import app.kestelim.resources.web_item_martyrs
import app.kestelim.resources.web_martyrs_line
import app.kestelim.resources.web_martyrs_motto
import app.kestelim.resources.web_video_opens
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.KestelVideos
import app.kestelim.web.source.PagePerson
import app.kestelim.web.source.SitePage
import app.kestelim.web.source.VideoItem
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import org.jetbrains.compose.resources.stringResource

/* Screens about Kestel itself (K-215): its martyrs, its photos and videos; and whom to reach at a directorate. */

// ---------- Şehitlerimiz ----------

private val FlagRed = Color(0xFFE30A17)
private val DeepRed = Color(0xFF7A0610)

@Composable
fun MartyrsScreen(viewModel: WebContentViewModel<SitePage>, modifier: Modifier = Modifier) =
    WebContent(viewModel, ExternalSites.MARTYRS, modifier, title = stringResource(Res.string.web_item_martyrs)) { page ->
        padded("motto") { MartyrsBanner() }
        page.people.chunked(2).forEachIndexed { i, pair ->
            padded("martyrs$i") {
                Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    pair.forEach { MartyrCard(it, Modifier.weight(1f).fillMaxHeight()) }
                    if (pair.size == 1) Spacer(Modifier.weight(1f))
                }
            }
        }
    }

/** The flag's crescent and star, drawn to the measures of the Turkish Flag Law, behind the words. */
@Composable
private fun MartyrsBanner() {
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(listOf(FlagRed, DeepRed)))) {
        Canvas(Modifier.matchParentSize()) { folds(); crescentAndStar() }
        Column(
            Modifier.fillMaxWidth().heightIn(min = 256.dp).padding(start = Spacing.xl, top = 132.dp, end = Spacing.xl, bottom = Spacing.xl).semantics(mergeDescendants = true) { heading() },
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(Spacing.s, Alignment.Bottom),
        ) {
            Text(stringResource(Res.string.web_martyrs_motto), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Color.White, textAlign = TextAlign.Center)
            Text(stringResource(Res.string.web_martyrs_line), style = MaterialTheme.typography.bodyLarge, color = Color.White, textAlign = TextAlign.Center)
        }
    }
}

/** Light and shade of cloth in the wind. */
private fun DrawScope.folds() {
    val step = size.width / 4
    for (i in 0..4) {
        val x = i * step - step * 0.3f
        val fold = Path().apply {
            moveTo(x, 0f)
            cubicTo(x + step * 0.5f, size.height * 0.3f, x - step * 0.2f, size.height * 0.7f, x + step * 0.3f, size.height)
            lineTo(x + step * 0.8f, size.height)
            cubicTo(x + step * 0.3f, size.height * 0.7f, x + step, size.height * 0.3f, x + step * 0.5f, 0f)
            close()
        }
        drawPath(fold, if (i % 2 == 0) Color.White.copy(alpha = 0.06f) else Color.Black.copy(alpha = 0.08f))
    }
}

private fun DrawScope.crescentAndStar() {
    // G is the flag's height; the law gives every other measure as a part of it.
    val g = 190.dp.toPx()
    val middle = 72.dp.toPx()
    val left = size.width / 2 - g * 0.55f
    fun disc(x: Float, d: Float) = Path().apply { addOval(Rect(Offset(left + x * g, middle), d * g / 2)) }
    val crescent = Path().apply { op(disc(0.5f, 0.5f), disc(0.5625f, 0.4f), PathOperation.Difference) }
    drawPath(crescent, Color.White)
    val centre = Offset(left + 0.8208f * g, middle)
    val star = Path().apply {
        for (i in 0 until 5) {
            // One point looks at the crescent; every second point is joined to the next.
            val a = PI + i * 4 * PI / 5
            val p = Offset(centre.x + (cos(a) * g / 8).toFloat(), centre.y + (sin(a) * g / 8).toFloat())
            if (i == 0) moveTo(p.x, p.y) else lineTo(p.x, p.y)
        }
        close()
    }
    drawPath(star, Color.White)
}

@Composable
private fun MartyrCard(person: PagePerson, modifier: Modifier) {
    var failed by remember(person.photoUrl) { mutableStateOf(false) }
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(0.dp)) {
        Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}, horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().aspectRatio(0.86f).background(Color(0xFFF1E4E5)), contentAlignment = Alignment.Center) {
                Icon(WebIcons.Person, null, tint = Color(0xFFB98A8E), modifier = Modifier.size(72.dp))
                if (person.photoUrl != null && !failed) {
                    RemoteImage(person.photoUrl, null, Modifier.matchParentSize(), contentScale = ContentScale.Crop, alignment = Alignment.TopCenter, onError = { failed = true })
                }
            }
            Box(Modifier.fillMaxWidth().background(FlagRed).heightIn(min = 4.dp))
            Column(Modifier.padding(Spacing.m), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(person.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, textAlign = TextAlign.Center)
                person.detail?.let { FitLine(publishedDate(it), MaterialTheme.typography.bodyMedium, Color(0xFF4A5560)) }
            }
        }
    }
}

/** "2017-11-02" as 02.11.2017. The site enters 1 January where it knows only the year, so only the year is shown then. */
internal fun publishedDate(text: String): String {
    val (year, month, day) = Regex("(\\d{4})-(\\d{2})-(\\d{2})").matchEntire(text.trim())?.destructured ?: return text
    return if (month == "01" && day == "01") year else "$day.$month.$year"
}

// ---------- Galeri ----------

/** Every photo of Kestel in the app by subject, then the site's own album and the videos (K-233). The first part does not wait for the site. */
@Composable
fun GalleryScreen(photos: WebContentViewModel<List<String>>, modifier: Modifier = Modifier) {
    val browser = LocalInAppBrowser.current
    val actions = LocalWebActions.current
    val places = stringResource(Res.string.web_item_kestel_guide)
    val images = photos.state.collectAsStateWithLifecycle().value.content.orEmpty()
    var album by rememberSaveable { mutableStateOf<Album?>(null) }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_gallery)) }
        kestelAlbum(album) { album = it }
        padded("places") { NavyButton(places, onClick = { actions.open(ExternalSites.PLACES, places, null) }, icon = WebIcons.Landscape) }
        if (images.isNotEmpty()) {
            padded("photosTitle") { SectionTitle(stringResource(Res.string.web_gallery_photos)) }
            padded("photo0") { GalleryPhoto(images, 0, Modifier.fillMaxWidth().aspectRatio(1.6f)) }
            images.indices.drop(1).chunked(2).forEach { row ->
                padded("photo${row.first()}") {
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        row.forEach { GalleryPhoto(images, it, Modifier.weight(1f).aspectRatio(if (row.size == 1) 1.6f else 1.2f)) }
                    }
                }
            }
        }
        padded("videosTitle") { SectionTitle(stringResource(Res.string.web_gallery_videos)) }
        videoCards(KestelVideos.ALL)
        padded("channel") { NavyButton(stringResource(Res.string.web_gallery_all_videos), onClick = { browser.open(ExternalSites.YOUTUBE) }, icon = WebIcons.OpenInNew) }
    }
}

@Composable
private fun GalleryPhoto(images: List<String>, index: Int, modifier: Modifier) =
    EnlargeableImage(images, index, modifier.clip(RoundedCornerShape(14.dp))) { NewsPhoto(images[index], Modifier.fillMaxSize()) }

/** A video with its picture; YouTube plays it. The picture comes from YouTube's picture server, which sets no cookies. */
internal fun LazyListScope.videoCards(videos: List<VideoItem>) = videos.forEachIndexed { i, video ->
    padded("video$i") {
        val browser = LocalInAppBrowser.current
        WebCard(onClick = { browser.open(video.watchUrl) }, padding = PaddingValues(0.dp)) {
            Box(Modifier.fillMaxWidth().aspectRatio(16f / 9f).background(KestelWebColors.Main), contentAlignment = Alignment.Center) {
                // Not every video has the large picture; the small one always exists.
                var tried by remember(video.videoId) { mutableIntStateOf(0) }
                video.pictures.getOrNull(tried)?.let { RemoteImage(it, null, Modifier.matchParentSize(), onError = { tried++ }) }
                Box(Modifier.size(64.dp).background(Color(0xE6C4161C), CircleShape), contentAlignment = Alignment.Center) {
                    Icon(WebIcons.Play, null, tint = Color.White, modifier = Modifier.size(38.dp))
                }
                video.length?.let {
                    Text(
                        it, style = MaterialTheme.typography.labelMedium, color = Color.White,
                        modifier = Modifier.align(Alignment.BottomEnd).padding(Spacing.s).background(Color(0xCC000000), RoundedCornerShape(6.dp)).padding(horizontal = 8.dp, vertical = 3.dp),
                    )
                }
            }
            Column(Modifier.padding(Spacing.l)) {
                Text(video.title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                Text(stringResource(Res.string.web_video_opens), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560))
            }
        }
    }
}

// ---------- Müdürlük ----------

/**
 * Under a director's name. The site publishes no number or e-mail of a directorate's own, so the municipality's are
 * offered and said to be that; one the site adds later shows with the name ([PagePerson.detail]) by itself.
 */
@Composable
internal fun DirectorateContact(ownPublished: Boolean) {
    val uri = LocalUriHandler.current
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Text(stringResource(Res.string.web_director_contact), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Main, modifier = Modifier.semantics { heading() })
            if (!ownPublished) Text(stringResource(Res.string.web_director_none), style = MaterialTheme.typography.bodyMedium, color = Color(0xFF4A5560))
            NavyButton(stringResource(Res.string.lf_call, KestelContact.PHONE), onClick = { runCatching { uri.openUri(ExternalLinks.tel(KestelContact.PHONE)) } }, icon = WebIcons.Call, oneLine = true)
            NavyButton(KestelContact.EMAIL, onClick = { runCatching { uri.openUri("mailto:" + KestelContact.EMAIL) } }, icon = WebIcons.Mail, container = Color(0xFF0B6B5C))
        }
    }
}
