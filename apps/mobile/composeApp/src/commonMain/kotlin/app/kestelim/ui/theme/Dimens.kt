package app.kestelim.ui.theme

import androidx.compose.ui.unit.dp

/** Spacing scale (4-pt grid). Use these instead of raw dp values in screens. */
object Spacing {
    val xs = 4.dp
    val s = 8.dp
    val m = 12.dp
    val l = 16.dp
    val xl = 24.dp
    val xxl = 32.dp
}

/** Sizes chosen for elderly users and large fonts (CLAUDE.md §9). */
object Sizes {
    /** Minimum touch target: 48dp on Android (iOS asks for 44pt). */
    val minTouchTarget = 48.dp

    /** Main action buttons are taller than Material's 40dp default. */
    val buttonHeight = 56.dp
    val icon = 24.dp
    val iconLarge = 32.dp
}
