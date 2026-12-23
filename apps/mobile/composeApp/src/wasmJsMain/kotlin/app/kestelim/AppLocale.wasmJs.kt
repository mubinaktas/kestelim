package app.kestelim.core.locale

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ProvidedValue
import androidx.compose.runtime.staticCompositionLocalOf

/** Resources ask the browser for its languages; index.html answers with the one chosen here. */
actual object LocalAppLocale {
    private val Local = staticCompositionLocalOf { "tr" }
    actual val current: String
        @Composable get() = Local.current

    @Composable
    actual infix fun provides(value: String): ProvidedValue<*> {
        choose(value)
        return Local.provides(value)
    }
}

private fun choose(tag: String): Unit = js("{ window.kestelimLanguage = tag; }")
