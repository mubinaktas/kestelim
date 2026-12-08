package app.kestelim.feature.profile

/** Version of the KVKK notice text bundled in strings.xml (`kvkk_*`). Bump both together. */
const val KVKK_NOTICE_VERSION = "1.0"

object ProfileRules {
    const val NAME_MIN = 2
    const val NAME_MAX = 100

    /**
     * Same rule as the API (UpdateProfileDto): 2–100 characters, starts with a letter, then
     * letters, spaces, dots, apostrophes and hyphens. Written without regex classes so it
     * behaves the same on Android and iOS.
     */
    fun isValidName(input: String): Boolean {
        val name = input.trim()
        if (name.length !in NAME_MIN..NAME_MAX) return false
        if (!name.first().isLetter()) return false
        return name.all { it.isLetter() || it in " .'-" }
    }
}
