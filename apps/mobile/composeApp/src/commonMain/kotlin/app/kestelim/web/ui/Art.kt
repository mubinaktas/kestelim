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
 * The app's own coloured pictures for menus and boxes (K-218), drawn for Kestel: its castle, the sign of a Turkish
 * pharmacy, the mukhtar's house. 48 x 48, one palette. [of] gives the picture that goes with a plain [WebIcons] glyph,
 * so a screen names only the glyph; small controls (back, search, tabs) keep the plain one.
 */
object Art {
    val Payment: ImageVector by art(
        Shape(0xFF2F7FC4, "M8 11h26a4 4 0 0 1 4 4v15a4 4 0 0 1 -4 4h-26a4 4 0 0 1 -4 -4v-15a4 4 0 0 1 4 -4z"),
        Shape(0xFF1A3F6A, "M4 16h34v5h-34z"),
        Shape(0xFFBFE0F5, "M9 26h7a1 1 0 0 1 1 1v1a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-1a1 1 0 0 1 1 -1z"),
        Shape(0xFFF2952B, "M24 33a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z"),
        Shape(0xFFFFDDA6, "M26.7 33a7.3 7.3 0 1 0 14.6 0a7.3 7.3 0 1 0 -14.6 0z"),
        Shape(0xFF1A3F6A, "M32.6 28v10c3.2 0 5-2 5-4.8M30 32.6l6.4-2.4M30 35.4l6.4-2.4", 2.1f),
    )
    val Pharmacy: ImageVector by art(
        Shape(0xFF8FA6BE, "M21 3h6v5h-6z"),
        Shape(0xFFD6323F, "M14 7h20a8 8 0 0 1 8 8v20a8 8 0 0 1 -8 8h-20a8 8 0 0 1 -8 -8v-20a8 8 0 0 1 8 -8z"),
        Shape(0xFFF05A64, "M14.5 10h19a5.5 5.5 0 0 1 5.5 5.5v19a5.5 5.5 0 0 1 -5.5 5.5h-19a5.5 5.5 0 0 1 -5.5 -5.5v-19a5.5 5.5 0 0 1 5.5 -5.5z"),
        Shape(0xFFFFFFFF, "M31 17H18.5v14H31M18.5 24h10", 5f),
    )
    val Library: ImageVector by art(
        Shape(0xFF0B8A74, "M8 8h5a2 2 0 0 1 2 2v29a2 2 0 0 1 -2 2h-5a2 2 0 0 1 -2 -2v-29a2 2 0 0 1 2 -2z"),
        Shape(0xFFA9E2D4, "M8.5 13h4v3h-4z"),
        Shape(0xFFA9E2D4, "M8.5 32h4v3h-4z"),
        Shape(0xFFF2952B, "M18 12h4a2 2 0 0 1 2 2v25a2 2 0 0 1 -2 2h-4a2 2 0 0 1 -2 -2v-25a2 2 0 0 1 2 -2z"),
        Shape(0xFFFFDDA6, "M19 17h2a1 1 0 0 1 1 1v9a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-9a1 1 0 0 1 1 -1z"),
        Shape(0xFF1A3F6A, "M26.5 12.6l7.6-2.2a1.8 1.8 0 0 1 2.2 1.2l7.4 25.5a1.8 1.8 0 0 1-1.2 2.2l-7.6 2.2a1.8 1.8 0 0 1-2.2-1.2l-7.4-25.5a1.8 1.8 0 0 1 1.2-2.2z"),
        Shape(0xFFBFE0F5, "M29.6 18l5.2-1.5M33.6 33l5.2-1.5", 2.2f),
        Shape(0xFF8FA6BE, "M5.5 41h37a1.5 1.5 0 0 1 1.5 1.5v0a1.5 1.5 0 0 1 -1.5 1.5h-37a1.5 1.5 0 0 1 -1.5 -1.5v0a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val RequestIcon: ImageVector by art(
        Shape(0xFFBFE0F5, "M9 7h26a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5H20l-8.5 8v-8H9a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5z"),
        Shape(0xFF2F7FC4, "M11 15h20M11 21.5h12", 2.8f),
        Shape(0xFFF2952B, "M37.8 17.6l5.6 5.6-14.2 14.2-7.2 1.6 1.6-7.2z"),
        Shape(0xFF1A3F6A, "M23.6 31.8l5.6 5.6-7.2 1.6z"),
        Shape(0xFFD6323F, "M37.8 17.6l1.9-1.9a2.4 2.4 0 0 1 3.4 0l2.2 2.2a2.4 2.4 0 0 1 0 3.4l-1.9 1.9z"),
    )
    val Calendar: ImageVector by art(
        Shape(0xFFFFFFFF, "M10 9h24a5 5 0 0 1 5 5v22a5 5 0 0 1 -5 5h-24a5 5 0 0 1 -5 -5v-22a5 5 0 0 1 5 -5z"),
        Shape(0xFFDCE6F0, "M10 9h24a5 5 0 0 1 5 5v22a5 5 0 0 1 -5 5h-24a5 5 0 0 1 -5 -5v-22a5 5 0 0 1 5 -5z"),
        Shape(0xFFFFFFFF, "M11 18h22a3 3 0 0 1 3 3v14a3 3 0 0 1 -3 3h-22a3 3 0 0 1 -3 -3v-14a3 3 0 0 1 3 -3z"),
        Shape(0xFF0B8A74, "M10 9h24a5 5 0 0 1 5 5v4H5v-4a5 5 0 0 1 5-5z"),
        Shape(0xFF1A3F6A, "M14 5h0a2 2 0 0 1 2 2v5a2 2 0 0 1 -2 2h0a2 2 0 0 1 -2 -2v-5a2 2 0 0 1 2 -2z"),
        Shape(0xFF1A3F6A, "M30 5h0a2 2 0 0 1 2 2v5a2 2 0 0 1 -2 2h0a2 2 0 0 1 -2 -2v-5a2 2 0 0 1 2 -2z"),
        Shape(0xFFA9E2D4, "M12.2 22h2.1a1.2 1.2 0 0 1 1.2 1.2v2.1a1.2 1.2 0 0 1 -1.2 1.2h-2.1a1.2 1.2 0 0 1 -1.2 -1.2v-2.1a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFFA9E2D4, "M19.2 22h2.1a1.2 1.2 0 0 1 1.2 1.2v2.1a1.2 1.2 0 0 1 -1.2 1.2h-2.1a1.2 1.2 0 0 1 -1.2 -1.2v-2.1a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFFA9E2D4, "M26.2 22h2.1a1.2 1.2 0 0 1 1.2 1.2v2.1a1.2 1.2 0 0 1 -1.2 1.2h-2.1a1.2 1.2 0 0 1 -1.2 -1.2v-2.1a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFFA9E2D4, "M12.2 29h2.1a1.2 1.2 0 0 1 1.2 1.2v2.1a1.2 1.2 0 0 1 -1.2 1.2h-2.1a1.2 1.2 0 0 1 -1.2 -1.2v-2.1a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFFA9E2D4, "M19.2 29h2.1a1.2 1.2 0 0 1 1.2 1.2v2.1a1.2 1.2 0 0 1 -1.2 1.2h-2.1a1.2 1.2 0 0 1 -1.2 -1.2v-2.1a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFFA9E2D4, "M26.2 29h2.1a1.2 1.2 0 0 1 1.2 1.2v2.1a1.2 1.2 0 0 1 -1.2 1.2h-2.1a1.2 1.2 0 0 1 -1.2 -1.2v-2.1a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFFF2952B, "M25.5 34a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0 -19 0z"),
        Shape(0xFFFFFFFF, "M30.6 34.3l3.2 3.2 6-6.6", 3f),
    )
    /** A stage: open curtains, a star in the light (K-224). */
    val Event: ImageVector by art(
        Shape(0xFF1A3F6A, "M6 9h36v29H6z"),
        Shape(0xFF2F7FC4, "M24 11l11 25H13z"),
        Shape(0xFFFFC857, "M24 16.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"),
        Shape(0xFFD6323F, "M5 9h11c0 10-2.5 17-8 21v8H5z"),
        Shape(0xFFD6323F, "M43 9H32c0 10 2.5 17 8 21v8h3z"),
        Shape(0xFFA8202C, "M10.5 14c0 6-1 10.5-3 14M37.5 14c0 6 1 10.5 3 14", 1.8f),
        Shape(0xFFF2952B, "M5 5h38a2 2 0 0 1 2 2v3c0 2.7-6 2.7-6 0 0 2.7-7.5 2.7-7.5 0 0 2.7-7.5 2.7-7.5 0 0 2.7-7.5 2.7-7.5 0 0 2.7-7.5 2.7-7.5 0 0 2.7-6 2.7-6 0V7a2 2 0 0 1 2-2z"),
        Shape(0xFF8A5A2B, "M5 37h38a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z"),
    )
    val Place: ImageVector by art(
        Shape(0xFFA9E2D4, "M4 17l13-5v27l-13 5z"),
        Shape(0xFFBFE0F5, "M17 12l14 5v27l-14-5z"),
        Shape(0xFFA9E2D4, "M31 17l13-5v27l-13 5z"),
        Shape(0xFFFFFFFF, "M4 30l13-5 14 5 13-5M10.5 15v26", 2f),
        Shape(0xFFD6323F, "M30 4a10 10 0 0 1 10 10c0 7-10 16-10 16S20 21 20 14A10 10 0 0 1 30 4z"),
        Shape(0xFFFFFFFF, "M26 14a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z"),
    )
    val Signpost: ImageVector by art(
        Shape(0xFF8FA6BE, "M23.5 4h1a2 2 0 0 1 2 2v36a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-36a2 2 0 0 1 2 -2z"),
        Shape(0xFF2F7FC4, "M10 8h24l6 5.5-6 5.5H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z"),
        Shape(0xFF0B8A74, "M38 22H16l-6 5.5 6 5.5h22a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z"),
        Shape(0xFFFFFFFF, "M14 13.5h14M20 27.5h14", 2.4f),
        Shape(0xFFA9E2D4, "M15 41h18a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-18a2 2 0 0 1 -2 -2v0a2 2 0 0 1 2 -2z"),
    )
    val Tender: ImageVector by art(
        Shape(0xFFDCE6F0, "M12 4h18a4 4 0 0 1 4 4v28a4 4 0 0 1 -4 4h-18a4 4 0 0 1 -4 -4v-28a4 4 0 0 1 4 -4z"),
        Shape(0xFF8FA6BE, "M14 12h14M14 18h14M14 24h7", 2.4f),
        Shape(0xFFF2952B, "M25.5 23.2l5-5 11 11-5 5z"),
        Shape(0xFF1A3F6A, "M31 31.5l-9 9", 4f),
        Shape(0xFF1A3F6A, "M23.8 25l8.5-8.5M35 36l8.5-8.5", 3.4f),
        Shape(0xFF1A3F6A, "M29 41h13a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-13a2 2 0 0 1 -2 -2v0a2 2 0 0 1 2 -2z"),
    )
    val Badge: ImageVector by art(
        Shape(0xFF1A3F6A, "M24 5l19 10v4H5v-4z"),
        Shape(0xFFF2952B, "M21.2 13a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0z"),
        Shape(0xFFBFE0F5, "M8 19h32v18h-32z"),
        Shape(0xFFFFFFFF, "M11 21h3a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1z"),
        Shape(0xFFFFFFFF, "M19 21h3a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1z"),
        Shape(0xFFFFFFFF, "M26.5 21h3a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1z"),
        Shape(0xFFFFFFFF, "M34 21h3a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1z"),
        Shape(0xFF2F7FC4, "M5 37h38v3.5h-38z"),
        Shape(0xFF1A3F6A, "M4 40.5h40a1 1 0 0 1 1 1v1.5a1 1 0 0 1 -1 1h-40a1 1 0 0 1 -1 -1v-1.5a1 1 0 0 1 1 -1z"),
    )
    val Building: ImageVector by art(
        Shape(0xFF8FA6BE, "M23 3h2v9h-2z"),
        Shape(0xFFD6323F, "M25 3.5h9l-2.5 2.7L34 9h-9z"),
        Shape(0xFF1A3F6A, "M24 10l17 9v3H7v-3z"),
        Shape(0xFFBFE0F5, "M9 22h30v18h-30z"),
        Shape(0xFF2F7FC4, "M13 24h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-12a1 1 0 0 1 1 -1z"),
        Shape(0xFF2F7FC4, "M20 24h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-12a1 1 0 0 1 1 -1z"),
        Shape(0xFF2F7FC4, "M26 24h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-12a1 1 0 0 1 1 -1z"),
        Shape(0xFF2F7FC4, "M33 24h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-12a1 1 0 0 1 1 -1z"),
        Shape(0xFF1A3F6A, "M6.5 40h35a1.5 1.5 0 0 1 1.5 1.5v1a1.5 1.5 0 0 1 -1.5 1.5h-35a1.5 1.5 0 0 1 -1.5 -1.5v-1a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val Mukhtar: ImageVector by art(
        Shape(0xFFD6323F, "M24 6L44 22l-2.6 3.2L24 11.3 6.6 25.2 4 22z"),
        Shape(0xFFFFDDA6, "M10 23l14-11.3L38 23v19H10z"),
        Shape(0xFF1A3F6A, "M21.5 29h5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1 -1.5 1.5h-5a1.5 1.5 0 0 1 -1.5 -1.5v-10a1.5 1.5 0 0 1 1.5 -1.5z"),
        Shape(0xFF2F7FC4, "M14 27h3a1 1 0 0 1 1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1z"),
        Shape(0xFF2F7FC4, "M31 27h3a1 1 0 0 1 1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1z"),
        Shape(0xFFFFFFFF, "M20.4 21a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0z"),
        Shape(0xFFD6323F, "M22 21a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z"),
        Shape(0xFF0B8A74, "M7.5 41h33a1.5 1.5 0 0 1 1.5 1.5v0a1.5 1.5 0 0 1 -1.5 1.5h-33a1.5 1.5 0 0 1 -1.5 -1.5v0a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val Groups: ImageVector by art(
        Shape(0xFFFFDDA6, "M7.58 17a3.42 3.42 0 1 0 6.84 0a3.42 3.42 0 1 0 -6.84 0z"),
        Shape(0xFF0B8A74, "M5.3 29.35v-2.38a5.7 5.7 0 0 1 11.4 0v2.38z"),
        Shape(0xFFFFDDA6, "M33.58 17a3.42 3.42 0 1 0 6.84 0a3.42 3.42 0 1 0 -6.84 0z"),
        Shape(0xFF2F7FC4, "M31.3 29.35v-2.38a5.7 5.7 0 0 1 11.4 0v2.38z"),
        Shape(0xFFFFDDA6, "M19.5 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0z"),
        Shape(0xFF1A3F6A, "M16.5 28.25v-3.12a7.5 7.5 0 0 1 15 0v3.12z"),
        Shape(0xFFF2952B, "M6 33h36a2 2 0 0 1 2 2.3l-1 6.7H5l-1-6.7A2 2 0 0 1 6 33z"),
        Shape(0xFFFFDDA6, "M21.5 35.5h5a1 1 0 0 1 1 1v1.5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-1.5a1 1 0 0 1 1 -1z"),
    )
    val Person: ImageVector by art(
        Shape(0xFFBFE0F5, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFFFDDA6, "M16.5 18a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0z"),
        Shape(0xFF1A3F6A, "M10.5 38.8a14 14 0 0 1 27 0A20 20 0 0 1 24 44a20 20 0 0 1-13.5-5.2z"),
        Shape(0xFFFFFFFF, "M20.5 28.2L24 33l3.5-4.8z"),
        Shape(0xFFD6323F, "M22.8 31.5h2.4l1.3 7.5L24 41.5 21.5 39z"),
    )
    val Construction: ImageVector by art(
        Shape(0xFFF2952B, "M12 6h5v36h-5z"),
        Shape(0xFFFFDDA6, "M12.5 14l4 5M12.5 22l4 5M12.5 30l4 5", 1.8f),
        Shape(0xFFF2952B, "M6 9h35a1 1 0 0 1 1 1v2.5a1 1 0 0 1 -1 1h-35a1 1 0 0 1 -1 -1v-2.5a1 1 0 0 1 1 -1z"),
        Shape(0xFF1A3F6A, "M12 9l2.5-6L17 9z"),
        Shape(0xFF8FA6BE, "M6 13.5h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1z"),
        Shape(0xFF1A3F6A, "M36 13v7", 1.8f),
        Shape(0xFFD6323F, "M32.2 20h7.6a1.2 1.2 0 0 1 1.2 1.2v4.6a1.2 1.2 0 0 1 -1.2 1.2h-7.6a1.2 1.2 0 0 1 -1.2 -1.2v-4.6a1.2 1.2 0 0 1 1.2 -1.2z"),
        Shape(0xFF2F7FC4, "M26 30h15a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-15a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1z"),
        Shape(0xFFBFE0F5, "M28 33h4v3.5h-4z"),
        Shape(0xFFBFE0F5, "M35 33h4v3.5h-4z"),
        Shape(0xFF1A3F6A, "M5.5 41h37a1.5 1.5 0 0 1 1.5 1.5v0.5a1.5 1.5 0 0 1 -1.5 1.5h-37a1.5 1.5 0 0 1 -1.5 -1.5v-0.5a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val Map: ImageVector by art(
        Shape(0xFFFFDDA6, "M31 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z"),
        Shape(0xFFA9E2D4, "M2 38l12-20 9 12 6-7 17 15z"),
        Shape(0xFF0B8A74, "M2 38l12-20 4 5.3L13 38z"),
        Shape(0xFF1A3F6A, "M9 24h4v3h4v-3h4v3h6v-3h4v3h4v-3h4v18H9z"),
        Shape(0xFF2F7FC4, "M13 17h3v2.5h3V17h3v2.5V42H13zM29 17h3v2.5h3V17h3v25h-9z"),
        Shape(0xFFFFDDA6, "M21 42v-6a3.5 3.5 0 0 1 7 0v6z"),
        Shape(0xFFFFDDA6, "M17.4 26h0.2a1.4 1.4 0 0 1 1.4 1.4v2.2a1.4 1.4 0 0 1 -1.4 1.4h-0.2a1.4 1.4 0 0 1 -1.4 -1.4v-2.2a1.4 1.4 0 0 1 1.4 -1.4z"),
        Shape(0xFFFFDDA6, "M33.4 26h0.2a1.4 1.4 0 0 1 1.4 1.4v2.2a1.4 1.4 0 0 1 -1.4 1.4h-0.2a1.4 1.4 0 0 1 -1.4 -1.4v-2.2a1.4 1.4 0 0 1 1.4 -1.4z"),
        Shape(0xFF0B8A74, "M4.5 41h39a1.5 1.5 0 0 1 1.5 1.5v0.5a1.5 1.5 0 0 1 -1.5 1.5h-39a1.5 1.5 0 0 1 -1.5 -1.5v-0.5a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val Landscape: ImageVector by art(
        Shape(0xFFF2952B, "M30.5 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0z"),
        Shape(0xFF0B8A74, "M2 38L16 14l14 24z"),
        Shape(0xFFFFFFFF, "M16 14l5 8.6-3 2-2-2-2.5 2-2.3-2.2z"),
        Shape(0xFF2F7FC4, "M20 38l12-18 14 18z"),
        Shape(0xFFA9E2D4, "M2 36c8-4 14 2 22 0s14-3 22 0v8H2z"),
        Shape(0xFFFFFFFF, "M10 41c5-2 9 1 14 0", 2f),
    )
    val Photos: ImageVector by art(
        Shape(0xFF8FA6BE, "M14 5h25a4 4 0 0 1 4 4v19a4 4 0 0 1 -4 4h-25a4 4 0 0 1 -4 -4v-19a4 4 0 0 1 4 -4z"),
        Shape(0xFFFFFFFF, "M9 11h26a4 4 0 0 1 4 4v22a4 4 0 0 1 -4 4h-26a4 4 0 0 1 -4 -4v-22a4 4 0 0 1 4 -4z"),
        Shape(0xFFBFE0F5, "M10.5 14h23a2.5 2.5 0 0 1 2.5 2.5v19a2.5 2.5 0 0 1 -2.5 2.5h-23a2.5 2.5 0 0 1 -2.5 -2.5v-19a2.5 2.5 0 0 1 2.5 -2.5z"),
        Shape(0xFFF2952B, "M25.8 20.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z"),
        Shape(0xFF0B8A74, "M8 35.5l9-11 8 9.5 4-4 7 6v-.5a2.5 2.5 0 0 1-2.5 2.5h-23A2.5 2.5 0 0 1 8 35.5z"),
    )
    val Handshake: ImageVector by art(
        Shape(0xFFA9E2D4, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFF2F7FC4, "M4 18h9v14H5.5A20 20 0 0 1 4 18z"),
        Shape(0xFF1A3F6A, "M44 18h-9v14h7.5A20 20 0 0 0 44 18z"),
        Shape(0xFFFFDDA6, "M13 19.5l8-2 5 1.5-6 5.5c2 2.5 5 2 7.5 0L35 31l-3 3-3 1.5-3 1-3-.5-10-6z"),
        Shape(0xFFF2952B, "M35 19.5l-7-2.5-4 1-5 5.5c1.5 3 5.5 2.5 8.5 0L35 30z"),
    )
    val Flag: ImageVector by art(
        Shape(0xFF8FA6BE, "M7.7 4h0.1a1.7 1.7 0 0 1 1.7 1.7v37.6a1.7 1.7 0 0 1 -1.7 1.7h-0.1a1.7 1.7 0 0 1 -1.7 -1.7v-37.6a1.7 1.7 0 0 1 1.7 -1.7z"),
        Shape(0xFFD6323F, "M9.5 6C18 2 24 11 33 8c4-1.3 7-2.5 10-1.5v22c-3-1-6 .2-10 1.5-9 3-15-6-23.5-2z"),
        Shape(0xFFFFFFFF, "M15.3 17.5a6.2 6.2 0 1 0 12.4 0a6.2 6.2 0 1 0 -12.4 0z"),
        Shape(0xFFD6323F, "M18.3 17.2a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z"),
        Shape(0xFFFFFFFF, "M32.5 13.7l1 2.9 3-.1-2.4 1.8.9 2.9-2.5-1.7-2.5 1.7.9-2.9-2.4-1.8 3 .1z"),
    )
    val Pets: ImageVector by art(
        Shape(0xFFD6323F, "M24 43S6 33 6 19.5A9.5 9.5 0 0 1 24 15a9.5 9.5 0 0 1 18 4.5C42 33 24 43 24 43z"),
        Shape(0xFFFFFFFF, "M24 22c4 0 8 4.5 8 8 0 2.5-2 3.5-4 3-1.5-.4-2.5-.8-4-.8s-2.5.4-4 .8c-2 .5-4-.5-4-3 0-3.5 4-8 8-8z"),
        Shape(0xFFFFFFFF, "M12.8 21.5a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
        Shape(0xFFFFFFFF, "M29.8 21.5a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
        Shape(0xFFFFFFFF, "M18.1 17.5a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
        Shape(0xFFFFFFFF, "M24.5 17.5a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
    )
    val Work: ImageVector by art(
        Shape(0xFF1A3F6A, "M17 14v-3a3.5 3.5 0 0 1 3.5-3.5h7A3.5 3.5 0 0 1 31 11v3", 3.4f),
        Shape(0xFFF2952B, "M9 13h30a5 5 0 0 1 5 5v18a5 5 0 0 1 -5 5h-30a5 5 0 0 1 -5 -5v-18a5 5 0 0 1 5 -5z"),
        Shape(0xFFD97B16, "M4 24h40v12a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"),
        Shape(0xFF1A3F6A, "M22 21h4a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-4a2 2 0 0 1 -2 -2v-3a2 2 0 0 1 2 -2z"),
    )
    val Bus: ImageVector by art(
        Shape(0xFF2F7FC4, "M12 6h24a6 6 0 0 1 6 6v20a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-20a6 6 0 0 1 6 -6z"),
        Shape(0xFFBFE0F5, "M12 14h24a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-24a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z"),
        Shape(0xFF1A3F6A, "M18.5 8.5h11a1.5 1.5 0 0 1 1.5 1.5v0a1.5 1.5 0 0 1 -1.5 1.5h-11a1.5 1.5 0 0 1 -1.5 -1.5v0a1.5 1.5 0 0 1 1.5 -1.5z"),
        Shape(0xFF2F7FC4, "M24 14v12", 2f),
        Shape(0xFFFFDDA6, "M10.5 31.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0z"),
        Shape(0xFFFFDDA6, "M32.5 31.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0z"),
        Shape(0xFF1A3F6A, "M12 38h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z"),
        Shape(0xFF1A3F6A, "M34 38h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z"),
        Shape(0xFFFFFFFF, "M20.5 30h7a1.5 1.5 0 0 1 1.5 1.5v0.5a1.5 1.5 0 0 1 -1.5 1.5h-7a1.5 1.5 0 0 1 -1.5 -1.5v-0.5a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val Ticket: ImageVector by art(
        Shape(0xFFF2952B, "M5 24a19 19 0 1 0 38 0a19 19 0 1 0 -38 0z"),
        Shape(0xFF1A3F6A, "M24 5v38M5 24h38M10.5 10.5c7 7 7 20 0 27M37.5 10.5c-7 7-7 20 0 27", 2.6f),
    )
    val Police: ImageVector by art(
        Shape(0xFF1A3F6A, "M24 4l17 6v13c0 11-7 18-17 21C14 41 7 34 7 23V10z"),
        Shape(0xFF2F7FC4, "M24 8l13 4.6V23c0 8.5-5 14-13 16.7z"),
        Shape(0xFFF2952B, "M24 14l3 6.3 7 .9-5.1 4.8 1.3 6.9-6.2-3.4-6.2 3.4 1.3-6.9-5.1-4.8 7-.9z"),
    )
    val Shield: ImageVector by art(
        Shape(0xFF0B8A74, "M24 4l17 6v13c0 11-7 18-17 21C14 41 7 34 7 23V10z"),
        Shape(0xFFA9E2D4, "M24 8l13 4.6V23c0 8.5-5 14-13 16.7z"),
        Shape(0xFFFFFFFF, "M18.5 22h11a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1 -2.5 2.5h-11a2.5 2.5 0 0 1 -2.5 -2.5v-7a2.5 2.5 0 0 1 2.5 -2.5z"),
        Shape(0xFFFFFFFF, "M19 22v-3.5a5 5 0 0 1 10 0V22", 3f),
        Shape(0xFF1A3F6A, "M21.7 28a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0z"),
    )
    val Assembly: ImageVector by art(
        Shape(0xFF0B8A74, "M11 4h26a7 7 0 0 1 7 7v26a7 7 0 0 1 -7 7h-26a7 7 0 0 1 -7 -7v-26a7 7 0 0 1 7 -7z"),
        Shape(0xFFFFFFFF, "M8 8h9l-3 3 4 4-3 3-4-4-3 3zM40 8h-9l3 3-4 4 3 3 4-4 3 3zM8 40h9l-3-3 4-4-3-3-4 4-3-3zM40 40h-9l3-3-4-4 3-3 4 4 3-3z"),
        Shape(0xFFFFDDA6, "M20.7 18.5a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0z"),
        Shape(0xFFFFDDA6, "M18.5 31v-3a5.5 5.5 0 0 1 11 0v3z"),
    )
    val Phonebook: ImageVector by art(
        Shape(0xFF1A3F6A, "M14 4h21a5 5 0 0 1 5 5v30a5 5 0 0 1 -5 5h-21a5 5 0 0 1 -5 -5v-30a5 5 0 0 1 5 -5z"),
        Shape(0xFF2F7FC4, "M19 4h16a5 5 0 0 1 5 5v30a5 5 0 0 1 -5 5h-16a5 5 0 0 1 -5 -5v-30a5 5 0 0 1 5 -5z"),
        Shape(0xFFFFFFFF, "M21 9h12a3 3 0 0 1 3 3v24a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-24a3 3 0 0 1 3 -3z"),
        Shape(0xFFF2952B, "M6.5 12h6M6.5 20h6M6.5 28h6M6.5 36h6", 2.6f),
        Shape(0xFF0B8A74, "M31.5 28.5l-3-1.2-1.8 1.8a13 13 0 0 1-5-5l1.8-1.8-1.2-3a1.2 1.2 0 0 0-1.4-.8c-1.3.2-1.9 1-1.8 2.3a13.5 13.5 0 0 0 11.1 11.1c1.3.1 2.1-.5 2.3-1.8a1.3 1.3 0 0 0-1-1.6z"),
    )
    val Emergency: ImageVector by art(
        Shape(0xFFFFC9CB, "M13 34V23a11 11 0 0 1 22 0v11z"),
        Shape(0xFFD6323F, "M15 34V23a9 9 0 0 1 18 0v11z"),
        Shape(0xFFFF8A90, "M19 30v-7a5 5 0 0 1 5-5v3a2 2 0 0 0-2 2v7z"),
        Shape(0xFF1A3F6A, "M11 34h26a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-26a3 3 0 0 1 -3 -3v-2a3 3 0 0 1 3 -3z"),
        Shape(0xFFF2952B, "M24 4v4M8.5 10.5l3 3M39.5 10.5l-3 3M3 24h4M41 24h4", 3f),
    )
    val Sun: ImageVector by art(
        Shape(0xFFF2952B, "M10.5 18a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z"),
        Shape(0xFFF2952B, "M19 3v3M4 18h3M8.4 7.4l2.1 2.1M29.6 7.4l-2.1 2.1M8.4 28.6l2.1-2.1", 3f),
        Shape(0xFFBFE0F5, "M17 42a8 8 0 0 1-.5-16 11 11 0 0 1 20.5 1.5A7.5 7.5 0 0 1 36.5 42z"),
        Shape(0xFFFFFFFF, "M20 38a5 5 0 0 1 0-9.8c1.3-3.7 4.5-5.4 8-4.7-3.5 1.5-5 4-5 7-1.8 1.5-2.7 4-1.5 7.5z"),
    )
    val Mosque: ImageVector by art(
        Shape(0xFF0B8A74, "M5 16h5v26h-5z"),
        Shape(0xFF0B8A74, "M38 16h5v26h-5z"),
        Shape(0xFF1A3F6A, "M4 16l3.5-8 3.5 8zM37 16l3.5-8 3.5 8z"),
        Shape(0xFF0B8A74, "M12 28a12 12 0 0 1 24 0z"),
        Shape(0xFFF2952B, "M25.5 6.2a4.2 4.2 0 1 0 0 7.6 5 5 0 0 1 0-7.6z"),
        Shape(0xFF8FA6BE, "M23.2 13h1.6v4h-1.6z"),
        Shape(0xFFA9E2D4, "M11 28h26v14h-26z"),
        Shape(0xFF1A3F6A, "M20 42v-6a4 4 0 0 1 8 0v6z"),
        Shape(0xFFFFFFFF, "M15.7 32h0.1a1.7 1.7 0 0 1 1.7 1.7v2.1a1.7 1.7 0 0 1 -1.7 1.7h-0.1a1.7 1.7 0 0 1 -1.7 -1.7v-2.1a1.7 1.7 0 0 1 1.7 -1.7z"),
        Shape(0xFFFFFFFF, "M32.2 32h0.1a1.7 1.7 0 0 1 1.7 1.7v2.1a1.7 1.7 0 0 1 -1.7 1.7h-0.1a1.7 1.7 0 0 1 -1.7 -1.7v-2.1a1.7 1.7 0 0 1 1.7 -1.7z"),
        Shape(0xFF1A3F6A, "M4.5 41h39a1.5 1.5 0 0 1 1.5 1.5v0.5a1.5 1.5 0 0 1 -1.5 1.5h-39a1.5 1.5 0 0 1 -1.5 -1.5v-0.5a1.5 1.5 0 0 1 1.5 -1.5z"),
    )
    val Quake: ImageVector by art(
        Shape(0xFF1A3F6A, "M9 7h30a5 5 0 0 1 5 5v24a5 5 0 0 1 -5 5h-30a5 5 0 0 1 -5 -5v-24a5 5 0 0 1 5 -5z"),
        Shape(0xFF0F2A4A, "M10 10h28a3 3 0 0 1 3 3v22a3 3 0 0 1 -3 3h-28a3 3 0 0 1 -3 -3v-22a3 3 0 0 1 3 -3z"),
        Shape(0xFF33597F, "M7 17h34M7 24h34M7 31h34", 1.2f),
        Shape(0xFFF2952B, "M8 24h7l3-7 4 15 4.5-19 4 16 2.5-5h7", 2.8f),
    )
    val Newspaper: ImageVector by art(
        Shape(0xFF8FA6BE, "M37 14h4a3 3 0 0 1 3 3v22a3 3 0 0 1 -3 3h-4a3 3 0 0 1 -3 -3v-22a3 3 0 0 1 3 -3z"),
        Shape(0xFFFFFFFF, "M8 6h26a4 4 0 0 1 4 4v28a4 4 0 0 1 -4 4h-26a4 4 0 0 1 -4 -4v-28a4 4 0 0 1 4 -4z"),
        Shape(0xFFDCE6F0, "M8 6h26a4 4 0 0 1 4 4v28a4 4 0 0 1 -4 4h-26a4 4 0 0 1 -4 -4v-28a4 4 0 0 1 4 -4z"),
        Shape(0xFF1A3F6A, "M10 11h22a1 1 0 0 1 1 1v3a1 1 0 0 1 -1 1h-22a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1z"),
        Shape(0xFF2F7FC4, "M10.5 20h8a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1 -1.5 1.5h-8a1.5 1.5 0 0 1 -1.5 -1.5v-7a1.5 1.5 0 0 1 1.5 -1.5z"),
        Shape(0xFF8FA6BE, "M23.5 21h9M23.5 25h9M23.5 29h9M9.5 34.5h23M9.5 38h15", 2.4f),
    )
    val Campaign: ImageVector by art(
        Shape(0xFF1A3F6A, "M14 26h1a3 3 0 0 1 3 3v9a3 3 0 0 1 -3 3h-1a3 3 0 0 1 -3 -3v-9a3 3 0 0 1 3 -3z"),
        Shape(0xFFD6323F, "M8 16h12v14H8a5 5 0 0 1-5-5v-4a5 5 0 0 1 5-5z"),
        Shape(0xFFF2952B, "M20 16L36 7v32L20 30z"),
        Shape(0xFF1A3F6A, "M37 6h0a2 2 0 0 1 2 2v30a2 2 0 0 1 -2 2h0a2 2 0 0 1 -2 -2v-30a2 2 0 0 1 2 -2z"),
        Shape(0xFF2F7FC4, "M43 17.5c2 3 2 8 0 11", 3f),
    )
    val Mail: ImageVector by art(
        Shape(0xFF2F7FC4, "M9 9h30a5 5 0 0 1 5 5v20a5 5 0 0 1 -5 5h-30a5 5 0 0 1 -5 -5v-20a5 5 0 0 1 5 -5z"),
        Shape(0xFFBFE0F5, "M4.5 36.5L18 24h12l13.5 12.5A5 5 0 0 1 39 39H9a5 5 0 0 1-4.5-2.5z"),
        Shape(0xFF1A3F6A, "M4.5 12A5 5 0 0 1 9 9h30a5 5 0 0 1 4.5 3L26.5 26a4 4 0 0 1-5 0z"),
    )
    val Link: ImageVector by art(
        Shape(0xFFBFE0F5, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFF1A3F6A, "M21 27l6-6M23 16.5l3.5-3.5a6 6 0 0 1 8.5 8.5L31.5 25M25 31.5L21.5 35a6 6 0 0 1-8.5-8.5l3.5-3.5", 4f),
    )
    val Quiz: ImageVector by art(
        Shape(0xFFF2952B, "M9 5h24a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H18l-8 7v-7H9a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z"),
        Shape(0xFFFFFFFF, "M17 13.5a4.2 4.2 0 1 1 6 4c-1.5.7-2 1.5-2 2.8", 3.4f),
        Shape(0xFFFFFFFF, "M19.1 24.3a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0z"),
        Shape(0xFF1A3F6A, "M41 20a4 4 0 0 1 3 4v11a4 4 0 0 1-4 4v5l-6-5H22a4 4 0 0 1-3.5-2.5L22 33h12a7 7 0 0 0 7-7z"),
    )
    val InfoAccess: ImageVector by art(
        Shape(0xFF1A3F6A, "M6 38h36a2 2 0 0 1 2 2v1a2 2 0 0 1 -2 2h-36a2 2 0 0 1 -2 -2v-1a2 2 0 0 1 2 -2z"),
        Shape(0xFFBFE0F5, "M11 8h26a4 4 0 0 1 4 4v22a4 4 0 0 1 -4 4h-26a4 4 0 0 1 -4 -4v-22a4 4 0 0 1 4 -4z"),
        Shape(0xFFFFFFFF, "M13 12h22a2 2 0 0 1 2 2v18a2 2 0 0 1 -2 2h-22a2 2 0 0 1 -2 -2v-18a2 2 0 0 1 2 -2z"),
        Shape(0xFF2F7FC4, "M15 23a9 9 0 1 0 18 0a9 9 0 1 0 -18 0z"),
        Shape(0xFFFFFFFF, "M24 22.5v5.5", 3.2f),
        Shape(0xFFFFFFFF, "M22.1 18.2a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0z"),
    )
    val Document: ImageVector by art(
        Shape(0xFFBFE0F5, "M12 4h16l10 10v26a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z"),
        Shape(0xFF2F7FC4, "M28 4l10 10H31a3 3 0 0 1-3-3z"),
        Shape(0xFF1A3F6A, "M14.5 21h17M14.5 27.5h17M14.5 34h10", 2.6f),
    )
    val Report: ImageVector by art(
        Shape(0xFF1A3F6A, "M12 4h24a5 5 0 0 1 5 5v30a5 5 0 0 1 -5 5h-24a5 5 0 0 1 -5 -5v-30a5 5 0 0 1 5 -5z"),
        Shape(0xFFFFFFFF, "M13 8h22a2 2 0 0 1 2 2v28a2 2 0 0 1 -2 2h-22a2 2 0 0 1 -2 -2v-28a2 2 0 0 1 2 -2z"),
        Shape(0xFF2F7FC4, "M16 26h2.5a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-2.5a1 1 0 0 1 -1 -1v-8a1 1 0 0 1 1 -1z"),
        Shape(0xFF0B8A74, "M23 20h2.5a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2.5a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1z"),
        Shape(0xFFF2952B, "M30 14h2.5a1 1 0 0 1 1 1v20a1 1 0 0 1 -1 1h-2.5a1 1 0 0 1 -1 -1v-20a1 1 0 0 1 1 -1z"),
    )
    val Trend: ImageVector by art(
        Shape(0xFFBFE0F5, "M6 30h5a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-5a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2z"),
        Shape(0xFF2F7FC4, "M18 23h5a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-5a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z"),
        Shape(0xFF1A3F6A, "M30 16h5a2 2 0 0 1 2 2v23a2 2 0 0 1 -2 2h-5a2 2 0 0 1 -2 -2v-23a2 2 0 0 1 2 -2z"),
        Shape(0xFFF2952B, "M5 20l12-9 8 4L40 5", 3.6f),
        Shape(0xFFF2952B, "M33 3h11v11z"),
    )
    val Checklist: ImageVector by art(
        Shape(0xFF1A3F6A, "M13 6h22a5 5 0 0 1 5 5v28a5 5 0 0 1 -5 5h-22a5 5 0 0 1 -5 -5v-28a5 5 0 0 1 5 -5z"),
        Shape(0xFFFFFFFF, "M14 11h20a2 2 0 0 1 2 2v25a2 2 0 0 1 -2 2h-20a2 2 0 0 1 -2 -2v-25a2 2 0 0 1 2 -2z"),
        Shape(0xFFF2952B, "M20 3h8a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-2a3 3 0 0 1 3 -3z"),
        Shape(0xFF0B8A74, "M15.5 19l2 2 3.5-4M15.5 28l2 2 3.5-4", 2.8f),
        Shape(0xFF8FA6BE, "M25 19.5h7.5M25 28.5h7.5M16 35.5h16.5", 2.6f),
    )
    val Verified: ImageVector by art(
        Shape(0xFF1A3F6A, "M17 28l-5 16 7-3 5 4V30zM31 28l5 16-7-3-5 4V30z"),
        Shape(0xFFF2952B, "M9.5 18a14.5 14.5 0 1 0 29 0a14.5 14.5 0 1 0 -29 0z"),
        Shape(0xFFFFDDA6, "M13.5 18a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0z"),
        Shape(0xFF0B8A74, "M18.5 18.3l4 4 7.5-8", 3.6f),
    )
    val Tree: ImageVector by art(
        Shape(0xFF1A3F6A, "M18.5 5h11a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1 -2.5 2.5h-11a2.5 2.5 0 0 1 -2.5 -2.5v-5a2.5 2.5 0 0 1 2.5 -2.5z"),
        Shape(0xFF8FA6BE, "M24 15v8M9 31v-5.5A2.5 2.5 0 0 1 11.5 23h25a2.5 2.5 0 0 1 2.5 2.5V31M24 23v8", 2.6f),
        Shape(0xFF0B8A74, "M5.5 31h7a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1 -2.5 2.5h-7a2.5 2.5 0 0 1 -2.5 -2.5v-5a2.5 2.5 0 0 1 2.5 -2.5z"),
        Shape(0xFF2F7FC4, "M20.5 31h7a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1 -2.5 2.5h-7a2.5 2.5 0 0 1 -2.5 -2.5v-5a2.5 2.5 0 0 1 2.5 -2.5z"),
        Shape(0xFFF2952B, "M35.5 31h7a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1 -2.5 2.5h-7a2.5 2.5 0 0 1 -2.5 -2.5v-5a2.5 2.5 0 0 1 2.5 -2.5z"),
    )
    val Policy: ImageVector by art(
        Shape(0xFFF2952B, "M24 6v34M8 12h32", 3f),
        Shape(0xFFF2952B, "M20.8 7a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z"),
        Shape(0xFF2F7FC4, "M2 27l7-14 7 14a7 7 0 0 1-14 0z"),
        Shape(0xFF2F7FC4, "M32 27l7-14 7 14a7 7 0 0 1-14 0z"),
        Shape(0xFF1A3F6A, "M14 39h20a2 2 0 0 1 2 2v1a2 2 0 0 1 -2 2h-20a2 2 0 0 1 -2 -2v-1a2 2 0 0 1 2 -2z"),
    )
    val Gavel: ImageVector by art(
        Shape(0xFFF2952B, "M14 14l9-9 14 14-9 9z"),
        Shape(0xFF1A3F6A, "M22 21L7 36", 4.5f),
        Shape(0xFF1A3F6A, "M11.5 15.5L24.5 2.5M26.5 30.5l13-13", 4f),
        Shape(0xFF1A3F6A, "M24.5 38h17a2.5 2.5 0 0 1 2.5 2.5v1a2.5 2.5 0 0 1 -2.5 2.5h-17a2.5 2.5 0 0 1 -2.5 -2.5v-1a2.5 2.5 0 0 1 2.5 -2.5z"),
    )
    val History: ImageVector by art(
        Shape(0xFFF2952B, "M10 6h28a4 4 0 0 1 4 4v28a4 4 0 0 1 -4 4h-28a4 4 0 0 1 -4 -4v-28a4 4 0 0 1 4 -4z"),
        Shape(0xFFFFDDA6, "M12 10h24a2 2 0 0 1 2 2v24a2 2 0 0 1 -2 2h-24a2 2 0 0 1 -2 -2v-24a2 2 0 0 1 2 -2z"),
        Shape(0xFF8FA6BE, "M19 20a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z"),
        Shape(0xFF1A3F6A, "M14 38v-3a10 10 0 0 1 20 0v3z"),
    )
    val Guide: ImageVector by art(
        Shape(0xFF1A3F6A, "M3 10c8-3 15-2 21 2 6-4 13-5 21-2v30c-8-3-15-2-21 2-6-4-13-5-21-2z"),
        Shape(0xFFFFFFFF, "M7 12.8c6-1.6 11-.8 15.3 2V36.5c-4.5-2-9.5-2.5-15.3-1.3zM41 12.8c-6-1.6-11-.8-15.3 2V36.5c4.5-2 9.5-2.5 15.3-1.3z"),
        Shape(0xFF8FA6BE, "M10.5 19c3-.4 6 0 8.5 1.2M10.5 25c3-.4 6 0 8.5 1.2", 2f),
        Shape(0xFFD6323F, "M31 11.6l5-.3v14l-2.5-2.3L31 25.5z"),
    )
    val Video: ImageVector by art(
        Shape(0xFF1A3F6A, "M10 9h28a6 6 0 0 1 6 6v18a6 6 0 0 1 -6 6h-28a6 6 0 0 1 -6 -6v-18a6 6 0 0 1 6 -6z"),
        Shape(0xFF2F7FC4, "M11 13h26a3 3 0 0 1 3 3v16a3 3 0 0 1 -3 3h-26a3 3 0 0 1 -3 -3v-16a3 3 0 0 1 3 -3z"),
        Shape(0xFFFFFFFF, "M20 17l11 7-11 7z"),
    )
    val City: ImageVector by art(
        Shape(0xFF2F7FC4, "M6 18h10a2 2 0 0 1 2 2v22a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-22a2 2 0 0 1 2 -2z"),
        Shape(0xFF1A3F6A, "M18 6h12a2 2 0 0 1 2 2v34a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-34a2 2 0 0 1 2 -2z"),
        Shape(0xFF0B8A74, "M32 22h10a2 2 0 0 1 2 2v18a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-18a2 2 0 0 1 2 -2z"),
        Shape(0xFFFFDDA6, "M20.3 11h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M20.3 18h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M20.3 25h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M20.3 32h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M25.8 11h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M25.8 18h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M25.8 25h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFFFDDA6, "M25.8 32h1.9a0.8 0.8 0 0 1 0.8 0.8v2.4a0.8 0.8 0 0 1 -0.8 0.8h-1.9a0.8 0.8 0 0 1 -0.8 -0.8v-2.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFBFE0F5, "M8.3 23h5.4a0.8 0.8 0 0 1 0.8 0.8v1.4a0.8 0.8 0 0 1 -0.8 0.8h-5.4a0.8 0.8 0 0 1 -0.8 -0.8v-1.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFBFE0F5, "M8.3 29h5.4a0.8 0.8 0 0 1 0.8 0.8v1.4a0.8 0.8 0 0 1 -0.8 0.8h-5.4a0.8 0.8 0 0 1 -0.8 -0.8v-1.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFBFE0F5, "M8.3 35h5.4a0.8 0.8 0 0 1 0.8 0.8v1.4a0.8 0.8 0 0 1 -0.8 0.8h-5.4a0.8 0.8 0 0 1 -0.8 -0.8v-1.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFA9E2D4, "M34.3 27h5.4a0.8 0.8 0 0 1 0.8 0.8v1.4a0.8 0.8 0 0 1 -0.8 0.8h-5.4a0.8 0.8 0 0 1 -0.8 -0.8v-1.4a0.8 0.8 0 0 1 0.8 -0.8z"),
        Shape(0xFFA9E2D4, "M34.3 33h5.4a0.8 0.8 0 0 1 0.8 0.8v1.4a0.8 0.8 0 0 1 -0.8 0.8h-5.4a0.8 0.8 0 0 1 -0.8 -0.8v-1.4a0.8 0.8 0 0 1 0.8 -0.8z"),
    )
    val Water: ImageVector by art(
        Shape(0xFF2F7FC4, "M24 4s14 15 14 25a14 14 0 0 1-28 0C10 19 24 4 24 4z"),
        Shape(0xFFBFE0F5, "M16.5 29a8 8 0 0 0 6.5 8", 3f),
    )
    val Bolt: ImageVector by art(
        Shape(0xFFFFDDA6, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFF2952B, "M27 6L12 27h10l-2 15 16-22H26z"),
    )
    val Search: ImageVector by art(
        Shape(0xFF1A3F6A, "M4 20a16 16 0 1 0 32 0a16 16 0 1 0 -32 0z"),
        Shape(0xFFBFE0F5, "M8.5 20a11.5 11.5 0 1 0 23 0a11.5 11.5 0 1 0 -23 0z"),
        Shape(0xFFF2952B, "M32.5 32.5l9 9", 6f),
        Shape(0xFFFFFFFF, "M13.5 20a6.5 6.5 0 0 1 6.5-6.5", 2.6f),
    )
    val Chat: ImageVector by art(
        Shape(0xFF0B8A74, "M9 6h30a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H22l-10 9v-9H9a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5z"),
        Shape(0xFFFFFFFF, "M12.3 20a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
        Shape(0xFFFFFFFF, "M21.3 20a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
        Shape(0xFFFFFFFF, "M30.3 20a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z"),
    )
    val Apps: ImageVector by art(
        Shape(0xFF1A3F6A, "M9 8h30a4 4 0 0 1 4 4v17a4 4 0 0 1 -4 4h-30a4 4 0 0 1 -4 -4v-17a4 4 0 0 1 4 -4z"),
        Shape(0xFFBFE0F5, "M11 12h26a2 2 0 0 1 2 2v13a2 2 0 0 1 -2 2h-26a2 2 0 0 1 -2 -2v-13a2 2 0 0 1 2 -2z"),
        Shape(0xFF2F7FC4, "M20 17l-4 3.5 4 3.5M28 17l4 3.5-4 3.5", 2.6f),
        Shape(0xFF8FA6BE, "M20 33h8v6h-8z"),
        Shape(0xFF1A3F6A, "M15 38h18a2 2 0 0 1 2 2v0.5a2 2 0 0 1 -2 2h-18a2 2 0 0 1 -2 -2v-0.5a2 2 0 0 1 2 -2z"),
    )
    val Deputies: ImageVector by art(
        Shape(0xFFA9E2D4, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFFFDDA6, "M11.3 19a5.2 5.2 0 1 0 10.4 0a5.2 5.2 0 1 0 -10.4 0z"),
        Shape(0xFF2F7FC4, "M7 35a9.5 9.5 0 0 1 19 0v3H7z"),
        Shape(0xFFFFDDA6, "M25 17a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z"),
        Shape(0xFF1A3F6A, "M20 35.5a11 11 0 0 1 22 0V38H20z"),
        Shape(0xFFFFFFFF, "M28 25l3 4.5 3-4.5z"),
        Shape(0xFFD6323F, "M30 28h2l1.2 6.5L31 37l-2.2-2.5z"),
    )
    /** A market stall under its striped awning. */
    val Market: ImageVector by art(
        Shape(0xFF9A5A1E, "M8 18h3v26H8zM37 18h3v26h-3z"),
        Shape(0xFFFFDDA6, "M6 30h36v5H6z"),
        Shape(0xFFF2952B, "M8 35h32v9H8z"),
        Shape(0xFFD6323F, "M12.5 27.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0zM18 28a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z"),
        Shape(0xFF0B8A74, "M25 28a3 3 0 1 0 6 0a3 3 0 1 0 -6 0zM30 27.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z"),
        Shape(0xFFFFFFFF, "M8 5h32l4 11v2a4 4 0 0 1-8 0a4 4 0 0 1-8 0a4 4 0 0 1-8 0a4 4 0 0 1-8 0a4 4 0 0 1-8 0v-2z"),
        Shape(0xFFD6323F, "M8 5h6.4L12 16v2a4 4 0 0 1-8 0v-2zM20.8 5h6.4L28 16v2a4 4 0 0 1-8 0v-2zM33.6 5H40l4 11v2a4 4 0 0 1-8 0v-2z"),
    )
    val Facebook: ImageVector by art(
        Shape(0xFF1877F2, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFFFFFFF, "M27 43.8V27h5.6l1-6.5H27v-4.2c0-1.9.9-3.3 3.6-3.3h3.2V7.4c-1-.2-2.6-.4-4.3-.4-5.4 0-8.7 3-8.7 8.9v4.6H15V27h5.8v16.8z"),
    )
    val Instagram: ImageVector by art(
        Shape(0xFFD62F7F, "M14 4h20a10 10 0 0 1 10 10v20a10 10 0 0 1 -10 10h-20a10 10 0 0 1 -10 -10v-20a10 10 0 0 1 10 -10z"),
        Shape(0xFFF2952B, "M4 30v4a10 10 0 0 0 10 10h14A32 32 0 0 0 4 30z"),
        Shape(0xFFFFFFFF, "M17 11.5h14a5.5 5.5 0 0 1 5.5 5.5v14a5.5 5.5 0 0 1 -5.5 5.5h-14a5.5 5.5 0 0 1 -5.5 -5.5v-14a5.5 5.5 0 0 1 5.5 -5.5z", 3f),
        Shape(0xFFFFFFFF, "M18 24a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z", 3f),
        Shape(0xFFFFFFFF, "M29.8 16.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z"),
    )
    val X: ImageVector by art(
        Shape(0xFF14171A, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFFFFFFF, "M14 13h6l14 22h-6z"),
        Shape(0xFFFFFFFF, "M33 13.5L25.5 22M22 26.5L14.8 34.8", 2.6f),
    )
    val YouTube: ImageVector by art(
        Shape(0xFFD6323F, "M12 9h24a8 8 0 0 1 8 8v14a8 8 0 0 1 -8 8h-24a8 8 0 0 1 -8 -8v-14a8 8 0 0 1 8 -8z"),
        Shape(0xFFFFFFFF, "M20 17l12 7-12 7z"),
    )
    /** Two wedding rings. */
    val Rings: ImageVector by art(
        Shape(0xFFF2952B, "M6 29a11 11 0 1 0 22 0a11 11 0 1 0 -22 0z", 4f),
        Shape(0xFFFFC65C, "M20 29a11 11 0 1 0 22 0a11 11 0 1 0 -22 0z", 4f),
        Shape(0xFF2F7FC4, "M27 7h8l3 4-7 7-7-7z"),
        Shape(0xFFBFE0F5, "M29 11h4l-2 5z"),
    )
    /** A feeding bottle. */
    val Baby: ImageVector by art(
        Shape(0xFFFFDDA6, "M21 10c0-3 .8-6 3-6s3 3 3 6z"),
        Shape(0xFFF2952B, "M16 10h16a2 2 0 0 1 2 2v4h-20v-4a2 2 0 0 1 2-2z"),
        Shape(0xFFBFE0F5, "M14 16h20c1.5 2 2 4 2 6v18a4 4 0 0 1-4 4h-16a4 4 0 0 1-4-4v-18c0-2 .5-4 2-6z"),
        Shape(0xFFFFFFFF, "M15 27h18v12a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2z"),
        Shape(0xFF2F7FC4, "M27 23h6M28.5 29h4.5M27 35h6", 1.8f),
    )
    val Hall: ImageVector by art(
        Shape(0xFF1A3F6A, "M7 5h34a3 3 0 0 1 3 3v30a3 3 0 0 1 -3 3h-34a3 3 0 0 1 -3 -3v-30a3 3 0 0 1 3 -3z"),
        Shape(0xFFFFDDA6, "M7 9h34v28h-34z"),
        Shape(0xFFD6323F, "M7 9h34v5c-3 3-5.7 3-8.5 0-2.8 3-5.7 3-8.5 0-2.8 3-5.7 3-8.5 0-2.8 3-5.5 3-8.5 0z"),
        Shape(0xFFD6323F, "M7 14c4 6 5 14 2 23H7zM41 14c-4 6-5 14-2 23h2z"),
        Shape(0xFFF2952B, "M16 37v-6h16v6z"),
        Shape(0xFF1A3F6A, "M21 25a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z"),
        Shape(0xFF1A3F6A, "M24 28v5", 2f),
        Shape(0xFF8FA6BE, "M5 37h38a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-38a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z"),
    )
    val Bookmark: ImageVector by art(
        Shape(0xFF1A3F6A, "M13 4h22a5 5 0 0 1 5 5v30a5 5 0 0 1 -5 5h-22a5 5 0 0 1 -5 -5v-30a5 5 0 0 1 5 -5z"),
        Shape(0xFF2F7FC4, "M17 4h18a5 5 0 0 1 5 5v30a5 5 0 0 1 -5 5h-18a5 5 0 0 1 -5 -5v-30a5 5 0 0 1 5 -5z"),
        Shape(0xFFF2952B, "M20 4h12v24l-6-5-6 5z"),
    )
    val Call: ImageVector by art(
        Shape(0xFF0B8A74, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFFFFFFF, "M33.5 28.5l-4.2-1.6-2.5 2.5a19 19 0 0 1-8-8l2.5-2.5-1.6-4.3a1.6 1.6 0 0 0-1.8-1c-2 .3-3 1.5-2.9 3.4a19.5 19.5 0 0 0 16.1 16.1c1.9.1 3.1-.9 3.4-2.8a1.7 1.7 0 0 0-1-1.8z"),
    )
    val Fax: ImageVector by art(
        Shape(0xFF8FA6BE, "M14 4h20a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-20a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z"),
        Shape(0xFF1A3F6A, "M9 15h30a5 5 0 0 1 5 5v14a5 5 0 0 1 -5 5h-30a5 5 0 0 1 -5 -5v-14a5 5 0 0 1 5 -5z"),
        Shape(0xFFFFFFFF, "M14 27h20a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-20a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z"),
        Shape(0xFF8FA6BE, "M16 32.5h16M16 37.5h10", 2.2f),
        Shape(0xFFF2952B, "M34.8 21.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0z"),
        Shape(0xFFA9E2D4, "M28.3 21.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0z"),
    )
    val Support: ImageVector by art(
        Shape(0xFF1A3F6A, "M8 27v-4a16 16 0 0 1 32 0v4", 4f),
        Shape(0xFF2F7FC4, "M8 24h1a4 4 0 0 1 4 4v6a4 4 0 0 1 -4 4h-1a4 4 0 0 1 -4 -4v-6a4 4 0 0 1 4 -4z"),
        Shape(0xFF2F7FC4, "M39 24h1a4 4 0 0 1 4 4v6a4 4 0 0 1 -4 4h-1a4 4 0 0 1 -4 -4v-6a4 4 0 0 1 4 -4z"),
        Shape(0xFF1A3F6A, "M39 38c0 3-3 5-8 5h-4", 2.6f),
        Shape(0xFFF2952B, "M22.5 40h3a2.5 2.5 0 0 1 2.5 2.5v0.5a2.5 2.5 0 0 1 -2.5 2.5h-3a2.5 2.5 0 0 1 -2.5 -2.5v-0.5a2.5 2.5 0 0 1 2.5 -2.5z"),
        Shape(0xFFBFE0F5, "M16 24a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z"),
        Shape(0xFF1A3F6A, "M19.2 24a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z"),
        Shape(0xFF1A3F6A, "M25.6 24a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z"),
    )

    val Bell: ImageVector by art(
        Shape(0xFFF2952B, "M24 5a13 13 0 0 1 13 13v10l4 7H7l4-7V18A13 13 0 0 1 24 5z"),
        Shape(0xFFFFDDA6, "M17 28V18a7 7 0 0 1 7-7", 2.6f),
        Shape(0xFF1A3F6A, "M18 38h12a6 6 0 0 1-12 0z"),
    )

    // Compared by identity: a vector's own equals and hashCode walk through all its paths.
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
            Mukhtar to Mukhtar, Deputies to Deputies, Hall to Hall, Rings to Rings, Baby to Baby, Facebook to Facebook, YouTube to YouTube, Instagram to Instagram, X to X,
        )
    }

    /** The picture for [icon], or null when there is none. A picture stands for itself. */
    fun of(icon: ImageVector): ImageVector? = pairs.firstOrNull { it.first === icon || it.second === icon }?.second

    private class Shape(val color: Long, val path: String, val stroke: Float = 0f)

    private fun art(vararg shapes: Shape): Lazy<ImageVector> = lazy(LazyThreadSafetyMode.NONE) {
        ImageVector.Builder(defaultWidth = 48.dp, defaultHeight = 48.dp, viewportWidth = 48f, viewportHeight = 48f).apply {
            shapes.forEach { s ->
                val color = SolidColor(Color(s.color))
                if (s.stroke == 0f) addPath(addPathNodes(s.path), fill = color)
                else addPath(addPathNodes(s.path), stroke = color, strokeLineWidth = s.stroke, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
            }
        }.build()
    }
}

/** The coloured picture for [icon], or the glyph itself in [tint]. Decorative: the words stand next to it. */
@Composable
internal fun ArtIcon(icon: ImageVector, size: Dp, tint: Color, modifier: Modifier = Modifier) {
    val art = Art.of(icon)
    if (art != null) Image(art, null, modifier.size(size)) else Icon(icon, null, modifier.size(size * 0.8f), tint = tint)
}
