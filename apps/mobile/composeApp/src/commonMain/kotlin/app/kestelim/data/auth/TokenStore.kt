package app.kestelim.data.auth

import app.kestelim.data.storage.KeyValueStore
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

data class StoredTokens(val accessToken: String, val refreshToken: String)

interface TokenStore {
    val isLoggedIn: StateFlow<Boolean>
    suspend fun save(tokens: StoredTokens)
    suspend fun read(): StoredTokens?
    suspend fun clear()
}

/**
 * Keeps tokens only in the platform's secure store (Android Keystore / iOS Keychain, CLAUDE.md §10.2).
 *
 * [startFresh] wipes leftovers on the first launch after an install: iOS keeps Keychain items
 * after the app is deleted, and a reinstalled app must not silently reuse an old session.
 */
class SecureTokenStore(
    private val store: KeyValueStore,
    startFresh: Boolean = false,
) : TokenStore {

    private val mutex = Mutex()
    private val loggedIn: MutableStateFlow<Boolean>

    init {
        if (startFresh) {
            store.remove(ACCESS)
            store.remove(REFRESH)
        }
        loggedIn = MutableStateFlow(store.getString(REFRESH) != null)
    }

    override val isLoggedIn: StateFlow<Boolean> = loggedIn.asStateFlow()

    override suspend fun save(tokens: StoredTokens) = mutex.withLock {
        store.putString(ACCESS, tokens.accessToken)
        store.putString(REFRESH, tokens.refreshToken)
        loggedIn.value = true
    }

    override suspend fun read(): StoredTokens? = mutex.withLock {
        val access = store.getString(ACCESS)
        val refresh = store.getString(REFRESH)
        if (access != null && refresh != null) {
            StoredTokens(access, refresh)
        } else {
            // Unreadable (e.g. key invalidated) or half-written: treat as logged out.
            loggedIn.value = false
            null
        }
    }

    override suspend fun clear() = mutex.withLock {
        store.remove(ACCESS)
        store.remove(REFRESH)
        loggedIn.value = false
    }

    private companion object {
        const val ACCESS = "access_token"
        const val REFRESH = "refresh_token"
    }
}

/** Random id created once per install; lets the server keep one `devices` row per install. */
class InstallationIdProvider(private val prefs: KeyValueStore) {

    /** True until the id has been created, i.e. on the first launch after an install. */
    val isFreshInstall: Boolean = prefs.getString(KEY) == null

    @OptIn(ExperimentalUuidApi::class)
    fun get(): String = prefs.getString(KEY) ?: Uuid.random().toString().also { prefs.putString(KEY, it) }

    private companion object {
        const val KEY = "installation_id"
    }
}
