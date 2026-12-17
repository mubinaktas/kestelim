package app.kestelim.data.outage

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock

interface OutageRepository {
    /** Saved per neighbourhood ("all" when null) for offline use. */
    suspend fun outages(neighborhoodId: String?): CachedResult<OutagePageDto>

    /** Fresh, or from a saved list when offline. */
    suspend fun outage(id: String): CachedResult<OutageDto>
}

class NetworkOutageRepository(
    private val api: OutageApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : OutageRepository {

    override suspend fun outages(neighborhoodId: String?): CachedResult<OutagePageDto> {
        val result = cache.fetchOrCached(key(neighborhoodId), OutagePageDto.serializer(), clock) { apiCall { api.outages(neighborhoodId) } }
        // The detail screen falls back to whichever list was shown last.
        if (result.error == null) result.value?.let { cache.write(LAST, OutagePageDto.serializer(), it) }
        return result
    }

    override suspend fun outage(id: String): CachedResult<OutageDto> = when (val r = apiCall { api.outage(id) }) {
        is ApiResult.Success -> CachedResult(r.value, clock.now(), null)
        is ApiResult.Failure -> {
            val page = cache.read(LAST, OutagePageDto.serializer())
            val saved = page?.value?.items?.firstOrNull { it.id == id }
            CachedResult(saved, page?.savedAt.takeIf { saved != null }, r.error)
        }
    }

    private fun key(neighborhoodId: String?) = "outages." + (neighborhoodId ?: "all")

    private companion object {
        const val LAST = "outages.lastShown"
    }
}
