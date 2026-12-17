package app.kestelim.data.poi

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock

interface PoiRepository {
    /** All map layers; saved for offline use. */
    suspend fun map(): CachedResult<MapPageDto>

    /** Fresh for important places; pharmacies, market places and offline: the saved list. */
    suspend fun place(id: String): CachedResult<MapItemDto>
}

class NetworkPoiRepository(
    private val api: PoiApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : PoiRepository {

    override suspend fun map() = cache.fetchOrCached(MAP, MapPageDto.serializer(), clock) { apiCall { api.map() } }

    override suspend fun place(id: String): CachedResult<MapItemDto> {
        val saved = cache.read(MAP, MapPageDto.serializer())
        val savedItem = saved?.value?.items?.firstOrNull { it.id == id }
        // A pharmacy or market id is unknown to /poi/{id}: the list entry is the whole record.
        if (savedItem != null && savedItem.kind != KIND_POI) return CachedResult(savedItem, saved.savedAt, null)
        return when (val r = apiCall { api.place(id) }) {
            is ApiResult.Success -> CachedResult(r.value, clock.now(), null)
            is ApiResult.Failure -> CachedResult(savedItem, saved?.savedAt.takeIf { savedItem != null }, r.error)
        }
    }

    companion object {
        const val KIND_POI = "POI"
        private const val MAP = "poi.map"
    }
}
