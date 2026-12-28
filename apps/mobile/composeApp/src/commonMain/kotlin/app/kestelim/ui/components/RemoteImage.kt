package app.kestelim.ui.components

import app.kestelim.resources.Res
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import coil3.compose.AsyncImage
import coil3.compose.LocalPlatformContext
import coil3.request.CachePolicy
import coil3.request.ImageRequest
import coil3.request.maxBitmapSize
import coil3.size.Size

/** Addresses that start so are pictures that come with the app, in composeResources/files. */
const val BUNDLED_IMAGES = "places/"

/**
 * A photo from the network (K-137). [description] is read by TalkBack / VoiceOver; pass null only for a
 * decorative image whose meaning is already in nearby text. [diskCache] = false for personal photos
 * (lost-and-found, short-lived signed URLs): kept in memory while the screen is open, never written to disk.
 * [fullSize] keeps every pixel of the file for a picture the user enlarges; otherwise it is read at the drawn size.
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
    fullSize: Boolean = false,
    onError: () -> Unit = {},
    onSuccess: () -> Unit = {},
) {
    val context = LocalPlatformContext.current
    val policy = if (diskCache) CachePolicy.ENABLED else CachePolicy.DISABLED
    AsyncImage(
        model = ImageRequest.Builder(context)
            .data(if (url.startsWith(BUNDLED_IMAGES)) Res.getUri("files/$url") else url)
            .diskCachePolicy(policy)
            // A camera's 48-megapixel file takes 190 MB when opened and closes the app on a small phone (K-266).
            .apply { if (fullSize) size(Size.ORIGINAL).maxBitmapSize(Size(3072, 3072)) }
            .build(),
        contentDescription = description,
        modifier = modifier,
        contentScale = contentScale,
        alignment = alignment,
        onError = { onError() },
        onSuccess = { onSuccess() },
    )
}
