package app.kestelim.data.settings

import app.kestelim.data.storage.KeyValueStore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Accessibility choices made in the app (CLAUDE.md §9, K-092); stored on the phone only, also without login. */
data class DisplayPrefs(
    /** "Büyük yazı": on top of the phone's own font size setting. */
    val largeText: Boolean = false,
    /** "Yaşlı modu": the home screen starts with four large buttons. */
    val seniorMode: Boolean = false,
)

class DisplaySettings(private val prefs: KeyValueStore) {
    private val _state = MutableStateFlow(
        DisplayPrefs(
            largeText = prefs.getString(LARGE_TEXT) == "1",
            seniorMode = prefs.getString(SENIOR_MODE) == "1",
        ),
    )
    val state: StateFlow<DisplayPrefs> = _state.asStateFlow()

    fun setLargeText(on: Boolean) {
        prefs.putString(LARGE_TEXT, if (on) "1" else "0")
        _state.value = _state.value.copy(largeText = on)
    }

    fun setSeniorMode(on: Boolean) {
        prefs.putString(SENIOR_MODE, if (on) "1" else "0")
        _state.value = _state.value.copy(seniorMode = on)
    }

    companion object {
        private const val LARGE_TEXT = "display.largeText"
        private const val SENIOR_MODE = "display.seniorMode"

        /** In-app enlargement applied on top of the system setting. */
        const val LARGE_TEXT_FACTOR = 1.3f

        /**
         * Upper bound for the combined scale: Android allows 2.0 (200 %), our layouts are tested up to
         * that (CLAUDE.md §14); beyond it single words no longer fit a button.
         */
        const val MAX_FONT_SCALE = 2.0f

        fun fontScale(system: Float, largeText: Boolean): Float =
            if (largeText) (system * LARGE_TEXT_FACTOR).coerceAtMost(maxOf(MAX_FONT_SCALE, system)) else system
    }
}
