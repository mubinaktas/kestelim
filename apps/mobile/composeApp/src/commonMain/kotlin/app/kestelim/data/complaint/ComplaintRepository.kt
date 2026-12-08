package app.kestelim.data.complaint

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/** What happened to a submission. */
sealed interface SubmitOutcome {
    data class Sent(val detail: ComplaintDetailDto) : SubmitOutcome

    /** No network: kept in the outbox and retried later with the same key (K-064). */
    data object Queued : SubmitOutcome

    /** The outbox is full; nothing was saved, the form keeps the text. */
    data object OutboxFull : SubmitOutcome

    /** The server refused it; the user must change something (or log in). */
    data class Rejected(val error: ApiError) : SubmitOutcome
}

data class FlushResult(val sent: List<ComplaintDetailDto>, val stillPending: Int)

interface ComplaintRepository {
    suspend fun categories(): CachedResult<CategoryListDto>
    suspend fun submit(body: CreateComplaintBody, key: String, photos: List<ByteArray> = emptyList()): SubmitOutcome
    fun pending(): List<PendingComplaint>
    fun discardPending(key: String)

    /** Retries waiting submissions in order; stops at the first network failure. */
    suspend fun flushPending(): FlushResult
    suspend fun mine(page: Int): ApiResult<ComplaintPageDto>
    suspend fun similar(categoryId: String, lat: Double, lng: Double): ApiResult<List<SimilarComplaintDto>>
    suspend fun support(id: String): ApiResult<SupportResultDto>
    suspend fun detail(trackingNo: String): ApiResult<ComplaintDetailDto>
    suspend fun comment(id: String, text: String): ApiResult<ComplaintDetailDto>
    suspend fun rate(id: String, score: Int, note: String?): ApiResult<ComplaintDetailDto>
    suspend fun reopen(id: String, reason: String): ApiResult<ComplaintDetailDto>
}

class NetworkComplaintRepository(
    private val api: ComplaintApi,
    private val outbox: ComplaintOutbox,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : ComplaintRepository {

    /** One sender at a time: the tab and the "send now" button must not send the same item twice. */
    private val sendMutex = Mutex()

    override suspend fun categories() =
        cache.fetchOrCached(CATEGORIES, CategoryListDto.serializer(), clock) { apiCall { api.categories() } }

    override suspend fun submit(body: CreateComplaintBody, key: String, photos: List<ByteArray>): SubmitOutcome = sendMutex.withLock {
        when (val r = apiCall { api.submit(body, key, photos) }) {
            is ApiResult.Success -> SubmitOutcome.Sent(r.value)
            is ApiResult.Failure -> when {
                r.error.kind == ApiError.Kind.NETWORK ->
                    if (outbox.add(PendingComplaint(key, body, clock.now().toEpochMilliseconds()), photos)) SubmitOutcome.Queued else SubmitOutcome.OutboxFull
                else -> SubmitOutcome.Rejected(r.error)
            }
        }
    }

    override fun pending() = outbox.all()

    override fun discardPending(key: String) = outbox.remove(key)

    override suspend fun flushPending(): FlushResult = sendMutex.withLock {
        val sent = mutableListOf<ComplaintDetailDto>()
        for (item in outbox.all().filter { it.rejectedCode == null }) {
            when (val r = apiCall { api.submit(item.body, item.key, outbox.photosOf(item)) }) {
                is ApiResult.Success -> {
                    outbox.remove(item.key)
                    sent += r.value
                }
                is ApiResult.Failure -> when {
                    r.error.kind == ApiError.Kind.NETWORK -> break
                    // Logged out meanwhile: keep it as it is, it goes out after the next login.
                    r.error.isUnauthenticated -> break
                    else -> outbox.update(item.copy(rejectedCode = r.error.code ?: r.error.kind.name))
                }
            }
        }
        FlushResult(sent, outbox.all().size)
    }

    override suspend fun mine(page: Int) = apiCall { api.mine(page, PAGE_SIZE) }
    override suspend fun similar(categoryId: String, lat: Double, lng: Double) = apiCall { api.similar(categoryId, lat, lng).items }
    override suspend fun support(id: String) = apiCall { api.support(id) }
    override suspend fun detail(trackingNo: String) = apiCall { api.detail(trackingNo) }
    override suspend fun comment(id: String, text: String) = apiCall { api.comment(id, text.trim()) }
    override suspend fun rate(id: String, score: Int, note: String?) = apiCall { api.rate(id, score, note?.trim()?.ifEmpty { null }) }
    override suspend fun reopen(id: String, reason: String) = apiCall { api.reopen(id, reason.trim()) }

    companion object {
        const val PAGE_SIZE = 20
        private const val CATEGORIES = "complaint-categories"
    }
}
