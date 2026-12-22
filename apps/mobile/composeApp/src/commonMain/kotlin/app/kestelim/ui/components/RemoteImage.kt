package app.kestelim.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import coil3.compose.AsyncImage
import coil3.compose.LocalPlatformContext
import coil3.request.CachePolicy
import coil3.request.ImageRequest

/**
 * A photo from the network (K-137). [description] is read by TalkBack / VoiceOver; pass null only for a
 * decorative image whose meaning is already in nearby text. [diskCache] = false for personal photos
 * (lost-and-found, short-lived signed URLs): kept in memory while the screen is open, never written to disk.
 * Whatever is drawn behind it (placeholder colour, icon) shows while loading and when loading fails.
 */
@Composable
fun RemoteImage(
    url: String,
    description: String?,
    modifier: Modifier = Modifier,
    contentScale: ContentScale = ContentScale.Crop,
    alignment: Alignment = Alignment.Center,
    diskCache: Boolean = true,
    onError: () -> Unit = {},
    onSuccess: () -> Unit = {},
) {
    val context = LocalPlatformContext.current
    val policy = if (diskCache) CachePolicy.ENABLED else CachePolicy.DISABLED
    AsyncImage(
        model = ImageRequest.Builder(context)
            .data(url)
            .diskCachePolicy(policy)
            .build(),
        contentDescription = description,
        modifier = modifier,
        contentScale = contentScale,
        alignment = alignment,
        onError = { onError() },
        onSuccess = { onSuccess() },
    )
}
