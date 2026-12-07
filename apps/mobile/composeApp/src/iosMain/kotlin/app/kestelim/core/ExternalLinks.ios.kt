package app.kestelim.core

/** Apple Maps with driving directions from the current location. */
internal actual fun platformDirectionsUri(lat: Double, lng: Double, encodedLabel: String): String =
    "https://maps.apple.com/?daddr=$lat,$lng&q=$encodedLabel"
