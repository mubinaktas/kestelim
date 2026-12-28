package app.kestelim.web.request

/** What the citizen fills in before writing to the municipality (K-247). No identity number, no birth date. */
data class Report(
    val topic: String,
    val neighbourhood: String,
    val where: String,
    val text: String,
    val name: String,
    val phone: String,
    /** Marked on the map, as "latitude,longitude"; empty when it was not. */
    val spot: String = "",
) {
    /** What is missing, in the order of the form. */
    val missing: List<Field>
        get() = buildList {
            if (topic.isBlank()) add(Field.TOPIC)
            if (neighbourhood.isBlank()) add(Field.NEIGHBOURHOOD)
            if (text.trim().length < MIN_TEXT) add(Field.TEXT)
            if (name.trim().length < 3) add(Field.NAME)
            if (phone.isNotBlank() && phone.count(Char::isDigit) !in 10..12) add(Field.PHONE)
        }

    enum class Field { TOPIC, NEIGHBOURHOOD, TEXT, NAME, PHONE }

    /** In Turkish whatever the phone's language: the municipality reads it. */
    val subject: String get() = "$topic – ${neighbourhood.trim()}"

    fun body(photos: Int = 0, videos: Int = 0): String = buildString {
        appendLine("Kestel Belediyesi’ne,")
        appendLine()
        appendLine("Konu: $topic")
        appendLine("Mahalle: ${neighbourhood.trim()}")
        if (where.isNotBlank()) appendLine("Yer tarifi: ${where.trim()}")
        if (spot.isNotEmpty()) appendLine("Haritadaki yeri: ${mapAddress(spot)}")
        appendLine()
        appendLine(text.trim())
        val files = listOfNotNull(photos.takeIf { it > 0 }?.let { "$it fotoğraf" }, videos.takeIf { it > 0 }?.let { "$it video" })
        if (files.isNotEmpty()) {
            appendLine()
            appendLine("Ek: ${files.joinToString(", ")}")
        }
        appendLine()
        appendLine("Ad soyad: ${name.trim()}")
        if (phone.isNotBlank()) appendLine("Telefon: ${phone.trim()}")
    }.trimEnd()

    companion object {
        fun mapAddress(spot: String) = "https://www.google.com/maps/search/?api=1&query=$spot"

        const val MIN_TEXT = 10

        /** What the municipality's inbox takes. */
        const val MAX_TEXT = 4000
        const val MAX_WHERE = 300
        const val MAX_NAME = 120

        /** Mail services refuse a message of more than about 25 MB once the files are encoded for it. */
        const val MAX_BYTES = 17L * 1024 * 1024
        const val MAX_FILES = 5
        const val VIDEO_SECONDS = 20
    }
}
