package app.kestelim.web.ui

/** Forgiving search for Turkish text: ignores case and lets people type without Turkish letters ("muhtarlik", "ihale"). */
internal object SearchText {
    fun matches(text: String, query: String): Boolean {
        val words = fold(query).split(' ').filter { it.isNotEmpty() }
        val folded = fold(text)
        return words.isNotEmpty() && words.all { it in folded || softened(it)?.let(folded::contains) == true }
    }

    /** 0: [title] is what was asked for, 1: it begins with it, 2: it only holds it. Smaller comes first (K-234). */
    fun rank(title: String, query: String): Int {
        val (name, asked) = fold(title).trim() to fold(query).trim()
        return when { name == asked -> 0; name.startsWith(asked) -> 1; else -> 2 }
    }

    /** "müftülük" is written "müftülüğü" with an ending, "kitap" "kitabı", "sokak" "sokağı" (K-232). Letters are already folded. */
    private fun softened(word: String): String? {
        if (word.length < 4) return null
        val soft = when (word.last()) { 'k' -> 'g'; 'p' -> 'b'; 't' -> 'd'; else -> return null }
        return word.dropLast(1) + soft
    }

    fun fold(text: String): String = buildString(text.length) {
        text.forEach { c ->
            append(
                when (c) {
                    'İ', 'I', 'ı', 'î', 'Î' -> 'i'
                    'ş', 'Ş' -> 's'
                    'ğ', 'Ğ' -> 'g'
                    'ü', 'Ü', 'û', 'Û' -> 'u'
                    'ö', 'Ö' -> 'o'
                    'ç', 'Ç' -> 'c'
                    'â', 'Â' -> 'a'
                    else -> c.lowercaseChar()
                },
            )
        }
    }
}
