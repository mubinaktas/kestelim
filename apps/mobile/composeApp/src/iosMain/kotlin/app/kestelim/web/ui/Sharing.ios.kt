package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.uikit.LocalUIViewController
import platform.Foundation.NSURL
import platform.UIKit.UIActivityViewController
import platform.UIKit.popoverPresentationController

@Composable
internal actual fun rememberSharer(): (title: String, url: String) -> Unit {
    val host = LocalUIViewController.current
    return remember(host) {
        { title, url ->
            val sheet = UIActivityViewController(activityItems = listOfNotNull(title, NSURL.URLWithString(url)), applicationActivities = null)
            // On an iPad the sheet is a popover and must know where it belongs.
            sheet.popoverPresentationController?.sourceView = host.view
            host.presentViewController(sheet, animated = true, completion = null)
        }
    }
}
