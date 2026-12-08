package app.kestelim.data.market

import app.kestelim.core.time.KestelTime
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.plus

interface MarketRepository {
    /** Today and the next 6 days (Istanbul); falls back to the saved copy offline. */
    suspend fun week(): CachedResult<MarketScheduleDto>
}

class NetworkMarketRepository(
    private val api: MarketApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : MarketRepository {
    override suspend fun week(): CachedResult<MarketScheduleDto> {
        val today = KestelTime.date(clock.now())
        val last = today.plus(DatePeriod(days = 6))
        return cache.fetchOrCached(CACHE_KEY, MarketScheduleDto.serializer(), clock) {
            apiCall { api.schedule(today.toString(), last.toString()) }
        }
    }

    private companion object {
        const val CACHE_KEY = "markets.week"
    }
}
