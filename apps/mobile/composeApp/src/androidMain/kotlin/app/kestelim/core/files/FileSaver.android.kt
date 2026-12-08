package app.kestelim.core.files

import android.content.ActivityNotFoundException
import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Survives an Activity re-creation while the system "save as" screen is open. */
private object PendingSave {
    var answer: CompletableDeferred<Uri?>? = null
}

/**
 * System "save as" (ACTION_CREATE_DOCUMENT): the user picks Downloads, Drive, etc. The app needs
 * no storage permission and never sees other files (K-090).
 */
@Composable
actual fun rememberFileSaver(): FileSaver {
    val context = LocalContext.current.applicationContext
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { uri ->
        PendingSave.answer?.complete(uri)
        PendingSave.answer = null
    }
    return remember(context, launcher) {
        FileSaver { name, _, bytes ->
            val answer = CompletableDeferred<Uri?>()
            PendingSave.answer = answer
            try {
                launcher.launch(name)
            } catch (e: ActivityNotFoundException) {
                PendingSave.answer = null
                return@FileSaver SaveResult.FAILED
            }
            val uri = answer.await() ?: return@FileSaver SaveResult.CANCELLED
            write(context, uri, bytes)
        }
    }
}

private suspend fun write(context: Context, uri: Uri, bytes: ByteArray): SaveResult = withContext(Dispatchers.IO) {
    try {
        context.contentResolver.openOutputStream(uri, "wt")?.use { it.write(bytes) } ?: return@withContext SaveResult.FAILED
        SaveResult.SAVED
    } catch (e: Exception) {
        SaveResult.FAILED
    }
}
