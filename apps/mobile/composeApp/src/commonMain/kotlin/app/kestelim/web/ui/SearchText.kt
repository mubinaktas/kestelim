package app.kestelim.web.ui

/** Forgiving search for Turkish text: ignores case and lets people type without Turkish letters ("muhtarlik", "ihale"). */
internal object SearchText {
    fun matches(text: String, query: String): Boolean {
        val words = fold(query).split(' ').filter { it.isNotEmpty() }
        val folded = fold(text)
        return words.isNotEmpty() && words.all { it in folded }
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
