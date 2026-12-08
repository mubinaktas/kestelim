package app.kestelim.data.cache

import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.Serializable

@Serializable
private data class Item(val name: String)

class JsonCacheTest {
    private val store = InMemoryKeyValueStore()
    private val clock = FakeClock(instant("2026-12-08T05:30:00Z"))
    private val cache = JsonCache(store, clock)
    private val offline = ApiError(ApiError.Kind.NETWORK)

    @Test
    fun successIsSavedAndFailureReturnsTheSavedCopyWithItsTime() = runTest {
        val fresh = cache.fetchOrCached("k", Item.serializer(), clock) { ApiResult.Success(Item("a")) }
        assertEquals(Item("a"), fresh.value)
        assertFalse(fresh.isFromCache)

        clock.advance(3.hours)
        val fallback = cache.fetchOrCached("k", Item.serializer(), clock) { ApiResult.Failure(offline) }

        assertEquals(Item("a"), fallback.value)
        assertEquals(instant("2026-12-08T05:30:00Z"), fallback.savedAt)
        assertEquals(offline, fallback.error)
        assertTrue(fallback.isFromCache)
    }

    @Test
    fun failureWithoutSavedCopyHasNoValue() = runTest {
        val result = cache.fetchOrCached("k", Item.serializer(), clock) { ApiResult.Failure(offline) }
        assertNull(result.value)
        assertFalse(result.isFromCache)
    }

    @Test
    fun corruptEntryIsDroppedInsteadOfCrashing() {
        store.putString("cache.k", "{not json")
        assertNull(cache.read("k", Item.serializer()))
        assertNull(store.getString("cache.k"))
    }
}
