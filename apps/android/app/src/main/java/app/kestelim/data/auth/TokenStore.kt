package app.kestelim.data.auth

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

data class StoredTokens(val accessToken: String, val refreshToken: String)

interface TokenStore {
    val isLoggedIn: Flow<Boolean>
    suspend fun save(tokens: StoredTokens)
    suspend fun read(): StoredTokens?
    suspend fun clear()
}

/** Tokens are encrypted with a Keystore key before they touch disk. */
@Singleton
class SecureTokenStore @Inject constructor(
    private val dataStore: DataStore<Preferences>,
    private val crypto: KeystoreCrypto,
) : TokenStore {

    override val isLoggedIn: Flow<Boolean> = dataStore.data.map { it[REFRESH] != null }

    override suspend fun save(tokens: StoredTokens) {
        dataStore.edit {
            it[ACCESS] = crypto.encrypt(tokens.accessToken)
            it[REFRESH] = crypto.encrypt(tokens.refreshToken)
        }
    }

    override suspend fun read(): StoredTokens? {
        val prefs = dataStore.data.first()
        val access = prefs[ACCESS]?.let(crypto::decrypt)
        val refresh = prefs[REFRESH]?.let(crypto::decrypt)
        return if (access != null && refresh != null) StoredTokens(access, refresh) else null
    }

    override suspend fun clear() {
        dataStore.edit {
            it.remove(ACCESS)
            it.remove(REFRESH)
        }
    }

    private companion object {
        val ACCESS = stringPreferencesKey("access_token_enc")
        val REFRESH = stringPreferencesKey("refresh_token_enc")
    }
}

/** Random id created once per install; lets the server keep one `devices` row per install. */
@Singleton
class InstallationIdProvider @Inject constructor(
    private val dataStore: DataStore<Preferences>,
) {
    suspend fun get(): String {
        dataStore.data.first()[KEY]?.let { return it }
        val created = UUID.randomUUID().toString()
        dataStore.edit { if (it[KEY] == null) it[KEY] = created }
        return dataStore.data.first()[KEY] ?: created
    }

    private companion object {
        val KEY = stringPreferencesKey("installation_id")
    }
}
