package app.kestelim.data.auth

import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest

class SecureTokenStoreTest {

    @Test
    fun saveReadClearRoundTrip() = runTest {
        val store = SecureTokenStore(InMemoryKeyValueStore())
        assertFalse(store.isLoggedIn.value)

        store.save(StoredTokens("acc", "ref"))
        assertTrue(store.isLoggedIn.value)
        assertEquals(StoredTokens("acc", "ref"), store.read())

        store.clear()
        assertFalse(store.isLoggedIn.value)
        assertNull(store.read())
    }

    @Test
    fun existingSessionSurvivesRestart() = runTest {
        val backing = InMemoryKeyValueStore(mapOf("access_token" to "acc", "refresh_token" to "ref"))

        val store = SecureTokenStore(backing, startFresh = false)

        assertTrue(store.isLoggedIn.value)
        assertEquals(StoredTokens("acc", "ref"), store.read())
    }

    @Test
    fun freshInstallWipesLeftoverTokens() = runTest {
        // iOS Keychain keeps items after the app is deleted; a reinstall must start logged out.
        val backing = InMemoryKeyValueStore(mapOf("access_token" to "acc", "refresh_token" to "ref"))

        val store = SecureTokenStore(backing, startFresh = true)

        assertFalse(store.isLoggedIn.value)
        assertNull(store.read())
        assertTrue(backing.values.isEmpty())
    }

    @Test
    fun halfWrittenOrUndecryptableTokensCountAsLoggedOut() = runTest {
        val backing = InMemoryKeyValueStore(mapOf("refresh_token" to "ref"))
        val store = SecureTokenStore(backing)

        assertNull(store.read())
        assertFalse(store.isLoggedIn.value)
    }

    @Test
    fun installationIdIsCreatedOnceAndMarksInstallAsSeen() {
        val prefs = InMemoryKeyValueStore()
        val first = InstallationIdProvider(prefs)
        assertTrue(first.isFreshInstall)

        val id = first.get()
        assertEquals(id, first.get())

        val afterRestart = InstallationIdProvider(prefs)
        assertFalse(afterRestart.isFreshInstall)
        assertEquals(id, afterRestart.get())
        assertNotEquals(id, InstallationIdProvider(InMemoryKeyValueStore()).get())
    }
}
