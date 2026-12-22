package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.uikit.LocalUIViewController
import platform.Foundation.NSURL
import platform.SafariServices.SFSafariViewController
import platform.UIKit.UIColor

@Composable
internal actual fun rememberPageOpener(toolbarColor: Color): (url: String) -> Boolean {
    val host = LocalUIViewController.current
    return remember(host, toolbarColor) {
        { url ->
            val address = NSURL.URLWithString(url)
            if (address == null) {
                false
            } else {
                val page = SFSafariViewController(uRL = address)
                page.preferredBarTintColor = UIColor(
                    red = toolbarColor.red.toDouble(),
                    green = toolbarColor.green.toDouble(),
                    blue = toolbarColor.blue.toDouble(),
                    alpha = 1.0,
                )
                page.preferredControlTintColor = UIColor.whiteColor
                host.presentViewController(page, animated = true, completion = null)
                true
            }
        }
    }
}
