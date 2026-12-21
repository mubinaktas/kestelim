package app.kestelim.feature.onboarding

import app.kestelim.data.storage.KeyValueStore

/** Remembers on this phone that the 3-page introduction was shown once (not a secret, plain prefs). */
class OnboardingState(private val prefs: KeyValueStore) {
    val isSeen: Boolean get() = prefs.getString(KEY) == "1"

    fun markSeen() = prefs.putString(KEY, "1")

    private companion object {
        const val KEY = "onboarding_seen"
    }
}

/** Page arithmetic for the introduction, kept out of the UI so it is unit tested. */
object OnboardingPages {
    const val COUNT = 3

    fun isLast(index: Int): Boolean = index >= COUNT - 1

    fun next(index: Int): Int = (index + 1).coerceAtMost(COUNT - 1)
}
