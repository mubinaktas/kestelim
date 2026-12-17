package app.kestelim.feature.home

import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.collectIsDraggedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.gallery_credit
import app.kestelim.resources.gallery_pause
import app.kestelim.resources.gallery_play
import app.kestelim.resources.gallery_position
import app.kestelim.resources.home_hero_caption
import app.kestelim.resources.home_hero_title
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.HeroBottom
import app.kestelim.ui.theme.HeroTop
import app.kestelim.ui.theme.OnHero
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** Slow slideshow (CLAUDE.md §7: "yavaş geçişli galeri"). */
internal const val GALLERY_INTERVAL_MS = 8_000L
private const val GALLERY_TRANSITION_MS = 1_200

private val HeroMinHeight = 220.dp

/**
 * Landscape gallery on the home screen (CLAUDE.md §6.2, §7; K-137). Each photo carries its title, place and
 * photographer as a caption. Moves on its own every 8 s; a pause button stops it (WCAG 2.2.2) and a swipe
 * stops it while the finger is down. Without photos (CDN not configured, no network and nothing cached) the
 * plain gradient hero is shown; a photo that fails to load falls back to the same gradient behind its caption.
 */
@Composable
fun HeroGallery(photos: List<GalleryPhoto>, modifier: Modifier = Modifier) {
    if (photos.isEmpty()) {
        HeroPlaceholder(modifier)
        return
    }
    val pagerState = rememberPagerState { photos.size }
    var playing by rememberSaveable { mutableStateOf(true) }
    val dragged by pagerState.interactionSource.collectIsDraggedAsState()
    LaunchedEffect(playing, dragged, photos.size) {
        if (!playing || dragged || photos.size < 2) return@LaunchedEffect
        while (true) {
            delay(GALLERY_INTERVAL_MS)
            val next = (pagerState.currentPage + 1) % photos.size
            pagerState.animateScrollToPage(next, animationSpec = tween(GALLERY_TRANSITION_MS))
        }
    }
    Box(modifier = modifier.fillMaxWidth().background(heroGradient)) {
        HorizontalPager(state = pagerState, modifier = Modifier.fillMaxWidth()) { page ->
            val photo = photos[page]
            Box(modifier = Modifier.fillMaxWidth().heightIn(min = HeroMinHeight), contentAlignment = Alignment.BottomStart) {
                RemoteImage(
                    url = photo.url,
                    description = listOfNotNull(photo.title, photo.locationName).joinToString(", "),
                    modifier = Modifier.matchParentSize(),
                )
                // Dark scrim under the caption: white text stays readable on any photo.
                Box(Modifier.matchParentSize().background(captionScrim))
                Column(modifier = Modifier.padding(start = Spacing.xl, end = Spacing.xl, bottom = Spacing.l, top = Spacing.xxl)) {
                    Text(
                        text = photo.title,
                        style = MaterialTheme.typography.headlineSmall,
                        color = OnHero,
                        modifier = Modifier.semantics { heading() },
                    )
                    val credit = stringResource(Res.string.gallery_credit, photo.photographer)
                    Text(
                        text = listOfNotNull(photo.locationName, credit).joinToString(" · "),
                        style = MaterialTheme.typography.bodyMedium,
                        color = OnHero,
                    )
                    if (photos.size > 1) {
                        Text(
                            text = stringResource(Res.string.gallery_position, page + 1, photos.size),
                            style = MaterialTheme.typography.bodySmall,
                            color = OnHero,
                        )
                    }
                }
            }
        }
        if (photos.size > 1) {
            FilledTonalIconButton(
                onClick = { playing = !playing },
                modifier = Modifier.align(Alignment.TopEnd).padding(Spacing.s).size(Sizes.minTouchTarget),
            ) {
                Icon(
                    imageVector = if (playing) PauseIcon else Icons.Filled.PlayArrow,
                    contentDescription = stringResource(if (playing) Res.string.gallery_pause else Res.string.gallery_play),
                )
            }
        }
    }
}

@Composable
private fun HeroPlaceholder(modifier: Modifier = Modifier) {
    // Fixed dark colours in both themes: the text on the hero is always white (≥ 4.5:1).
    Box(
        modifier = modifier.fillMaxWidth().heightIn(min = HeroMinHeight).background(heroGradient),
        contentAlignment = Alignment.BottomStart,
    ) {
        Column(modifier = Modifier.padding(Spacing.xl)) {
            Text(
                text = stringResource(Res.string.home_hero_title),
                style = MaterialTheme.typography.headlineMedium,
                color = OnHero,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                text = stringResource(Res.string.home_hero_caption),
                style = MaterialTheme.typography.bodyMedium,
                color = OnHero,
            )
        }
    }
}

private val heroGradient = Brush.verticalGradient(listOf(HeroTop, HeroBottom))

/** Transparent at the top, ~85 % of the dark hero colour behind the caption. */
private val captionScrim = Brush.verticalGradient(
    0.35f to Color.Transparent,
    1f to HeroBottom.copy(alpha = 0.85f),
)

/** Material "pause" (two bars); the core icon set has no pause icon and the extended set is large. */
private val PauseIcon: ImageVector = ImageVector.Builder(
    name = "Pause",
    defaultWidth = 24.dp,
    defaultHeight = 24.dp,
    viewportWidth = 24f,
    viewportHeight = 24f,
).apply {
    path(fill = SolidColor(Color.Black)) {
        moveTo(6f, 19f); horizontalLineTo(10f); verticalLineTo(5f); horizontalLineTo(6f); close()
        moveTo(14f, 5f); verticalLineTo(19f); horizontalLineTo(18f); verticalLineTo(5f); close()
    }
}.build()
