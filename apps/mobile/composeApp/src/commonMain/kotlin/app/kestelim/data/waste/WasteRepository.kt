package app.kestelim.data.waste

import app.kestelim.core.time.KestelTime
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.plus

interface WasteRepository {
    /** The next [WasteRepository.DAYS] days from today; the last answer per neighbourhood is saved offline. */
    suspend fun calendar(neighborhoodId: String): CachedResult<WasteCalendarDto>

    companion object {
        /** Two weeks: covers a moved collection (±14 days, K-085) and still works offline for a while. */
        const val DAYS = 14
    }
}

class NetworkWasteRepository(
    private val api: WasteApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : WasteRepository {
    override suspend fun calendar(neighborhoodId: String): CachedResult<WasteCalendarDto> {
        val today = KestelTime.date(clock.now())
        val to = today.plus(DatePeriod(days = WasteRepository.DAYS - 1))
        return cache.fetchOrCached("waste.$neighborhoodId", WasteCalendarDto.serializer(), clock) {
            apiCall { api.calendar(neighborhoodId, today.toString(), to.toString()) }
        }
    }
}
