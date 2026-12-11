package app.kestelim.core.photo

import android.content.ActivityNotFoundException
import android.content.ContentResolver
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.FileProvider
import java.io.ByteArrayOutputStream
import java.io.File
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * The open picker survives an Activity re-creation (rotation, dark mode) because it lives in the
 * process, not in the composition; the new launcher's callback completes the same request.
 */
private object PendingPick {
    var gallery: CompletableDeferred<List<Uri>>? = null
    var camera: CompletableDeferred<Boolean>? = null
}

@Composable
actual fun rememberPhotoPicker(): PhotoPicker {
    val context = LocalContext.current.applicationContext
    val single = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        PendingPick.gallery?.complete(listOfNotNull(uri))
        PendingPick.gallery = null
    }
    val multiple = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(PhotoRules.MAX_PHOTOS)) { uris ->
        PendingPick.gallery?.complete(uris)
        PendingPick.gallery = null
    }
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { saved ->
        PendingPick.camera?.complete(saved)
        PendingPick.camera = null
    }
    return remember(context, single, multiple, camera) {
        AndroidPhotoPicker(
            context = context,
            launchGallery = { max ->
                val request = PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                if (max <= 1) single.launch(request) else multiple.launch(request)
            },
            launchCamera = { uri -> camera.launch(uri) },
        )
    }
}

/**
 * Gallery: the system Photo Picker, which needs no storage permission (backported to API 24 by
 * Google Play services; older devices get the document picker).
 * Camera: the phone's camera app writes into our cache through a FileProvider; the app declares no
 * CAMERA permission, so none is asked (K-068).
 */
private class AndroidPhotoPicker(
    private val context: Context,
    private val launchGallery: (Int) -> Unit,
    private val launchCamera: (Uri) -> Unit,
) : PhotoPicker {

    override suspend fun pickFromGallery(maxCount: Int): PhotoPickResult {
        val answer = CompletableDeferred<List<Uri>>()
        PendingPick.gallery = answer
        try {
            launchGallery(maxCount)
        } catch (e: ActivityNotFoundException) {
            PendingPick.gallery = null
            return PhotoPickResult.Unavailable
        }
        val uris = answer.await()
        if (uris.isEmpty()) return PhotoPickResult.Cancelled
        val encoded = withContext(Dispatchers.IO) { uris.map { AndroidPhotoEncoder.encode(context.contentResolver, it) } }
        return PhotoPickResult.Picked(encoded.filterNotNull(), failed = encoded.count { it == null })
    }

    override suspend fun takePhoto(): PhotoPickResult {
        if (!context.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) return PhotoPickResult.Unavailable
        val file = withContext(Dispatchers.IO) {
            File(context.cacheDir, "camera").apply { mkdirs() }.let { File(it, "shot.jpg").apply { delete() } }
        }
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.photos", file)
        val answer = CompletableDeferred<Boolean>()
        PendingPick.camera = answer
        try {
            launchCamera(uri)
        } catch (e: ActivityNotFoundException) {
            PendingPick.camera = null
            return PhotoPickResult.Unavailable
        }
        val saved = answer.await()
        return withContext(Dispatchers.IO) {
            try {
                if (!saved || file.length() == 0L) return@withContext PhotoPickResult.Cancelled
                val bytes = AndroidPhotoEncoder.encode(context.contentResolver, Uri.fromFile(file))
                if (bytes == null) PhotoPickResult.Picked(emptyList(), failed = 1) else PhotoPickResult.Picked(listOf(bytes))
            } finally {
                file.delete() // the full-size original (with GPS EXIF) never stays on disk
            }
        }
    }
}

/** Decode subsampled, rotate upright, shrink to [PhotoRules.MAX_EDGE_PX], re-encode as JPEG without EXIF. */
internal object AndroidPhotoEncoder {

    fun encode(resolver: ContentResolver, uri: Uri): ByteArray? = try {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
            null
        } else {
            val options = BitmapFactory.Options().apply { inSampleSize = PhotoRules.sampleSize(bounds.outWidth, bounds.outHeight) }
            val decoded = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
            decoded?.let { bitmap ->
                val orientation = readOrientation(resolver, uri)
                val upright = scaleAndOrient(bitmap, orientation)
                if (upright !== bitmap) bitmap.recycle()
                val jpeg = compress(upright)
                upright.recycle()
                JpegMetadata.strip(jpeg)
            }
        }
    } catch (e: Exception) {
        null
    } catch (e: OutOfMemoryError) {
        null // a huge panorama on a 2 GB phone: that one photo is left out, the app keeps running
    }

    private fun readOrientation(resolver: ContentResolver, uri: Uri): Int = try {
        resolver.openInputStream(uri)?.use { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL) }
            ?: ExifInterface.ORIENTATION_NORMAL
    } catch (e: Exception) {
        ExifInterface.ORIENTATION_NORMAL // PNG/WebP without EXIF
    }

    private fun scaleAndOrient(bitmap: Bitmap, orientation: Int): Bitmap {
        val (w, h) = PhotoRules.fitWithin(bitmap.width, bitmap.height)
        val matrix = Matrix().apply {
            postScale(w.toFloat() / bitmap.width, h.toFloat() / bitmap.height)
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> postRotate(90f)
                ExifInterface.ORIENTATION_ROTATE_180 -> postRotate(180f)
                ExifInterface.ORIENTATION_ROTATE_270 -> postRotate(270f)
                ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> postScale(-1f, 1f)
                ExifInterface.ORIENTATION_FLIP_VERTICAL -> postScale(1f, -1f)
                ExifInterface.ORIENTATION_TRANSPOSE -> {
                    postRotate(90f)
                    postScale(-1f, 1f)
                }
                ExifInterface.ORIENTATION_TRANSVERSE -> {
                    postRotate(-90f)
                    postScale(-1f, 1f)
                }
            }
        }
        if (matrix.isIdentity) return bitmap
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    }

    /** Bitmap.compress writes no EXIF; the quality steps keep each photo near [PhotoRules.TARGET_BYTES]. */
    private fun compress(bitmap: Bitmap): ByteArray {
        var last = ByteArray(0)
        for (quality in PhotoRules.QUALITY_STEPS) {
            last = ByteArrayOutputStream().use { out ->
                bitmap.compress(Bitmap.CompressFormat.JPEG, quality, out)
                out.toByteArray()
            }
            if (last.size <= PhotoRules.TARGET_BYTES) break
        }
        return last
    }
}
