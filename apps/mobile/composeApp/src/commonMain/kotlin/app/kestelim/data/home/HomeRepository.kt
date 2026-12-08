package app.kestelim.data.home

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock

interface HomeRepository {
    suspend fun summary(neighborhoodId: String? = null): CachedResult<HomeSummaryDto>
}

class NetworkHomeRepository(
    private val api: HomeApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : HomeRepository {
    override suspend fun summary(neighborhoodId: String?): CachedResult<HomeSummaryDto> =
        cache.fetchOrCached(CACHE_KEY, HomeSummaryDto.serializer(), clock) { apiCall { api.summary(neighborhoodId) } }

    private companion object {
        const val CACHE_KEY = "home.summary"
    }
}
