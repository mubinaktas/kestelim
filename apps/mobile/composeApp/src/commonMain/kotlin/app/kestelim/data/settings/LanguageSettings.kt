package app.kestelim.data.settings

import app.kestelim.data.storage.KeyValueStore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * App language (K-135). Turkish is the default whatever the phone's language: other languages are
 * partial and fall back to Turkish text per string, so following the phone could mix languages
 * unexpectedly. The user opts in from Profil > Dil.
 */
enum class AppLanguage(val tag: String) {
    TR("tr"),
    EN("en"),
    ;

    companion object {
        val DEFAULT = TR
        fun fromTag(tag: String?) = entries.firstOrNull { it.tag == tag } ?: DEFAULT
    }
}

class LanguageSettings(private val prefs: KeyValueStore) {
    private val _state = MutableStateFlow(AppLanguage.fromTag(prefs.getString(KEY)))
    val state: StateFlow<AppLanguage> = _state.asStateFlow()

    fun set(language: AppLanguage) {
        prefs.putString(KEY, language.tag)
        _state.value = language
    }

    private companion object {
        const val KEY = "settings.language"
    }
}
