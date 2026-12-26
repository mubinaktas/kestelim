package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

/** A browser can fill in a message but not put files into it. */
@Composable
internal actual fun rememberReportFiles(): ReportFiles = remember { NoReportFiles { openMail(it); true } }

private fun openMail(url: String): Unit =
    js("{ const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }")
