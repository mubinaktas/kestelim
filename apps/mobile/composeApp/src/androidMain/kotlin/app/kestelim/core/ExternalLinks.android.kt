package app.kestelim.core

/** geo: lets the user pick Google Maps, Yandex Maps or another installed map app. */
internal actual fun platformDirectionsUri(lat: Double, lng: Double, encodedLabel: String): String =
    "geo:0,0?q=$lat,$lng($encodedLabel)"

internal actual fun platformDirectionsToUri(encodedQuery: String): String = "https://www.google.com/maps/dir/?api=1&destination=$encodedQuery"

internal actual fun platformMapSearchUri(encodedQuery: String): String = "geo:0,0?q=$encodedQuery"
