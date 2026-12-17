package app.kestelim.i18n

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.key
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.a11y.A11yHost
import app.kestelim.core.locale.LocalAppLocale
import app.kestelim.feature.services.ServicesScreen
import java.util.Locale
import kotlin.test.AfterTest
import kotlin.test.Test

/** The in-app language override really changes the strings Compose resources resolve (K-135). */
@OptIn(ExperimentalTestApi::class)
class LanguageSwitchTest {
    private val original = Locale.getDefault()

    @AfterTest
    fun restore() = Locale.setDefault(original)

    private fun render(tag: String, expected: String, fallback: String) = runComposeUiTest {
        setContent {
            CompositionLocalProvider(LocalAppLocale provides tag) {
                key(tag) { A11yHost(language = tag) { ServicesScreen(onOpen = {}) } }
            }
        }
        waitForIdle()
        onNodeWithText(expected).assertExists()
        // Not yet translated: shows the Turkish text instead of an empty row.
        onNodeWithText(fallback, substring = true).assertExists()
    }

    @Test
    fun englishShowsTranslatedTitlesAndFallsBackToTurkish() =
        render("en", expected = "Services", fallback = "Bugün nöbette olan eczaneler")

    @Test
    fun turkishIsTheSource() = render("tr", expected = "Hizmetler", fallback = "Bugün nöbette olan eczaneler")
}
