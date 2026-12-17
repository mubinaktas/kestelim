package app.kestelim.feature.lostfound

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import app.kestelim.data.lostfound.LostFoundPhotoDto
import app.kestelim.resources.Res
import app.kestelim.resources.lf_photo_close
import app.kestelim.resources.lf_photo_failed
import app.kestelim.resources.lf_photo_full
import app.kestelim.resources.lf_photo_open_browser
import app.kestelim.resources.lf_photo_thumb
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

private val ThumbSize = 104.dp

/**
 * Lost-and-found photos in the app (K-137, replaces K-134's "open in browser" links). Thumbnails (the server's
 * small image when it has one); a tap opens the photo full screen. Personal photos behind short-lived signed
 * URLs: memory cache only, never written to disk.
 */
@Composable
fun LostFoundPhotoStrip(photos: List<LostFoundPhotoDto>, modifier: Modifier = Modifier) {
    val shown = photos.filter { it.url != null }
    if (shown.isEmpty()) return
    var open by remember { mutableStateOf<Int?>(null) }
    Row(
        modifier = modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        shown.forEachIndexed { i, photo ->
            val label = stringResource(Res.string.lf_photo_thumb, i + 1)
            Box(
                modifier = Modifier
                    .size(ThumbSize)
                    .clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .clickable(role = Role.Button) { open = i }
                    .semantics { contentDescription = label },
                contentAlignment = Alignment.Center,
            ) {
                // Visible while loading and when the image fails; the full-screen view offers the browser.
                Icon(Icons.Filled.Search, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                RemoteImage(
                    url = photo.thumbUrl ?: photo.url!!,
                    description = null,
                    modifier = Modifier.matchParentSize(),
                    diskCache = false,
                )
            }
        }
    }
    open?.let { index ->
        PhotoViewer(index = index, url = shown[index].url!!, onClose = { open = null })
    }
}

@Composable
private fun PhotoViewer(index: Int, url: String, onClose: () -> Unit) {
    val uriHandler = LocalUriHandler.current
    var failed by remember(url) { mutableStateOf(false) }
    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(modifier = Modifier.fillMaxSize(), color = Color.Black) {
            Box(Modifier.fillMaxSize()) {
                RemoteImage(
                    url = url,
                    description = stringResource(Res.string.lf_photo_full, index + 1),
                    modifier = Modifier.fillMaxSize(),
                    contentScale = ContentScale.Fit,
                    diskCache = false,
                    onError = { failed = true },
                    onSuccess = { failed = false },
                )
                if (failed) {
                    Surface(modifier = Modifier.align(Alignment.Center).padding(Spacing.l), shape = RoundedCornerShape(12.dp)) {
                        Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                            Text(stringResource(Res.string.lf_photo_failed), style = MaterialTheme.typography.bodyLarge)
                            SecondaryButton(
                                stringResource(Res.string.lf_photo_open_browser),
                                { runCatching { uriHandler.openUri(url) } },
                                Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }
                FilledTonalIconButton(
                    onClick = onClose,
                    modifier = Modifier.align(Alignment.TopEnd).padding(Spacing.l).size(Sizes.minTouchTarget),
                ) {
                    Icon(Icons.Filled.Close, contentDescription = stringResource(Res.string.lf_photo_close))
                }
            }
        }
    }
}
