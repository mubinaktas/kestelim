package app.kestelim.web.ui

import android.net.Uri
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext

@Composable
internal actual fun rememberPageOpener(toolbarColor: Color): (url: String) -> Boolean {
    val context = LocalContext.current
    return remember(context, toolbarColor) {
        { url ->
            val colors = CustomTabColorSchemeParams.Builder().setToolbarColor(toolbarColor.toArgb()).build()
            val intent = CustomTabsIntent.Builder()
                .setDefaultColorSchemeParams(colors)
                .setShowTitle(true)
                .build()
            runCatching { intent.launchUrl(context, Uri.parse(url)) }.isSuccess
        }
    }
}
