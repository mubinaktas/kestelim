package app.kestelim.data.library

import app.kestelim.data.appointment.AppointmentApi
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlinx.serialization.Serializable

@Serializable
data class LibraryUnit(val id: String, val name: String, val address: String? = null)

interface LibraryRepository {
    /** Units that offer desk/room booking (K-067). */
    suspend fun libraries(): ApiResult<List<LibraryUnit>>
    suspend fun occupancy(unitId: String): ApiResult<OccupancyDto>
    suspend fun availability(unitId: String, date: String, startMinute: Int, endMinute: Int): ApiResult<AvailabilityDto>
    suspend fun reserve(body: ReserveBody, idempotencyKey: String): ApiResult<LibraryReservationDto>
    suspend fun mine(): ApiResult<List<LibraryReservationDto>>
    suspend fun release(id: String): ApiResult<Unit>
}

class NetworkLibraryRepository(
    private val api: LibraryApi,
    private val appointmentApi: AppointmentApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : LibraryRepository {

    /**
     * There is no public "which units are libraries" endpoint yet, so each active unit's occupancy is
     * asked once (a 404 means "not a library") and the answer is kept for a day (K-067).
     */
    override suspend fun libraries(): ApiResult<List<LibraryUnit>> {
        cache.read(CACHE_KEY, LibraryUnitsCache.serializer())?.let { saved ->
            if (clock.now() - saved.savedAt < CACHE_FOR) return ApiResult.Success(saved.value.units)
        }
        val units = when (val r = apiCall { appointmentApi.units() }) {
            is ApiResult.Success -> r.value
            is ApiResult.Failure -> return r
        }
        val found = mutableListOf<LibraryUnit>()
        for (unit in units) {
            when (val r = apiCall { api.occupancy(unit.id) }) {
                is ApiResult.Success -> found += LibraryUnit(unit.id, unit.name, unit.address)
                is ApiResult.Failure -> if (r.error.kind != ApiError.Kind.SERVER) return r // network: try again later
            }
        }
        cache.write(CACHE_KEY, LibraryUnitsCache.serializer(), LibraryUnitsCache(found))
        return ApiResult.Success(found)
    }

    override suspend fun occupancy(unitId: String) = apiCall { api.occupancy(unitId) }
    override suspend fun availability(unitId: String, date: String, startMinute: Int, endMinute: Int) =
        apiCall { api.availability(unitId, date, startMinute, endMinute) }
    override suspend fun reserve(body: ReserveBody, idempotencyKey: String) = apiCall { api.reserve(body, idempotencyKey) }
    override suspend fun mine() = apiCall { api.mine() }
    override suspend fun release(id: String) = apiCall { api.release(id) }

    @Serializable
    private data class LibraryUnitsCache(val units: List<LibraryUnit>)

    private companion object {
        const val CACHE_KEY = "library.units"
        val CACHE_FOR = 24.hours
    }
}
