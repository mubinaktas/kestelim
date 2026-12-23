package app.kestelim.web.source

/** An account of the municipality, as its page writes it. [iban] keeps the spaces of the page. */
data class BankAccount(val bank: String, val iban: String, val holder: String?)

/** The page is one table with a column for each bank: its name, its IBAN, whose account it is (K-230). */
internal object BankAccounts {
    /** Null unless every IBAN is found and its check digits are right: a wrong number must never be offered for copying. */
    fun of(page: SitePage): List<BankAccount>? {
        val table = page.tables.singleOrNull() ?: return null
        val rows = (if (table.headers.isEmpty()) emptyList() else listOf(table.headers)) + table.rows
        val width = rows.firstOrNull()?.size ?: return null
        val at = rows.indexOfFirst { r -> r.any { IBAN.containsMatchIn(it) } }
        if (at < 1 || rows.any { it.size != width }) return null
        return (0 until width).map { c ->
            val iban = IBAN.find(rows[at][c])?.value?.trim()?.takeIf(::isValid) ?: return null
            BankAccount(rows[at - 1][c].ifBlank { return null }, iban, rows.getOrNull(at + 1)?.get(c)?.ifBlank { null })
        }
    }

    /** ISO 13616: the first four signs moved to the end, letters as numbers, the remainder by 97 is 1. */
    fun isValid(iban: String): Boolean {
        val s = iban.filterNot(Char::isWhitespace)
        if (s.length != 26 || !s.startsWith("TR") || !s.drop(2).all { it in '0'..'9' }) return false
        return (s.drop(4) + s.take(4)).fold(0) { rest, c -> if (c.isLetter()) (rest * 100 + (c - 'A' + 10)) % 97 else (rest * 10 + (c - '0')) % 97 } == 1
    }

    private val IBAN = Regex("TR\\d{2}(\\s?\\d{4}){5}\\s?\\d{2}")
}
