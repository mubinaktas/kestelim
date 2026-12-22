package app.kestelim.web.ui

import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext

@Composable
internal actual fun rememberSharer(): (title: String, url: String) -> Unit {
    val context = LocalContext.current
    return remember(context) {
        { title, url ->
            val send = Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_SUBJECT, title)
                .putExtra(Intent.EXTRA_TEXT, "$title\n$url")
            runCatching { context.startActivity(Intent.createChooser(send, null)) }
            Unit
        }
    }
}
