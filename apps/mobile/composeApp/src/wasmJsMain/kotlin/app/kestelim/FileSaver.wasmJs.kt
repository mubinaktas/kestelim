package app.kestelim.core.files

import androidx.compose.runtime.Composable

// Used only by the earlier screens (AppEdition.LEGACY), which the browser version never shows (K-208).
@Composable
actual fun rememberFileSaver(): FileSaver = FileSaver { _, _, _ -> SaveResult.FAILED }
