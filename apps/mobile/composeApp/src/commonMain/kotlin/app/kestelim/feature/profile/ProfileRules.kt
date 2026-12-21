package app.kestelim.feature.profile

/** Version of the KVKK notice text bundled in strings.xml (`kvkk_*`). Bump both together. */
const val KVKK_NOTICE_VERSION = "1.0"

object ProfileRules {
    // Not NAME_MAX: that is a C macro in the iOS SDK and breaks the generated framework header.
    const val NAME_MIN_LENGTH = 2
    const val NAME_MAX_LENGTH = 100

    /**
     * Same rule as the API (UpdateProfileDto): 2–100 characters, starts with a letter, then
     * letters, spaces, dots, apostrophes and hyphens. Written without regex classes so it
     * behaves the same on Android and iOS.
     */
    fun isValidName(input: String): Boolean {
        val name = input.trim()
        if (name.length !in NAME_MIN_LENGTH..NAME_MAX_LENGTH) return false
        if (!name.first().isLetter()) return false
        return name.all { it.isLetter() || it in " .'-" }
    }
}
