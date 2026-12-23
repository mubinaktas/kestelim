package app.kestelim.core

/** Apple Maps with driving directions from the current location. */
internal actual fun platformDirectionsUri(lat: Double, lng: Double, encodedLabel: String): String =
    "https://maps.apple.com/?daddr=$lat,$lng&q=$encodedLabel"

internal actual fun platformDirectionsToUri(encodedQuery: String): String = "https://maps.apple.com/?daddr=$encodedQuery"

internal actual fun platformMapSearchUri(encodedQuery: String): String = "https://maps.apple.com/?q=$encodedQuery"
