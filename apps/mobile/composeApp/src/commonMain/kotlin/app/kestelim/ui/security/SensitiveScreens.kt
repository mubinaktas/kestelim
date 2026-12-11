package app.kestelim.ui.security

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update

/**
 * Counts the sensitive screens on screen (CLAUDE.md §10.2, K-094). While at least one is shown,
 * Android sets FLAG_SECURE (no screenshots, blank app-switcher preview) and iOS covers the window
 * when the app goes to the app switcher. A counter, not a flag: during navigation transitions the
 * next screen enters before the previous one leaves.
 */
class SensitiveScreenTracker {
    private val count = MutableStateFlow(0)

    val isActive: Boolean get() = count.value > 0

    fun activeFlow() = count.asStateFlow().map { it > 0 }

    fun enter() = count.update { it + 1 }

    fun exit() = count.update { (it - 1).coerceAtLeast(0) }

    internal val countForTest: StateFlow<Int> get() = count.asStateFlow()
}

/** Process-wide tracker read by the platform entry points (MainActivity, MainViewController). */
val SensitiveScreens = SensitiveScreenTracker()

/** Marks the calling screen as sensitive for as long as it is in the composition. */
@Composable
fun SensitiveScreen(tracker: SensitiveScreenTracker = SensitiveScreens) {
    DisposableEffect(tracker) {
        tracker.enter()
        onDispose { tracker.exit() }
    }
}
