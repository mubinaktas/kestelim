package app.kestelim.data.lostfound

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock

interface LostFoundRepository {
    /** First page is saved per filter for reading offline; later pages need the network. */
    suspend fun list(kind: String?, page: Int): CachedResult<LostFoundListDto>
    suspend fun detail(id: String): ApiResult<LostFoundDetailDto>
    suspend fun contact(id: String): ApiResult<LostFoundContactDto>
    suspend fun create(body: CreateLostFoundBody, idempotencyKey: String, photos: List<ByteArray>): ApiResult<MyLostFoundDto>
    suspend fun mine(): ApiResult<List<MyLostFoundDto>>
    suspend fun close(id: String, reason: String): ApiResult<MyLostFoundDto>

    companion object {
        const val PAGE_SIZE = 20
    }
}

class NetworkLostFoundRepository(
    private val api: LostFoundApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : LostFoundRepository {

    override suspend fun list(kind: String?, page: Int): CachedResult<LostFoundListDto> {
        val call = suspend { apiCall { api.list(kind, page, LostFoundRepository.PAGE_SIZE) } }
        if (page != 1) {
            return when (val r = call()) {
                is ApiResult.Success -> CachedResult(r.value, clock.now(), null)
                is ApiResult.Failure -> CachedResult(null, null, r.error)
            }
        }
        return cache.fetchOrCached("lostfound." + (kind ?: "all"), LostFoundListDto.serializer(), clock) { call() }
    }

    override suspend fun detail(id: String) = apiCall { api.detail(id) }
    override suspend fun contact(id: String) = apiCall { api.contact(id) }
    override suspend fun create(body: CreateLostFoundBody, idempotencyKey: String, photos: List<ByteArray>) =
        apiCall { api.create(body, idempotencyKey, photos) }
    override suspend fun mine() = apiCall { api.mine() }
    override suspend fun close(id: String, reason: String) = apiCall { api.close(id, reason) }
}
