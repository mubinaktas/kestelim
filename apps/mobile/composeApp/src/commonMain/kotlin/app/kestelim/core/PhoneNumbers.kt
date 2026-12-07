package app.kestelim.core

/**
 * Mirrors the API's `normalizeTrMobile` (apps/api/src/common/phone.ts) so the user gets instant
 * feedback; the server remains the authority. Turkish mobile numbers only (docs/KARARLAR.md K-008).
 */
object PhoneNumbers {
    private val separators = Regex("[\\s\\-().]")
    private val nationalMobile = Regex("^5\\d{9}$")

    fun normalizeTrMobile(input: String): String? {
        val trimmed = input.trim()
        val hasPlus = trimmed.startsWith("+")
        val digits = trimmed.replace(separators, "").removePrefix("+")
        if (digits.isEmpty() || !digits.all { it.isDigit() }) return null

        val national = when {
            hasPlus || digits.startsWith("90") -> {
                if (!digits.startsWith("90")) return null
                digits.substring(2)
            }
            digits.startsWith("0") -> digits.substring(1)
            else -> digits
        }
        return if (nationalMobile.matches(national)) "+90$national" else null
    }

    /** "+905321234567" → "0532 123 45 67" for display. */
    fun formatForDisplay(e164: String): String {
        val n = e164.removePrefix("+90")
        if (n.length != 10) return e164
        return "0${n.substring(0, 3)} ${n.substring(3, 6)} ${n.substring(6, 8)} ${n.substring(8, 10)}"
    }
}
