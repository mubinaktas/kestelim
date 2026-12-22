package app.kestelim.web.ui

import androidx.compose.runtime.Composable

/** Opens the phone's own share sheet with a page's title and official address (K-197). */
@Composable
internal expect fun rememberSharer(): (title: String, url: String) -> Unit
