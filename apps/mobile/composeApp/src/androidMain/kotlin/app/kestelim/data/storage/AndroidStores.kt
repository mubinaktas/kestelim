package app.kestelim.data.storage

import android.content.Context
import androidx.core.content.edit
import app.kestelim.data.auth.KeystoreCrypto

/** Values are AES-GCM encrypted with a non-exportable Android Keystore key before they touch disk. */
class AndroidSecureStore(
    context: Context,
    private val crypto: KeystoreCrypto = KeystoreCrypto(),
) : KeyValueStore {

    private val prefs = context.getSharedPreferences("kestelim_secure", Context.MODE_PRIVATE)

    /** Returns null when the value cannot be decrypted (e.g. key invalidated); callers treat it as missing. */
    override fun getString(key: String): String? = prefs.getString(key, null)?.let(crypto::decrypt)

    override fun putString(key: String, value: String) {
        prefs.edit { putString(key, crypto.encrypt(value)) }
    }

    override fun remove(key: String) {
        prefs.edit { remove(key) }
    }
}

/** Non-secret app state (installation id). Excluded from backup like everything else (allowBackup=false). */
class AndroidPrefsStore(context: Context) : KeyValueStore {

    private val prefs = context.getSharedPreferences("kestelim_prefs", Context.MODE_PRIVATE)

    override fun getString(key: String): String? = prefs.getString(key, null)

    override fun putString(key: String, value: String) {
        prefs.edit { putString(key, value) }
    }

    override fun remove(key: String) {
        prefs.edit { remove(key) }
    }
}
