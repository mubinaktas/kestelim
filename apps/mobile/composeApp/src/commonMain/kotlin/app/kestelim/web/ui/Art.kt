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
 * The pictures of menus and boxes: thin one-colour lines (K-285, Lucide, ISC License), and in their own colours only the sign
 * of a Turkish pharmacy and the logos of the social networks. [of] gives the picture that goes with a plain [WebIcons] glyph.
 */
object Art {
    val Pharmacy: ImageVector by art(
        Shape(0xFFE30A17, "M7 3h34a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z"),
        Shape(0xFFFFFFFF, "M8.5 6h31A2.500 2.500 0 0 1 42 8.500v31a2.500 2.500 0 0 1-2.500 2.500h-31A2.500 2.500 0 0 1 6 39.500v-31A2.500 2.500 0 0 1 8.500 6z"),
        Shape(0xFFE30A17, "M13 11h22.500v7H21v3.600h12.500v6.600H21V30h14.800v7H13z"),
    )
    val Facebook: ImageVector by art(
        Shape(0xFF1877F2, "M4 24a20 20 0 1 0 40 0a20 20 0 1 0 -40 0z"),
        Shape(0xFFFFFFFF, "M27 43.8V27h5.6l1-6.5H27v-4.2c0-1.9.9-3.3 3.6-3.3h3.2V7.4c-1-.2-2.6-.4-4.3-.4-5.4 0-8.7 3-8.7 8.9v4.6H15V27h5.8v16.8z"),
    )
    val YouTube: ImageVector by art(
        Shape(0xFFD6323F, "M12 9h24a8 8 0 0 1 8 8v14a8 8 0 0 1 -8 8h-24a8 8 0 0 1 -8 -8v-14a8 8 0 0 1 8 -8z"),
        Shape(0xFFFFFFFF, "M20 17l12 7-12 7z"),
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

    // Thin lines, one colour (K-285): Lucide (ISC), only the glyphs the app uses.
    val Payment: ImageVector by line("M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2zM2 10L22 10M6 14h2")
    val Library: ImageVector by line("M4 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1v-16a1 1 0 0 1 1 -1zM7 3v18M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z")
    val RequestIcon: ImageVector by line("M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2zM7 11h10M7 15h6M7 7h8")
    val Calendar: ImageVector by line("M8 2v3M16 2v3M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2zM3 9h18M9 15l2 2 4-4")
    val Event: ImageVector by line("M8 2v3M16 2v3M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2zM3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01")
    val Place: ImageVector by line("M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z")
    val Signpost: ImageVector by line("M12 13v8M12 3v3M2.354 10.354a1.207 1.207 0 0 1 0-1.708l2.06-2.06A2 2 0 0 1 5.828 6h12.344a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H5.828a2 2 0 0 1-1.414-.586z")
    val Tender: ImageVector by line("M14 13l-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381M16 16l6-6M21.5 10.5l-8-8M8 8l6-6M8.5 7.5l8 8")
    val Badge: ImageVector by line("M13 19a4 4 0 0 0-8 0M16 10h2M16 14h2M6 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0zM4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z")
    val Building: ImageVector by line("M10 18v-7M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949zM14 18v-7M18 18v-7M3 22h18M6 18v-7")
    val Groups: ImageVector by line("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z")
    val Person: ImageVector by line("M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M8 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z")
    val Construction: ImageVector by line("M3 6h18a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-18a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1zM17 14v7M7 14v7M17 3v3M7 3v3M10 14 2.3 6.3M14 6l7.7 7.7M8 6l8 8")
    val Map: ImageVector by line("M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0zM15 5.764v15M9 3.236v15")
    val Landscape: ImageVector by line("M9.895 2.553a1 1 0 0 0-1.777-.021l-.061.135-6 17A1 1 0 0 0 3 21h18a1 1 0 0 0 .942-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z")
    val Photos: ImageVector by line("M22 11l-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2M12 7a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM10 2h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z")
    val Handshake: ImageVector by line("M11 17l2 2a1 1 0 1 0 3-3M14 14l2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4M21 3l1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8")
    val Flag: ImageVector by line("M11 7a16 16 20 0 1 10.98 4.362M12 12a13 13 0 0 1-8.66 5M16.83 13.634a16 16 0 0 1-9.267 7.328M20.66 17A13 13 0 0 0 12 12a13 13 0 0 1 0-10M8.17 15.366a16 16 0 0 1-1.713-11.69M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z")
    val Football: ImageVector by line("M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zM12 8l3.8 2.76l-1.45 4.47h-4.7l-1.45-4.47zM12 8v-6M15.8 10.76l5.7-1.85M14.35 15.23l3.52 4.85M9.65 15.23l-3.52 4.85M8.2 10.76l-5.7-1.85")
    val Basketball: ImageVector by line("M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zM12 2v20M2 12h20M5 4.9a10 10 0 0 1 0 14.2M19 4.9a10 10 0 0 0 0 14.2")
    val Snowflake: ImageVector by line("M12 2v20M3.34 7l17.32 10M20.66 7l-17.32 10M9 3.5l3 3l3-3M9 20.5l3-3l3 3M3.1 10.6l4.1-1.1l-1.1-4.1M20.9 13.4l-4.1 1.1l1.1 4.1M20.9 10.6l-4.1-1.1l1.1-4.1M3.1 13.4l4.1 1.1l-1.1 4.1")
    val Dumbbell: ImageVector by line("M8 12h8M8 6v12M5 8v8M2.5 10.5v3M16 6v12M19 8v8M21.5 10.5v3")
    val Pets: ImageVector by line("M9 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM16 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM18 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045q-.64-2.065-2.7-2.705A3.5 3.5 0 0 1 5.5 10Z")
    val Work: ImageVector by line("M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z")
    val Bus: ImageVector by line("M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM9 18h5M14 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z")
    val Ticket: ImageVector by line("M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829zM2.5 21.5l1.4-1.4M20.1 3.9l1.4-1.4M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829zM9.6 14.4l4.8-4.8")
    val Police: ImageVector by line("M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4")
    val Shield: ImageVector by line("M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z")
    val Assembly: ImageVector by line("M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0M16 17h4M4 13h4")
    val Phonebook: ImageVector by line("M15 13a3 3 0 1 0-6 0M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20M10 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z")
    val Emergency: ImageVector by line("M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27")
    val Sun: ImageVector by line("M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.947 12.65a4 4 0 0 0-5.925-4.128M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6")
    val Mosque: ImageVector by line("M18 5h4M20 3v4M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401")
    val Quake: ImageVector by line("M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2")
    val Newspaper: ImageVector by line("M15 18h-5M18 14h-8M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2M11 6h6a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1z")
    val Campaign: ImageVector by line("M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14M8 6v8")
    val Mail: ImageVector by line("M22 7l-8.991 5.727a2 2 0 0 1-2.009 0L2 7M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z")
    val Link: ImageVector by line("M11 6l1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13M13 18l-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11M9 15l6-6")
    val Quiz: ImageVector by line("M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zM9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5M12 17h.01")
    val InfoAccess: ImageVector by line("M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zM12 16v-4M12 8h.01")
    val Document: ImageVector by line("M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M10 9H8M16 13H8M16 17H8")
    val Report: ImageVector by line("M3 3v16a2 2 0 0 0 2 2h16M18 17V9M13 17V5M8 17v-3")
    val Trend: ImageVector by line("M16 7h6v6M22 7l-8.5 8.5-5-5L2 17")
    val Checklist: ImageVector by line("M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01")
    val Verified: ImageVector by line("M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76M16 9l-5.5 5.5L8 12")
    val Tree: ImageVector by line("M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0M7 16v6M13 19v3M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5")
    val Policy: ImageVector by line("M12 3v18M19 8l3 8a5 5 0 0 1-6 0zV7M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1M5 8l3 8a5 5 0 0 1-6 0zV7M7 21h10")
    val Gavel: ImageVector by line("M14 13l-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381M16 16l6-6M21.5 10.5l-8-8M8 8l6-6M8.5 7.5l8 8")
    val History: ImageVector by line("M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2")
    val Guide: ImageVector by line("M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5")
    val Video: ImageVector by line("M16 13l5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z")
    val City: ImageVector by line("M10 12h4M10 8h4M14 21v-3a2 2 0 0 0-4 0v3M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16")
    val Market: ImageVector by line("M15 11l-1 9M19 11l-4-7M2 11h20M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4M4.5 15.5h15M5 11l4-7M9 11l1 9")
    val Water: ImageVector by line("M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97")
    val Bolt: ImageVector by line("M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z")
    val Search: ImageVector by line("M21 21l-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z")
    val Chat: ImageVector by line("M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719")
    val Apps: ImageVector by line("M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z")
    val Bookmark: ImageVector by line("M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z")
    val Call: ImageVector by line("M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384")
    val Fax: ImageVector by line("M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6M7 14h10a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1z")
    val Support: ImageVector by line("M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zM21 16v2a4 4 0 0 1-4 4h-5")
    val Bell: ImageVector by line("M10.268 21a2 2 0 0 0 3.464 0M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326")
    val Home: ImageVector by line("M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z")
    val Compass: ImageVector by line("M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zM16.24 7.76l-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z")
    val Camera: ImageVector by line("M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4zM9 13a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z")
    val Locate: ImageVector by line("M2 12h3M19 12h3M12 2v3M12 19v3M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6")
    val Rows: ImageVector by line("M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13")
    val Navigate: ImageVector by line("M3 11l19-9l-9 19l-2-8z")
    val Mukhtar: ImageVector by line("M2 21a8 8 0 0 1 13.292-6M5 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM16 19l2 2 4-4")
    val Deputies: ImageVector by line("M18 21a8 8 0 0 0-16 0M5 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3")
    val Hall: ImageVector by line("M2 10s3-3 3-8M22 10s-3-3-3-8M10 2c0 4.4-3.6 8-8 8M14 2c0 4.4 3.6 8 8 8M2 10s2 2 2 5M22 10s-2 2-2 5M8 15h8M2 22v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1M14 22v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1")
    val Rings: ImageVector by line("M10.5 3 8 9l4 13 4-13-2.5-6M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3zM2 9h20")
    val Baby: ImageVector by line("M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5M15 12h.01M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1M9 12h.01")

    private val pairs: List<Pair<ImageVector, ImageVector>> by lazy(LazyThreadSafetyMode.NONE) {
        listOf(
            WebIcons.Pharmacy to Pharmacy,
            WebIcons.Payment to Payment,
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
            WebIcons.Compass to Compass,
            WebIcons.Camera to Camera,
            Navigate to Navigate, Mukhtar to Mukhtar, Deputies to Deputies, Hall to Hall, Rings to Rings, Baby to Baby, Facebook to Facebook, YouTube to YouTube, Instagram to Instagram, X to X,
        )
    }
    private val pictures by lazy(LazyThreadSafetyMode.NONE) { listOf(Pharmacy, Facebook, YouTube, Instagram, X) }

    /** The picture for [icon], or null when there is none. A picture stands for itself. */
    fun of(icon: ImageVector): ImageVector? = pairs.firstOrNull { it.first === icon || it.second === icon }?.second

    /** Logos and the pharmacies' red E keep their colours. */
    fun isPicture(art: ImageVector) = pictures.any { it === art }

    private fun line(path: String): Lazy<ImageVector> = lazy(LazyThreadSafetyMode.NONE) {
        ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f)
            .addPath(addPathNodes(path), stroke = SolidColor(Color.Black), strokeLineWidth = 1.75f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round).build()
    }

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

/** The line drawing for [icon] in [tint], or its picture where it has colours of its own. Decorative: the words stand next to it. */
@Composable
internal fun ArtIcon(icon: ImageVector, size: Dp, tint: Color, modifier: Modifier = Modifier) {
    val art = Art.of(icon)
    when {
        art == null -> Icon(icon, null, modifier.size(size * 0.7f), tint = tint)
        // Its frame reaches the edge: drawn as large as the lines it would look heavier than they do.
        Art.isPicture(art) -> Image(art, null, modifier.size(size * 0.82f))
        else -> Icon(art, null, modifier.size(size * 0.66f), tint = tint)
    }
}
