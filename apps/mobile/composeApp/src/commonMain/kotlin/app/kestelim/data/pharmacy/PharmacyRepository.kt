package app.kestelim.data.pharmacy

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock

interface PharmacyRepository {
    /** Pharmacies on duty now; falls back to the last saved list when offline (CLAUDE.md §6.5). */
    suspend fun dutyNow(): CachedResult<DutyListingDto>
}

class NetworkPharmacyRepository(
    private val api: PharmacyApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : PharmacyRepository {
    override suspend fun dutyNow(): CachedResult<DutyListingDto> =
        cache.fetchOrCached(CACHE_KEY, DutyListingDto.serializer(), clock) { apiCall { api.dutyNow() } }

    private companion object {
        const val CACHE_KEY = "pharmacies.duty.now"
    }
}
