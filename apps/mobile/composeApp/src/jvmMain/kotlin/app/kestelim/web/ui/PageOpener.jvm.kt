package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

/** The JVM target only runs tests (K-095): there is no in-app browser, the caller's fallback is used. */
@Composable
internal actual fun rememberPageOpener(toolbarColor: Color): (url: String) -> Boolean = { false }
