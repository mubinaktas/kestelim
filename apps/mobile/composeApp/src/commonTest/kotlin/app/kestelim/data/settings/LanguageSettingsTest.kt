package app.kestelim.data.settings

import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals

class LanguageSettingsTest {
    @Test
    fun turkishByDefaultAndTheChoiceIsKept() {
        val prefs = InMemoryKeyValueStore()
        assertEquals(AppLanguage.TR, LanguageSettings(prefs).state.value)
        LanguageSettings(prefs).set(AppLanguage.EN)
        assertEquals(AppLanguage.EN, LanguageSettings(prefs).state.value)
    }

    @Test
    fun unknownStoredValueFallsBackToTurkish() {
        val prefs = InMemoryKeyValueStore().apply { putString("settings.language", "xx") }
        assertEquals(AppLanguage.TR, LanguageSettings(prefs).state.value)
    }
}
