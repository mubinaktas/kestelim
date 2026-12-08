package app.kestelim.data.localinfo

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlinx.serialization.builtins.ListSerializer

interface LocalInfoRepository {
    suspend fun emergencyContacts(): CachedResult<List<EmergencyContactDto>>
    suspend fun neighborhoods(): CachedResult<List<NeighborhoodDto>>

    /** First page is saved for offline use; later pages are not. */
    suspend fun announcements(neighborhoodId: String?, offset: Int = 0): CachedResult<AnnouncementPageDto>

    /** From the server, or from the saved first page when offline. */
    suspend fun announcement(id: String): CachedResult<AnnouncementDto>
}

class NetworkLocalInfoRepository(
    private val api: LocalInfoApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : LocalInfoRepository {

    override suspend fun emergencyContacts() =
        cache.fetchOrCached(EMERGENCY, ListSerializer(EmergencyContactDto.serializer()), clock) {
            apiCall { api.emergencyContacts() }
        }

    override suspend fun neighborhoods() =
        cache.fetchOrCached(NEIGHBORHOODS, ListSerializer(NeighborhoodDto.serializer()), clock) {
            apiCall { api.neighborhoods() }
        }

    override suspend fun announcements(neighborhoodId: String?, offset: Int): CachedResult<AnnouncementPageDto> {
        if (offset > 0) {
            return when (val r = apiCall { api.announcements(neighborhoodId, PAGE_SIZE, offset) }) {
                is ApiResult.Success -> CachedResult(r.value, clock.now(), null)
                is ApiResult.Failure -> CachedResult(null, null, r.error)
            }
        }
        // One saved first page: the user follows one neighbourhood ("Mahallem") at a time.
        return cache.fetchOrCached(ANNOUNCEMENTS, AnnouncementPageDto.serializer(), clock) {
            apiCall { api.announcements(neighborhoodId, PAGE_SIZE, 0) }
        }
    }

    override suspend fun announcement(id: String): CachedResult<AnnouncementDto> =
        when (val r = apiCall { api.announcement(id) }) {
            is ApiResult.Success -> CachedResult(r.value, clock.now(), null)
            is ApiResult.Failure -> {
                val page = cache.read(ANNOUNCEMENTS, AnnouncementPageDto.serializer())
                val saved = page?.value?.items?.firstOrNull { it.id == id }
                CachedResult(saved, page?.savedAt.takeIf { saved != null }, r.error)
            }
        }

    companion object {
        const val PAGE_SIZE = 20
        private const val EMERGENCY = "emergency-contacts"
        private const val NEIGHBORHOODS = "neighborhoods"
        private const val ANNOUNCEMENTS = "announcements.first-page"
    }
}
