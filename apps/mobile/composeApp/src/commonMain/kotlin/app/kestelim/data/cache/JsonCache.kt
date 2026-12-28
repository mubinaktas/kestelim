package app.kestelim.data.cache

import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.storage.KeyValueStore
import kotlin.time.Clock
import kotlin.time.Duration
import kotlin.time.Instant
import kotlinx.serialization.KSerializer
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

/**
 * Last successful answer of a read-only endpoint, kept so that pharmacies, markets and emergency
 * numbers still show without internet (CLAUDE.md §6.5, §9). Stored as JSON in the plain
 * key-value store: the data is public, small and replaced on every successful load
 * (docs/KARARLAR.md K-060). Room can replace this once lists grow.
 */
class JsonCache(private val store: KeyValueStore, private val clock: Clock = Clock.System) {

    /** A phone with no room left keeps nothing; the answer just read is still shown (K-266). */
    fun <T> write(key: String, serializer: KSerializer<T>, value: T) {
        try {
            val envelope = Envelope(clock.now().toEpochMilliseconds(), ApiJson.encodeToJsonElement(serializer, value))
            store.putString(prefixed(key), ApiJson.encodeToString(Envelope.serializer(), envelope))
        } catch (e: Exception) {
            // Nothing to tell the user: only the offline copy is missing.
        }
    }

    /** Null when nothing was saved or the saved shape no longer matches (e.g. after an app update). */
    fun <T> read(key: String, serializer: KSerializer<T>): Cached<T>? = try {
        store.getString(prefixed(key))?.let { raw ->
            val envelope = ApiJson.decodeFromString(Envelope.serializer(), raw)
            Cached(ApiJson.decodeFromJsonElement(serializer, envelope.payload), Instant.fromEpochMilliseconds(envelope.savedAtMs))
        }
    } catch (e: Exception) {
        store.remove(prefixed(key))
        null
    }

    fun remove(key: String) = store.remove(prefixed(key))

    @Serializable
    private data class Envelope(val savedAtMs: Long, val payload: JsonElement)

    private fun prefixed(key: String) = "cache.$key"
}

data class Cached<T>(val value: T, val savedAt: Instant)

/**
 * Whether a copy of [savedAt] is younger than [maxAge]. A copy "from the future" (the phone's clock was wrong when it was
 * saved, or is now) is not: it would count as fresh until that day comes, and a week-old pharmacy would be shown (K-266).
 */
fun Clock.isFresh(savedAt: Instant, maxAge: Duration): Boolean = (now() - savedAt).let { it >= Duration.ZERO && it < maxAge }

/**
 * Result of "fetch, fall back to the last saved copy". [error] is set when the network call
 * failed; then [value] (if any) is the saved copy from [savedAt].
 */
data class CachedResult<T>(
    val value: T?,
    val savedAt: Instant?,
    val error: ApiError?,
) {
    val isFromCache: Boolean get() = error != null && value != null
}

/** Fetches with [fetch]; on success saves the answer, on failure returns the saved copy (if any). */
suspend fun <T> JsonCache.fetchOrCached(
    key: String,
    serializer: KSerializer<T>,
    clock: Clock,
    fetch: suspend () -> ApiResult<T>,
): CachedResult<T> = when (val result = fetch()) {
    is ApiResult.Success -> {
        write(key, serializer, result.value)
        CachedResult(result.value, clock.now(), error = null)
    }
    is ApiResult.Failure -> {
        val saved = read(key, serializer)
        CachedResult(saved?.value, saved?.savedAt, result.error)
    }
}
