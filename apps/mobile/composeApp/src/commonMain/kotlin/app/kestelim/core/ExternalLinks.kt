package app.kestelim.core

/**
 * Links handed to the platform (dialer, maps). Opened with Compose's UriHandler, which starts an
 * ACTION_VIEW intent on Android and UIApplication.openURL on iOS.
 */
object ExternalLinks {
    /** "tel:02241234567" — keeps only digits and a leading +, so "0224 123 45 67" works. */
    fun tel(number: String): String = "tel:" + number.filterIndexed { i, c -> c.isDigit() || (c == '+' && i == 0) }

    /** Directions to a point: Google/Yandex Maps chooser on Android, Apple Maps on iOS (CLAUDE.md §3.1). */
    fun directions(lat: Double, lng: Double, label: String): String = platformDirectionsUri(lat, lng, percentEncode(label))

    /** Looks an address up in the phone's map app, for places whose coordinates are not published. */
    fun mapSearch(address: String): String = platformMapSearchUri(percentEncode(address))

    /** For a place that only Google's map knows by its name; the same page on every phone. */
    fun googleSearch(name: String): String = "https://www.google.com/maps/search/?api=1&query=${percentEncode(name)}"

    /** The way from where the phone is to a place known by its name. */
    fun directionsTo(address: String): String = platformDirectionsToUri(percentEncode(address))

    /** RFC 3986 percent-encoding of UTF-8 bytes; unreserved characters stay as they are. */
    fun percentEncode(text: String): String = buildString {
        text.encodeToByteArray().forEach { byte ->
            val c = byte.toInt().toChar()
            if (byte >= 0 && (c.isLetterOrDigit() || c in "-._~")) {
                append(c)
            } else {
                append('%')
                append(HEX[(byte.toInt() shr 4) and 0xF])
                append(HEX[byte.toInt() and 0xF])
            }
        }
    }

    private const val HEX = "0123456789ABCDEF"
}

/** [encodedLabel] is already percent-encoded. */
internal expect fun platformDirectionsUri(lat: Double, lng: Double, encodedLabel: String): String

internal expect fun platformMapSearchUri(encodedQuery: String): String

internal expect fun platformDirectionsToUri(encodedQuery: String): String
