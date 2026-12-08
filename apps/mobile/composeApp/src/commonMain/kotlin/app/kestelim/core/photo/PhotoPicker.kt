package app.kestelim.core.photo

import androidx.compose.runtime.Composable

sealed interface PhotoPickResult {
    /** Ready-to-send JPEGs: resized, re-encoded and without metadata. [failed] could not be read. */
    data class Picked(val photos: List<ByteArray>, val failed: Int = 0) : PhotoPickResult

    data object Cancelled : PhotoPickResult

    /** Camera permission refused: the gallery still works. */
    data object Denied : PhotoPickResult

    /** No camera on this device. */
    data object Unavailable : PhotoPickResult
}

/**
 * Gallery and camera, asked for only when the user taps the button (K-068).
 * Android: system Photo Picker (no storage permission) and the camera app (no CAMERA permission).
 * iOS: PHPicker (no photo library permission) and the camera (NSCameraUsageDescription).
 * Implementations return JPEGs resized with [PhotoRules] and re-encoded without EXIF.
 */
interface PhotoPicker {
    suspend fun pickFromGallery(maxCount: Int): PhotoPickResult
    suspend fun takePhoto(): PhotoPickResult
}

@Composable
expect fun rememberPhotoPicker(): PhotoPicker
