package app.kestelim.core.locale

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ProvidedValue
import androidx.compose.runtime.staticCompositionLocalOf
import platform.Foundation.NSLocale
import platform.Foundation.NSUserDefaults
import platform.Foundation.preferredLanguages

actual object LocalAppLocale {
    private const val LANGUAGES_KEY = "AppleLanguages"
    private val systemDefault: String = NSLocale.preferredLanguages.firstOrNull() as? String ?: "tr"
    private val Local = staticCompositionLocalOf { systemDefault }

    actual val current: String
        @Composable get() = Local.current

    @Composable
    actual infix fun provides(value: String): ProvidedValue<*> {
        NSUserDefaults.standardUserDefaults.setObject(listOf(value), LANGUAGES_KEY)
        return Local.provides(value)
    }
}
