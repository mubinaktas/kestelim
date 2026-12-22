package app.kestelim.web.ui

import androidx.compose.runtime.Composable

/** The JVM target only runs tests (K-095): nothing to share with. */
@Composable
internal actual fun rememberSharer(): (title: String, url: String) -> Unit = { _, _ -> }
