package app.kestelim.core.photo

import androidx.compose.runtime.Composable

// The JVM target exists only to run the Compose UI accessibility tests (K-095); it is never shipped.
// This actual does nothing, so screens using it can be rendered and audited.
private object NoPhotoPicker : PhotoPicker {
    override suspend fun pickFromGallery(maxCount: Int): PhotoPickResult = PhotoPickResult.Unavailable
    override suspend fun takePhoto(): PhotoPickResult = PhotoPickResult.Unavailable
}

@Composable
actual fun rememberPhotoPicker(): PhotoPicker = NoPhotoPicker
