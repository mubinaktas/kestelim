package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

/** The JVM target only runs tests (K-095): the buttons are drawn, nothing opens. */
@Composable
internal actual fun rememberReportFiles(): ReportFiles = remember { object : ReportFiles by NoReportFiles({ false }) { override val canAttach = true } }
