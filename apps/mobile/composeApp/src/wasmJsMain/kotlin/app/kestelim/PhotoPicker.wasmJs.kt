package app.kestelim.core.photo

import androidx.compose.runtime.Composable

// Used only by the earlier screens (AppEdition.LEGACY), which the browser version never shows (K-208).
private object NoPhotoPicker : PhotoPicker {
    override suspend fun pickFromGallery(maxCount: Int): PhotoPickResult = PhotoPickResult.Unavailable
    override suspend fun takePhoto(): PhotoPickResult = PhotoPickResult.Unavailable
}

@Composable
actual fun rememberPhotoPicker(): PhotoPicker = NoPhotoPicker
