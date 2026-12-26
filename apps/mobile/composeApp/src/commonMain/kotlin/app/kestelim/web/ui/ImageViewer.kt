package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculateCentroid
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.toSize
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import app.kestelim.resources.Res
import app.kestelim.resources.web_image_close
import app.kestelim.resources.web_image_enlarge
import app.kestelim.resources.web_image_failed
import app.kestelim.resources.web_image_next
import app.kestelim.resources.web_image_number
import app.kestelim.resources.web_image_previous
import app.kestelim.resources.web_image_zoom_in
import app.kestelim.resources.web_image_zoom_out
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.stringResource

/*
 * Pictures of a page open full screen, as on the site (K-194): announcements are often scanned papers that can only
 * be read enlarged. Everything a gesture does also has a button.
 */

/** Makes [content] a button that opens picture [index] of [images]. */
@Composable
internal fun EnlargeableImage(images: List<String>, index: Int, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    var open by rememberSaveable(images[index]) { mutableStateOf(false) }
    val label = stringResource(Res.string.web_image_number, "${index + 1}", "${images.size}")
    Box(
        modifier
            .clickable(role = Role.Button, onClickLabel = stringResource(Res.string.web_image_enlarge)) { open = true }
            .semantics { contentDescription = label },
    ) { content() }
    if (open) {
        Dialog(onDismissRequest = { open = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
            ImageViewer(images, index, onClose = { open = false })
        }
    }
}

/** How far the current picture is enlarged and moved; [size] is the space it is shown in. */
internal class ZoomState(private val max: Float = MAX) {
    var scale by mutableFloatStateOf(1f)
        private set
    var offset by mutableStateOf(Offset.Zero)
        private set
    val zoomed: Boolean get() = scale > 1f

    /** Scales around [centroid], so the point between the fingers stays under them, and never leaves the picture. */
    fun transform(size: Size, centroid: Offset, pan: Offset, zoom: Float) {
        val next = (scale * zoom).coerceIn(1f, max)
        val fromCenter = centroid - Offset(size.width / 2, size.height / 2)
        val moved = (offset - fromCenter) * (next / scale) + fromCenter + pan
        val limit = Offset(size.width, size.height) * ((next - 1f) / 2)
        scale = next
        offset = if (next == 1f) Offset.Zero else Offset(moved.x.coerceIn(-limit.x, limit.x), moved.y.coerceIn(-limit.y, limit.y))
    }

    fun toggle(size: Size = Size.Zero, at: Offset = Offset.Zero) = if (zoomed) reset() else transform(size, at, Offset.Zero, STEP)

    /** Puts [at], a point of the whole picture on a canvas of [size], into the middle at [scale]. */
    fun show(size: Size, at: Offset, scale: Float) {
        reset()
        transform(size, at, Offset(size.width / 2, size.height / 2) - at, scale)
    }

    fun reset() {
        scale = 1f
        offset = Offset.Zero
    }

    private companion object {
        const val MAX = 5f
        const val STEP = 2.5f
    }
}

@Composable
internal fun ImageViewer(images: List<String>, start: Int, onClose: () -> Unit) {
    val pager = rememberPagerState(initialPage = start) { images.size }
    val scope = rememberCoroutineScope()
    val zoom = remember { ZoomState() }
    LaunchedEffect(pager.currentPage) { zoom.reset() }
    fun turn(by: Int) = scope.launch { pager.animateScrollToPage(pager.currentPage + by) }

    Box(Modifier.fillMaxSize().background(Color.Black)) {
        // An enlarged picture is moved by the finger; only one shown whole turns the page.
        HorizontalPager(pager, userScrollEnabled = !zoom.zoomed, modifier = Modifier.fillMaxSize()) { page ->
            Picture(images[page], stringResource(Res.string.web_image_number, "${page + 1}", "${images.size}"), zoom.takeIf { page == pager.currentPage })
        }
        Row(
            Modifier.align(Alignment.TopCenter).fillMaxWidth().windowInsetsPadding(WindowInsets.safeDrawing).padding(Spacing.m),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            Box(Modifier.weight(1f)) {
                if (images.size > 1) {
                    Text(
                        "${pager.currentPage + 1} / ${images.size}",
                        style = MaterialTheme.typography.titleMedium,
                        color = Color.White,
                        modifier = Modifier.background(Control, RoundedCornerShape(10.dp)).padding(horizontal = Spacing.m, vertical = Spacing.s).semantics { liveRegion = LiveRegionMode.Polite },
                    )
                }
            }
            RoundAction(
                if (zoom.zoomed) WebIcons.ZoomOut else WebIcons.ZoomIn,
                stringResource(if (zoom.zoomed) Res.string.web_image_zoom_out else Res.string.web_image_zoom_in),
                onClick = { zoom.toggle() },
                container = Control,
            )
            RoundAction(WebIcons.Clear, stringResource(Res.string.web_image_close), onClose, container = Control)
        }
        if (images.size > 1) {
            Row(
                Modifier.align(Alignment.BottomCenter).fillMaxWidth().windowInsetsPadding(WindowInsets.safeDrawing).padding(Spacing.m),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Box { if (pager.currentPage > 0) RoundAction(WebIcons.Chevron, stringResource(Res.string.web_image_previous), { turn(-1) }, Modifier.rotate(180f), Control) }
                Box { if (pager.currentPage < images.lastIndex) RoundAction(WebIcons.Chevron, stringResource(Res.string.web_image_next), { turn(1) }, container = Control) }
            }
        }
    }
}

/** [zoom] is null for the neighbours that only show while the page is being turned. */
@Composable
private fun Picture(url: String, description: String, zoom: ZoomState?) {
    var failed by remember(url) { mutableStateOf(false) }
    val gestures = if (zoom == null) {
        Modifier
    } else {
        Modifier
            .pointerInput(zoom) { detectTapGestures(onDoubleTap = { zoom.toggle(size.toSize(), it) }) }
            .pointerInput(zoom) {
                awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false)
                    do {
                        val event = awaitPointerEvent()
                        if (event.changes.count { it.pressed } > 1 || zoom.zoomed) {
                            val centroid = event.calculateCentroid(useCurrent = false)
                            if (centroid.isSpecified) zoom.transform(size.toSize(), centroid, event.calculatePan(), event.calculateZoom())
                            event.changes.forEach { if (it.positionChanged()) it.consume() }
                        }
                    } while (event.changes.any { it.pressed })
                }
            }
    }
    Box(Modifier.fillMaxSize().clipToBounds().then(gestures), contentAlignment = Alignment.Center) {
        if (failed) {
            Text(stringResource(Res.string.web_image_failed), color = Color.White, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center, modifier = Modifier.padding(Spacing.xl))
        } else {
            RemoteImage(
                url,
                description,
                contentScale = ContentScale.Fit,
                fullSize = true,
                onError = { failed = true },
                modifier = Modifier.fillMaxSize().graphicsLayer {
                    scaleX = zoom?.scale ?: 1f
                    scaleY = zoom?.scale ?: 1f
                    translationX = zoom?.offset?.x ?: 0f
                    translationY = zoom?.offset?.y ?: 0f
                },
            )
        }
    }
}

/** Dark enough for white icons on any photo. */
private val Control = Color(0xCC1B2732)
