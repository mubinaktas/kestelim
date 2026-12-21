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

    /** Icon inside a [app.kestelim.ui.components.StatusBadge]. */
    val iconSmall = 18.dp

    /** Stroke of a progress ring drawn inside a button. */
    val progressStroke = 2.dp

    /** Status pill: taller than the text so it stays readable, not a touch target. */
    val badgeMinHeight = 32.dp

    /** Home hero and quick-action tile minimum heights. */
    val heroMinHeight = 220.dp
    val tileMinHeight = 96.dp

    /** Round icon badge on action tiles. */
    val iconCircle = 48.dp

    /** Width of a card in a horizontal carousel. */
    val carouselCardWidth = 280.dp

    /** Page dot of the onboarding indicator. */
    val pageDot = 8.dp

    /** Onboarding: round backdrop and the icon inside it. */
    val onboardingIllustration = 160.dp
    val onboardingIcon = 80.dp

    /** Appointment QR code: large enough for a desk scanner. */
    val qrCode = 220.dp
}
