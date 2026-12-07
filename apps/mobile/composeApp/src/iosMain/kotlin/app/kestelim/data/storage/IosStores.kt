package app.kestelim.data.storage

import com.russhwolf.settings.ExperimentalSettingsApi
import com.russhwolf.settings.ExperimentalSettingsImplementation
import com.russhwolf.settings.KeychainSettings
import kotlinx.cinterop.ExperimentalForeignApi
import platform.Foundation.CFBridgingRetain
import platform.Foundation.NSUserDefaults
import platform.Security.kSecAttrAccessible
import platform.Security.kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
import platform.Security.kSecAttrService

/**
 * Tokens in the iOS Keychain (CLAUDE.md §10.2). "ThisDeviceOnly": items are not synced to iCloud
 * Keychain and are not restored onto another device from a backup.
 */
@OptIn(ExperimentalSettingsImplementation::class, ExperimentalSettingsApi::class, ExperimentalForeignApi::class)
class IosKeychainStore(service: String = "app.kestelim") : KeyValueStore {

    private val keychain = KeychainSettings(
        kSecAttrService to CFBridgingRetain(service),
        kSecAttrAccessible to kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    )

    override fun getString(key: String): String? = keychain.getStringOrNull(key)

    override fun putString(key: String, value: String) {
        keychain.putString(key, value)
    }

    override fun remove(key: String) {
        keychain.remove(key)
    }
}

/** Non-secret app state (installation id). Deleted together with the app, unlike Keychain items. */
class IosUserDefaultsStore(
    private val defaults: NSUserDefaults = NSUserDefaults.standardUserDefaults,
) : KeyValueStore {

    override fun getString(key: String): String? = defaults.stringForKey(key)

    override fun putString(key: String, value: String) {
        defaults.setObject(value, forKey = key)
    }

    override fun remove(key: String) {
        defaults.removeObjectForKey(key)
    }
}
