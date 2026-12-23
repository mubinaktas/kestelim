package app.kestelim.core

/**
 * The JVM target exists only to run the Compose UI accessibility tests (K-095); it is not shipped.
 * OpenStreetMap link so the function has a sensible value there.
 */
internal actual fun platformDirectionsUri(lat: Double, lng: Double, encodedLabel: String): String =
    "https://www.openstreetmap.org/?mlat=$lat&mlon=$lng#map=17/$lat/$lng"

internal actual fun platformDirectionsToUri(encodedQuery: String): String = "https://www.google.com/maps/dir/?api=1&destination=$encodedQuery"

internal actual fun platformMapSearchUri(encodedQuery: String): String = "geo:0,0?q=$encodedQuery"
