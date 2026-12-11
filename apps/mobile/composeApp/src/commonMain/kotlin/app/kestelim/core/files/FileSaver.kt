package app.kestelim.core.files

import androidx.compose.runtime.Composable

enum class SaveResult { SAVED, CANCELLED, FAILED }

/**
 * Lets the user choose where a file goes (Android: system "save as" / Storage Access Framework;
 * iOS: Files export). No storage permission is needed and nothing is shared with other apps
 * unless the user picks one (K-090).
 */
fun interface FileSaver {
    suspend fun save(suggestedName: String, mimeType: String, bytes: ByteArray): SaveResult
}

@Composable
expect fun rememberFileSaver(): FileSaver
