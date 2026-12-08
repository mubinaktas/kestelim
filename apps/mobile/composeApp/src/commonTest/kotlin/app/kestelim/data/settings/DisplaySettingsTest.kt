package app.kestelim.data.settings

import app.kestelim.feature.home.QuickAction
import app.kestelim.feature.home.SENIOR_ACTIONS
import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class DisplaySettingsTest {

    @Test
    fun choicesSurviveARestart() {
        val prefs = InMemoryKeyValueStore()
        val first = DisplaySettings(prefs)
        assertEquals(DisplayPrefs(), first.state.value)

        first.setLargeText(true)
        first.setSeniorMode(true)

        val again = DisplaySettings(prefs)
        assertTrue(again.state.value.largeText && again.state.value.seniorMode)
        again.setSeniorMode(false)
        assertFalse(DisplaySettings(prefs).state.value.seniorMode)
    }

    @Test
    fun largeTextAddsToTheSystemSizeWithinTheTestedLimit() {
        assertEquals(1.0f, DisplaySettings.fontScale(1.0f, largeText = false))
        assertEquals(1.3f, DisplaySettings.fontScale(1.0f, largeText = true), 0.001f)
        assertEquals(1.95f, DisplaySettings.fontScale(1.5f, largeText = true), 0.001f)
        assertEquals(2.0f, DisplaySettings.fontScale(1.8f, largeText = true), "capped at 200 %")
        assertEquals(2.4f, DisplaySettings.fontScale(2.4f, largeText = true), "never smaller than the user's own system choice")
    }

    @Test
    fun seniorHomeHasTheFourButtonsFromTheBrief() {
        // CLAUDE.md §9: Randevu, Şikayet, Eczane, Pazar.
        assertEquals(listOf(QuickAction.APPOINTMENT, QuickAction.COMPLAINT, QuickAction.PHARMACY, QuickAction.MARKET), SENIOR_ACTIONS)
    }
}
