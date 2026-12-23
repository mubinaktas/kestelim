package app.kestelim.core

internal actual fun platformDirectionsUri(lat: Double, lng: Double, encodedLabel: String): String =
    "https://www.google.com/maps/dir/?api=1&destination=$lat,$lng"

internal actual fun platformDirectionsToUri(encodedQuery: String): String = "https://www.google.com/maps/dir/?api=1&destination=$encodedQuery"

internal actual fun platformMapSearchUri(encodedQuery: String): String = "https://www.google.com/maps/search/?api=1&query=$encodedQuery"
