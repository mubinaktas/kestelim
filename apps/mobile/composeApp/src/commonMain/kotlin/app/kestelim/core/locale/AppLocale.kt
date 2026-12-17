package app.kestelim.core.locale

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ProvidedValue

/**
 * In-app language override for Compose resources (CLAUDE.md §9 "Çok dilli", K-135). Compose
 * Multiplatform picks `values-<lang>/strings.xml` from the platform locale; this replaces that locale
 * for the app only (the documented CMP pattern): Android swaps the Configuration's locale, iOS sets
 * `AppleLanguages`, the JVM test target sets `Locale.default`.
 */
expect object LocalAppLocale {
    val current: String @Composable get

    /** [value] is a language tag such as "tr" or "en". */
    @Composable
    infix fun provides(value: String): ProvidedValue<*>
}
