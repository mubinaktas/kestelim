package app.kestelim.data.storage

/**
 * Small synchronous key-value storage, implemented per platform:
 * - secure store: Android Keystore-encrypted prefs / iOS Keychain (tokens),
 * - plain store: SharedPreferences / NSUserDefaults (non-secret flags such as the installation id).
 */
interface KeyValueStore {
    fun getString(key: String): String?
    fun putString(key: String, value: String)
    fun remove(key: String)
}
