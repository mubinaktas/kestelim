package app.kestelim.core.locale

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ProvidedValue
import androidx.compose.runtime.staticCompositionLocalOf
import java.util.Locale

// JVM target: accessibility tests only (K-095).
actual object LocalAppLocale {
    private val Local = staticCompositionLocalOf { Locale.getDefault().toLanguageTag() }

    actual val current: String
        @Composable get() = Local.current

    @Composable
    actual infix fun provides(value: String): ProvidedValue<*> {
        Locale.setDefault(Locale.forLanguageTag(value))
        return Local.provides(value)
    }
}
