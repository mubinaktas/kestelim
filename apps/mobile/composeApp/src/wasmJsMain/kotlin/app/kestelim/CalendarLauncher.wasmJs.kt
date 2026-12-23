package app.kestelim.core.calendar

import androidx.compose.runtime.Composable

// Used only by the earlier screens (AppEdition.LEGACY), which the browser version never shows (K-208).
@Composable
actual fun rememberCalendarLauncher(): CalendarLauncher = CalendarLauncher { false }
