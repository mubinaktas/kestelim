package app.kestelim.feature.lostfound

import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.lostfound.CreateLostFoundBody
import app.kestelim.data.lostfound.LostFoundContactDto
import app.kestelim.data.lostfound.LostFoundDetailDto
import app.kestelim.data.lostfound.LostFoundListDto
import app.kestelim.data.lostfound.LostFoundRepository
import app.kestelim.data.lostfound.MyLostFoundDto
import app.kestelim.data.lostfound.lfDetailJson
import app.kestelim.data.lostfound.lfListJson
import app.kestelim.data.lostfound.lfMineJson
import app.kestelim.data.lostfound.lfSummaryJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlinx.datetime.LocalDate

internal open class FakeLostFoundRepository : LostFoundRepository {
    val listCalls = mutableListOf<Pair<String?, Int>>()
    val created = mutableListOf<Pair<CreateLostFoundBody, String>>()
    var createError: String? = null
    val closed = mutableListOf<Pair<String, String>>()

    override suspend fun list(kind: String?, page: Int): CachedResult<LostFoundListDto> {
        listCalls += kind to page
        val json = if (page == 1) lfListJson(3, lfSummaryJson("a", kind ?: "LOST"), lfSummaryJson("b")) else lfListJson(3, lfSummaryJson("b"), lfSummaryJson("c"))
        return CachedResult(ApiJson.decodeFromString(LostFoundListDto.serializer(), json), null, null)
    }

    override suspend fun detail(id: String): ApiResult<LostFoundDetailDto> =
        ApiResult.Success(ApiJson.decodeFromString(LostFoundDetailDto.serializer(), lfDetailJson(id)))

    override suspend fun contact(id: String): ApiResult<LostFoundContactDto> = ApiResult.Success(LostFoundContactDto("+905321234567"))

    override suspend fun create(body: CreateLostFoundBody, idempotencyKey: String, photos: List<ByteArray>): ApiResult<MyLostFoundDto> {
        created += body to idempotencyKey
        createError?.let { return ApiResult.Failure(ApiError(ApiError.Kind.SERVER, it)) }
        return ApiResult.Success(ApiJson.decodeFromString(MyLostFoundDto.serializer(), lfMineJson("new", status = "PENDING_REVIEW")))
    }

    override suspend fun mine(): ApiResult<List<MyLostFoundDto>> =
        ApiResult.Success(listOf(ApiJson.decodeFromString(MyLostFoundDto.serializer(), lfMineJson("m1"))))

    override suspend fun close(id: String, reason: String): ApiResult<MyLostFoundDto> {
        closed += id to reason
        return ApiResult.Success(ApiJson.decodeFromString(MyLostFoundDto.serializer(), lfMineJson(id, status = "CLOSED")))
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class LostFoundViewModelTest {
    private val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun form(repo: LostFoundRepository = FakeLostFoundRepository(), key: () -> String = { "k1" }) =
        LostFoundFormViewModel(repo, tokens, { CachedResult(emptyList(), null, null) }, null, clock, key)

    @Test
    fun listFiltersByKindAndLoadsMoreWithoutDuplicates() {
        val repo = FakeLostFoundRepository()
        val v = LostFoundListViewModel(repo, clock)
        assertTrue(v.state.value.canLoadMore)
        v.loadMore()
        assertEquals(listOf("a", "b", "c"), v.state.value.items?.map { it.id })
        assertFalse(v.state.value.canLoadMore)
        v.setKind(LostFoundKind.FOUND)
        assertEquals("FOUND" to 1, repo.listCalls.last())
        assertEquals(2, v.state.value.items?.size)
    }

    @Test
    fun phoneIsFetchedOnlyOnRequestAndOnlyWithASession() = runTest {
        val v = LostFoundDetailViewModel(FakeLostFoundRepository(), tokens, "x")
        v.revealPhone()
        assertNull(v.state.value.phone)
        tokens.save(StoredTokens("a", "r"))
        assertNull(v.state.value.phone)
        v.revealPhone()
        assertEquals("+905321234567", v.state.value.phone)
    }

    @Test
    fun formChecksFieldsLikeTheApi() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeLostFoundRepository()
        val v = form(repo)
        v.setPhone("12")
        v.submit()
        assertTrue(v.state.value.showErrors)
        assertEquals(
            setOf(LostFoundField.KIND, LostFoundField.CATEGORY, LostFoundField.TITLE, LostFoundField.DESCRIPTION, LostFoundField.PHONE),
            v.state.value.invalid,
        )
        assertTrue(repo.created.isEmpty())
    }

    @Test
    fun validPostIsSentWithNormalisedPhoneAndTheSameKeyOnRetry() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeLostFoundRepository().apply { createError = "RATE_LIMITED" }
        var n = 0
        val v = form(repo) { "k${++n}" }
        v.setKind(LostFoundKind.LOST)
        v.setCategory(LostFoundCategory.WALLET)
        v.setTitle("  [ÖRNEK] Cüzdan  ")
        v.setDescription("[ÖRNEK] Kahverengi deri cüzdan")
        v.setEventDate(LocalDate(2026, 12, 7))
        v.setPhone("0532 123 45 67")
        v.submit()
        assertEquals("RATE_LIMITED", v.state.value.error?.code)
        repo.createError = null
        v.submit()
        assertEquals(listOf("k1", "k1"), repo.created.map { it.second })
        val body = repo.created.last().first
        assertEquals("[ÖRNEK] Cüzdan", body.title)
        assertEquals("2026-12-07", body.eventDate)
        assertEquals("+905321234567", body.contactPhone)
        assertEquals("PENDING_REVIEW", v.state.value.sent?.status)
    }

    @Test
    fun onlyTheLastSixtyDaysCanBePicked() {
        val v = form()
        assertEquals(61, v.state.value.days.size)
        assertEquals(LocalDate(2026, 12, 9), v.state.value.days.first())
        v.setEventDate(LocalDate(2026, 12, 10))
        assertEquals(LocalDate(2026, 12, 9), v.state.value.eventDate)
    }

    @Test
    fun closingAsksFirst() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeLostFoundRepository()
        val v = MyLostFoundViewModel(repo, tokens)
        v.askClose("m1", resolved = true)
        assertTrue(repo.closed.isEmpty())
        v.dismissClose()
        v.askClose("m1", resolved = false)
        v.confirmClose()
        assertEquals(listOf("m1" to "WITHDRAWN"), repo.closed)
        assertEquals("CLOSED", v.state.value.items?.single()?.status)
    }
}
