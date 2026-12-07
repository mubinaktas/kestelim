package app.kestelim.core

/** What the app tells the API about the device (`devices` table). [platform] is ANDROID or IOS. */
data class PlatformInfo(
    val platform: String,
    val appVersion: String?,
    val model: String?,
)
