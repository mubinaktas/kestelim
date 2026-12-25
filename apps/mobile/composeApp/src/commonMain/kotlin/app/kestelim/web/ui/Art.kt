package app.kestelim.web.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * The line icons of menus and boxes (K-245): Tabler Icons (MIT, docs/LISANSLAR.md), 24 x 24, in the navy of the site
 * with one part in the green of the emblem. The pharmacy sign and the wedding rings are the app's own. [of] gives the
 * icon that goes with a plain [WebIcons] glyph, so a screen names only the glyph; small controls (back, search, tabs)
 * keep the plain one.
 */
object Art {
    private const val NAVY = 0xFF1A3F6A
    private const val GREEN = 0xFF0A7A45
    private const val RED = 0xFFD0202E

    /** The sign of a Turkish pharmacy: a red E in a red frame. */
    val Pharmacy: ImageVector by lazy(LazyThreadSafetyMode.NONE) {
        builder().apply {
            addPath(addPathNodes("M2.5 2.5h19v19h-19z"), fill = SolidColor(Color.White), stroke = SolidColor(Color(RED)), strokeLineWidth = 1.6f, strokeLineJoin = StrokeJoin.Round)
            addPath(addPathNodes("M7.2 6h9.8v3.1h-6v1.5h5.3v2.8H11v1.5h6V18H7.2z"), fill = SolidColor(Color(RED)))
        }.build()
    }
    val Payment: ImageVector by art("M3 8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -8M7 15l.01 0M11 15l2 0", green = "M3 10l18 0")
    val Library: ImageVector by art("M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14M5 8h4M9 16h4M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041M14 9l4 -1M16 16l3.923 -.98", green = "M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14")
    val RequestIcon: ImageVector by art("M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1", green = "M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415M16 5l3 3")
    val Calendar: ImageVector by art("M11.5 21h-5.5a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v6M16 3v4M8 3v4M4 11h16", green = "M15 19l2 2l4 -4")
    val Event: ImageVector by art("M13.192 9h6.616a2 2 0 0 1 1.992 2.183l-.567 6.182a4 4 0 0 1 -3.983 3.635h-1.5a4 4 0 0 1 -3.983 -3.635l-.567 -6.182a2 2 0 0 1 1.992 -2.183M15 13h.01M18 13h.01M15 16.5c1 .667 2 .667 3 0", green = "M8.632 15.982a4.037 4.037 0 0 1 -.382 .018h-1.5a4 4 0 0 1 -3.983 -3.635l-.567 -6.182a2 2 0 0 1 1.992 -2.183h6.616a2 2 0 0 1 2 2M6 8h.01M9 8h.01M6 12c.764 -.51 1.528 -.63 2.291 -.36")
    val Place: ImageVector by art("M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0", green = "M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0")
    val Signpost: ImageVector by art("M12 21v-4M12 13v-4M12 5v-2M10 21h4M8 5v4h11l2 -2l-2 -2l-11 0", green = "M14 13v4h-8l-2 -2l2 -2l8 0")
    val Tender: ImageVector by art("M13 10l7.383 7.418c.823 .82 .823 2.148 0 2.967a2.11 2.11 0 0 1 -2.976 0l-7.407 -7.385M6 9l4 4M13 10l-4 -4M6.793 15.793l-3.586 -3.586a1 1 0 0 1 0 -1.414l2.293 -2.293l.5 .5l3 -3l-.5 -.5l2.293 -2.293a1 1 0 0 1 1.414 0l3.586 3.586a1 1 0 0 1 0 1.414l-2.293 2.293l-.5 -.5l-3 3l.5 .5l-2.293 2.293a1 1 0 0 1 -1.414 0", green = "M3 21h7")
    val Badge: ImageVector by art("M7 12h3v4h-3l0 -4M10 6h-6a1 1 0 0 0 -1 1v12a1 1 0 0 0 1 1h16a1 1 0 0 0 1 -1v-12a1 1 0 0 0 -1 -1h-6M14 16h2M14 12h4", green = "M10 4a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v3a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -3")
    val Building: ImageVector by art("M3 21l18 0M3 10l18 0M5 6l7 -3l7 3M4 10l0 11M20 10l0 11", green = "M8 14l0 3M12 14l0 3M16 14l0 3")
    val Mukhtar: ImageVector by art("M19.258 10.258l-7.258 -7.258l-9 9h2v7a2 2 0 0 0 2 2h4M9 21v-6a2 2 0 0 1 2 -2h1.5", green = "M17.8 20.817l-2.172 1.138a.392 .392 0 0 1 -.568 -.41l.415 -2.411l-1.757 -1.707a.389 .389 0 0 1 .217 -.665l2.428 -.352l1.086 -2.193a.392 .392 0 0 1 .702 0l1.086 2.193l2.428 .352a.39 .39 0 0 1 .217 .665l-1.757 1.707l.414 2.41a.39 .39 0 0 1 -.567 .411l-2.172 -1.138")
    val Groups: ImageVector by art("M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0M17 10h2a2 2 0 0 1 2 2v1M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0M3 13v-1a2 2 0 0 1 2 -2h2", green = "M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1")
    val Person: ImageVector by art("M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2")
    val Construction: ImageVector by art("M6 21h6M9 21v-18l-6 6h18M9 3l10 6", green = "M17 9v4a2 2 0 1 1 -2 2")
    val Map: ImageVector by art("M12 18.5l-3 -1.5l-6 3v-13l6 -3l6 3l6 -3v7.5M9 4v13M15 7v5.5", green = "M21.121 20.121a3 3 0 1 0 -4.242 0c.418 .419 1.125 1.045 2.121 1.879c1.051 -.89 1.759 -1.516 2.121 -1.879M19 18v.01")
    val Landscape: ImageVector by art("M3 20h18l-6.921 -14.612a2.3 2.3 0 0 0 -4.158 0l-6.921 14.612", green = "M7.5 11l2 2.5l2.5 -2.5l2 3l2.5 -2")
    val Photos: ImageVector by art("M15 8h.01M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12", green = "M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3")
    val Handshake: ImageVector by art("M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572", green = "M12 6l-3.293 3.293a1 1 0 0 0 0 1.414l.543 .543c.69 .69 1.81 .69 2.5 0l1 -1a3.182 3.182 0 0 1 4.5 0l2.25 2.25M12.5 15.5l2 2M15 13l2 2")
    val Flag: ImageVector by art("M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9", green = "M5 21v-7")
    val Pets: ImageVector by art("M20.188 8.082a1.039 1.039 0 0 0 -.406 -.082h-.015c-.735 .012 -1.56 .75 -1.993 1.866c-.519 1.335 -.28 2.7 .538 3.052c.129 .055 .267 .082 .406 .082c.739 0 1.575 -.742 2.011 -1.866c.516 -1.335 .273 -2.7 -.54 -3.052l-.001 0M9.474 9c.055 0 .109 0 .163 -.011c.944 -.128 1.533 -1.346 1.32 -2.722c-.203 -1.297 -1.047 -2.267 -1.932 -2.267c-.055 0 -.109 0 -.163 .011c-.944 .128 -1.533 1.346 -1.32 2.722c.204 1.293 1.048 2.267 1.933 2.267M16.456 6.733c.214 -1.376 -.375 -2.594 -1.32 -2.722a1.164 1.164 0 0 0 -.162 -.011c-.885 0 -1.728 .97 -1.93 2.267c-.214 1.376 .375 2.594 1.32 2.722c.054 .007 .108 .011 .162 .011c.885 0 1.73 -.974 1.93 -2.267M5.69 12.918c.816 -.352 1.054 -1.719 .536 -3.052c-.436 -1.124 -1.271 -1.866 -2.009 -1.866c-.14 0 -.277 .027 -.407 .082c-.816 .352 -1.054 1.719 -.536 3.052c.436 1.124 1.271 1.866 2.009 1.866c.14 0 .277 -.027 .407 -.082", green = "M14.7 13.5c-1.1 -2 -1.441 -2.5 -2.7 -2.5c-1.259 0 -1.736 .755 -2.836 2.747c-.942 1.703 -2.846 1.845 -3.321 3.291c-.097 .265 -.145 .677 -.143 .962c0 1.176 .787 2 1.8 2c1.259 0 3 -1 4.5 -1s3.241 1 4.5 1c1.013 0 1.8 -.823 1.8 -2c0 -.285 -.049 -.697 -.146 -.962c-.475 -1.451 -2.512 -1.835 -3.454 -3.538")
    val Work: ImageVector by art("M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -9M12 12l0 .01M3 13a20 20 0 0 0 18 0", green = "M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2")
    val Bus: ImageVector by art("M4 17h-2v-11a1 1 0 0 1 1 -1h14a5 7 0 0 1 5 7v5h-2m-4 0h-8M16 5l1.5 7l4.5 0M2 10l15 0M7 5l0 5M12 5l0 5", green = "M4 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M16 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0")
    val Ticket: ImageVector by art("M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-3a2 2 0 0 0 0 -4v-3a2 2 0 0 1 2 -2", green = "M15 5l0 2M15 11l0 2M15 17l0 2")
    val Police: ImageVector by art("M11.143 20.743a12 12 0 0 1 -7.643 -14.743a12 12 0 0 0 8.5 -3a12 12 0 0 0 8.5 3c.504 1.716 .614 3.505 .343 5.237", green = "M17.8 20.817l-2.172 1.138a.392 .392 0 0 1 -.568 -.41l.415 -2.411l-1.757 -1.707a.389 .389 0 0 1 .217 -.665l2.428 -.352l1.086 -2.193a.392 .392 0 0 1 .702 0l1.086 2.193l2.428 .352a.39 .39 0 0 1 .217 .665l-1.757 1.707l.414 2.41a.39 .39 0 0 1 -.567 .411l-2.172 -1.138")
    val Shield: ImageVector by art("M11.46 20.846a12 12 0 0 1 -7.96 -14.846a12 12 0 0 0 8.5 -3a12 12 0 0 0 8.5 3a12 12 0 0 1 -.09 7.06", green = "M15 19l2 2l4 -4")
    val Assembly: ImageVector by art("M10.828 9.828a4 4 0 1 0 -5.656 0l2.828 2.829l2.828 -2.829M8 7l0 .01", green = "M18.828 17.828a4 4 0 1 0 -5.656 0l2.828 2.829l2.828 -2.829M16 15l0 .01")
    val Phonebook: ImageVector by art("M20 6v12a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2M10 16h6M4 8h3M4 12h3M4 16h3", green = "M11 11a2 2 0 1 0 4 0a2 2 0 1 0 -4 0")
    val Emergency: ImageVector by art("M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M5 17h-2v-11a1 1 0 0 1 1 -1h9v12m-4 0h6m4 0h2v-6h-8m0 -5h5l3 5", red = "M6 10h4m-2 -2v4")
    val Sun: ImageVector by art("M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7")
    val Mosque: ImageVector by art("M3 21h7v-2a2 2 0 1 1 4 0v2h7M4 21v-10M20 21v-10M4 16h3v-3h10v3h3M21 10.5c0 -.329 -.077 -.653 -.224 -.947l-.776 -1.553l-.776 1.553a2.118 2.118 0 0 0 -.224 .947a.5 .5 0 0 0 .5 .5h1a.5 .5 0 0 0 .5 -.5M5 10.5c0 -.329 -.077 -.653 -.224 -.947l-.776 -1.553l-.776 1.553a2.118 2.118 0 0 0 -.224 .947a.5 .5 0 0 0 .5 .5h1a.5 .5 0 0 0 .5 -.5", green = "M17 13a5 5 0 0 0 -10 0M12 2a2 2 0 1 0 2 2M12 6v2")
    val Quake: ImageVector by art("M3 12h4l3 8l4 -16l3 8h4")
    val Newspaper: ImageVector by art("M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -4 0v-13a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v12a3 3 0 0 0 3 3h11", green = "M8 8l4 0M8 12l4 0M8 16l4 0")
    val Campaign: ImageVector by art("M10 8v11a1 1 0 0 1 -1 1h-1a1 1 0 0 1 -1 -1v-5M12 8l4.524 -3.77a.9 .9 0 0 1 1.476 .692v12.156a.9 .9 0 0 1 -1.476 .692l-4.524 -3.77h-8a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h8", green = "M18 8a3 3 0 0 1 0 6")
    val Mail: ImageVector by art("M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10", green = "M3 7l9 6l9 -6")
    val Link: ImageVector by art("M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463", green = "M9 15l6 -6")
    val Quiz: ImageVector by art("M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0", green = "M12 16v.01M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483")
    val InfoAccess: ImageVector by art("M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0", green = "M12 9h.01M11 12h1v4h1")
    val Document: ImageVector by art("M14 3v4a1 1 0 0 0 1 1h4M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2", green = "M9 9l1 0M9 13l6 0M9 17l6 0")
    val Report: ImageVector by art("M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2", green = "M9 17v-5M12 17v-1M15 17v-3")
    val Trend: ImageVector by art("M3 17l6 -6l4 4l8 -8", green = "M14 7l7 0l0 7")
    val Checklist: ImageVector by art("M9.615 20h-2.615a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8M9 8h4M9 12h2", green = "M14 19l2 2l4 -4")
    val Verified: ImageVector by art("M10 19h-5a2 2 0 0 1 -2 -2v-10c0 -1.1 .9 -2 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -1 1.73M6 9l12 0M6 12l3 0M6 15l2 0", green = "M12 15a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M13 17.5v4.5l2 -1.5l2 1.5v-4.5")
    /** The organisation chart. */
    val Tree: ImageVector by art("M3 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2M15 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1M12 9l0 3", green = "M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2")
    val Policy: ImageVector by art("M15 21h-9a3 3 0 0 1 -3 -3v-1h10v2a2 2 0 0 0 4 0v-14a2 2 0 1 1 2 2h-2m2 -4h-11a3 3 0 0 0 -3 3v11", green = "M9 7l4 0M9 11l4 0")
    val Gavel: ImageVector by art("M7 20l10 0M6 6l6 -1l6 1M12 3l0 17", green = "M9 12l-3 -6l-3 6a3 3 0 0 0 6 0M21 12l-3 -6l-3 6a3 3 0 0 0 6 0")
    val History: ImageVector by art("M13 20.94a9 9 0 1 0 -4.087 -.49M4 21h5v-5", green = "M12 7v5l3 3")
    val Guide: ImageVector by art("M22 9l-10 -4l-10 4l10 4l10 -4v6", green = "M6 10.6v5.4a6 3 0 0 0 12 0v-5.4")
    val Video: ImageVector by art("M15 10l4.553 -2.276a1 1 0 0 1 1.447 .894v6.764a1 1 0 0 1 -1.447 .894l-4.553 -2.276v-4", green = "M3 8a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -8")
    val City: ImageVector by art("M8 9l5 5v7h-5v-4m0 4h-5v-7l5 -5m1 1v-6a1 1 0 0 1 1 -1h10a1 1 0 0 1 1 1v17h-8", green = "M13 7l0 .01M17 7l0 .01M17 11l0 .01M17 15l0 .01")
    val Market: ImageVector by art("M3 21l18 0M5 21l0 -10.15M19 21l0 -10.15M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4", green = "M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1h-18l2 -4h14l2 4")
    val Water: ImageVector by art("M7.502 19.423c2.602 2.105 6.395 2.105 8.996 0c2.602 -2.105 3.262 -5.708 1.566 -8.546l-4.89 -7.26c-.42 -.625 -1.287 -.803 -1.936 -.397a1.376 1.376 0 0 0 -.41 .397l-4.893 7.26c-1.695 2.838 -1.035 6.441 1.567 8.546")
    val Bolt: ImageVector by art("M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11")
    val Search: ImageVector by art("M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0", green = "M21 21l-6 -6")
    val Chat: ImageVector by art("M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1")
    val Apps: ImageVector by art("M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4", green = "M14 7l6 0M17 4l0 6")
    val Bookmark: ImageVector by art("M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4")
    val Call: ImageVector by art("M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2")
    val Fax: ImageVector by art("M17 17h2a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h2M17 9v-4a2 2 0 0 0 -2 -2h-6a2 2 0 0 0 -2 2v4", green = "M7 15a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2l0 -4")
    val Support: ImageVector by art("M4 14v-3a8 8 0 1 1 16 0v3M18 19c0 1.657 -2.686 3 -6 3", green = "M4 14a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-3M15 14a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-3")
    val Bell: ImageVector by art("M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6", green = "M9 17v1a3 3 0 0 0 6 0v-1")
    val Home: ImageVector by art("M5 12l-2 0l9 -9l9 9l-2 0M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7", green = "M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6")
    val Deputies: ImageVector by art("M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2", green = "M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0 -3 -3.85")
    val Hall: ImageVector by art("M3 21l18 0M4 21v-15a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v15M9 21v-8a3 3 0 0 1 6 0v8")
    val Rings: ImageVector by art("M3 15.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0M12.6 11.3a5.5 5.5 0 1 1 -.2 8.6", green = "M6.6 6.2l1.9 -2.2l1.9 2.2l-1.9 2.6z")
    val Facebook: ImageVector by art("M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3")
    val Instagram: ImageVector by art("M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4l0 -10M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 0 0 -7 0M17 7v.01")
    val X: ImageVector by art("M4 4l11.733 16h4.267l-11.733 -16l-4.267 0M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772")
    val YouTube: ImageVector by art("M2 8a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-12a4 4 0 0 1 -4 -4v-8M10 9l5 3l-5 3l0 -6")

    private val pairs: List<Pair<ImageVector, ImageVector>> by lazy(LazyThreadSafetyMode.NONE) {
        listOf(
            WebIcons.Payment to Payment,
            WebIcons.Pharmacy to Pharmacy,
            WebIcons.Library to Library,
            WebIcons.RequestIcon to RequestIcon,
            WebIcons.Calendar to Calendar,
            WebIcons.Event to Event,
            WebIcons.Place to Place,
            WebIcons.Signpost to Signpost,
            WebIcons.Tender to Tender,
            WebIcons.Badge to Badge,
            WebIcons.Building to Building,
            WebIcons.Groups to Groups,
            WebIcons.Person to Person,
            WebIcons.Construction to Construction,
            WebIcons.Map to Map,
            WebIcons.Landscape to Landscape,
            WebIcons.Photos to Photos,
            WebIcons.Handshake to Handshake,
            WebIcons.Flag to Flag,
            WebIcons.Pets to Pets,
            WebIcons.Work to Work,
            WebIcons.Bus to Bus,
            WebIcons.Ticket to Ticket,
            WebIcons.Police to Police,
            WebIcons.Shield to Shield,
            WebIcons.Assembly to Assembly,
            WebIcons.Phonebook to Phonebook,
            WebIcons.Emergency to Emergency,
            WebIcons.Sun to Sun,
            WebIcons.Mosque to Mosque,
            WebIcons.Quake to Quake,
            WebIcons.Newspaper to Newspaper,
            WebIcons.Campaign to Campaign,
            WebIcons.Mail to Mail,
            WebIcons.Link to Link,
            WebIcons.Quiz to Quiz,
            WebIcons.InfoAccess to InfoAccess,
            WebIcons.Document to Document,
            WebIcons.Report to Report,
            WebIcons.Trend to Trend,
            WebIcons.Checklist to Checklist,
            WebIcons.Verified to Verified,
            WebIcons.Tree to Tree,
            WebIcons.Policy to Policy,
            WebIcons.Gavel to Gavel,
            WebIcons.History to History,
            WebIcons.Guide to Guide,
            WebIcons.Video to Video,
            WebIcons.City to City,
            WebIcons.Market to Market,
            WebIcons.Water to Water,
            WebIcons.Bolt to Bolt,
            WebIcons.Search to Search,
            WebIcons.Chat to Chat,
            WebIcons.Apps to Apps,
            WebIcons.Bookmark to Bookmark,
            WebIcons.Call to Call,
            WebIcons.Fax to Fax,
            WebIcons.Support to Support,
            WebIcons.Bell to Bell,
            WebIcons.Home to Home,
            Mukhtar to Mukhtar, Deputies to Deputies, Hall to Hall, Rings to Rings, Facebook to Facebook, Instagram to Instagram, X to X, YouTube to YouTube,
        )
    }

    /** The line icon for [icon], or null when there is none. A line icon stands for itself. */
    fun of(icon: ImageVector): ImageVector? = pairs.firstOrNull { it.first === icon }?.second

    private fun builder() = ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f)

    private fun art(navy: String, green: String? = null, red: String? = null): Lazy<ImageVector> = lazy(LazyThreadSafetyMode.NONE) {
        builder().apply {
            listOf(navy to NAVY, green to GREEN, red to RED).forEach { (path, color) ->
                if (path != null) addPath(addPathNodes(path), stroke = SolidColor(Color(color)), strokeLineWidth = 1.6f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
            }
        }.build()
    }
}

/** The line icon for [icon]; all white on a dark ground, and the glyph itself in [tint] when there is none. Decorative: the words stand next to it. */
@Composable
internal fun ArtIcon(icon: ImageVector, size: Dp, tint: Color, modifier: Modifier = Modifier) {
    val art = Art.of(icon)
    if (art != null && tint != Color.White) Image(art, null, modifier.size(size)) else Icon(art ?: icon, null, modifier.size(size), tint = tint)
}
