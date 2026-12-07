package app.kestelim.ui.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/** A background and the text/icon colour used on it. */
@Immutable
data class ToneColors(val container: Color, val onContainer: Color)

/**
 * Semantic status colours. A status is never shown by colour alone: components pair it
 * with an icon and a text label (CLAUDE.md §9, colour-blind users).
 */
@Immutable
data class StatusColors(
    val info: ToneColors,
    val success: ToneColors,
    val warning: ToneColors,
    val error: ToneColors,
    val neutral: ToneColors,
)

internal val LightStatusColors = StatusColors(
    info = ToneColors(Sky90, Sky10),
    success = ToneColors(SuccessContainerLight, OnSuccessContainerLight),
    warning = ToneColors(WarningContainerLight, OnWarningContainerLight),
    error = ToneColors(Error90, Error10),
    neutral = ToneColors(NeutralVariant90, NeutralVariant30),
)

internal val DarkStatusColors = StatusColors(
    info = ToneColors(Sky30, Sky90),
    success = ToneColors(SuccessContainerDark, OnSuccessContainerDark),
    warning = ToneColors(WarningContainerDark, OnWarningContainerDark),
    error = ToneColors(Error30, Error90),
    neutral = ToneColors(NeutralVariant30, NeutralVariant80),
)

val LocalStatusColors = staticCompositionLocalOf { LightStatusColors }
