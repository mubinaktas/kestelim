package app.kestelim.feature.complaint

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.complaint.CategoryDto
import app.kestelim.data.complaint.CategoryListDto
import app.kestelim.data.complaint.CategoryRedirectDto
import app.kestelim.data.complaint.ComplaintDetailDto
import app.kestelim.data.complaint.ComplaintPageDto
import app.kestelim.data.complaint.ComplaintRepository
import app.kestelim.data.complaint.CreateComplaintBody
import app.kestelim.data.complaint.FlushResult
import app.kestelim.data.complaint.PendingComplaint
import app.kestelim.data.complaint.SubmitOutcome
import app.kestelim.data.complaint.detailJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

internal val LIGHTING = CategoryDto("cat1", "lighting", "[ÖRNEK] Aydınlatma")
internal val ELECTRICITY = CategoryDto("cat2", "power", "[ÖRNEK] Elektrik arızası", redirect = CategoryRedirectDto("[ÖRNEK] Kurum", "186", null))

internal fun detailDto(trackingNo: String = "KST-2026-000123", status: String = "RECEIVED", canRate: Boolean = false, canReopen: Boolean = false) =
    ApiJson.decodeFromString(ComplaintDetailDto.serializer(), detailJson(trackingNo, status, canRate, canReopen))

internal open class FakeComplaintRepository : ComplaintRepository {
    val submissions = mutableListOf<Pair<CreateComplaintBody, String>>()
    var outcome: SubmitOutcome = SubmitOutcome.Sent(detailDto())
    val outbox = mutableListOf<PendingComplaint>()
    var flushSends = false

    override suspend fun categories() = CachedResult(CategoryListDto("[ÖRNEK] Acil durumda 112", listOf(LIGHTING, ELECTRICITY)), null, null)
    override suspend fun submit(body: CreateComplaintBody, key: String): SubmitOutcome {
        submissions += body to key
        return outcome
    }
    override fun pending(): List<PendingComplaint> = outbox.toList()
    override fun discardPending(key: String) {
        outbox.removeAll { it.key == key }
    }
    override suspend fun flushPending(): FlushResult {
        if (!flushSends) return FlushResult(emptyList(), outbox.size)
        val sent = outbox.filter { it.rejectedCode == null }.map { detailDto("KST-2026-0009" + it.key.takeLast(2)) }
        outbox.removeAll { it.rejectedCode == null }
        return FlushResult(sent, outbox.size)
    }
    override suspend fun mine(page: Int): ApiResult<ComplaintPageDto> = ApiResult.Success(ComplaintPageDto(emptyList(), 0, 1, 20))
    override suspend fun detail(trackingNo: String): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto(trackingNo))
    override suspend fun comment(id: String, text: String): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto())
    override suspend fun rate(id: String, score: Int, note: String?): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto(status = "CLOSED"))
    override suspend fun reopen(id: String, reason: String): ApiResult<ComplaintDetailDto> = ApiResult.Success(detailDto(status = "REOPENED"))
}

@OptIn(ExperimentalCoroutinesApi::class)
class ComplaintFormViewModelTest {
    private val repo = FakeComplaintRepository()
    private var keys = 0
    private val vm by lazy { ComplaintFormViewModel(repo, newKey = { "key-${++keys}" }) }

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun fill() {
        vm.selectCategory(LIGHTING)
        vm.onTitle("Lamba yanmıyor")
        vm.onDescription("Okul önündeki sokak lambası iki gündür yanmıyor.")
    }

    @Test
    fun invalidFormShowsErrorsAndSendsNothing() {
        vm.onTitle("ab")
        vm.submit()

        val s = vm.state.value
        assertTrue(s.categoryMissing && s.titleInvalid && s.descriptionInvalid)
        assertTrue(repo.submissions.isEmpty())
    }

    @Test
    fun validFormIsSentAndShowsTheTrackingNumber() {
        fill()
        vm.setKind(ComplaintKind.REQUEST)
        vm.onAddress("  ")
        vm.submit()

        val (body, key) = repo.submissions.single()
        assertEquals("REQUEST", body.kind)
        assertEquals(null, body.addressText, "blank address is not sent")
        assertEquals("key-1", key)
        assertEquals("KST-2026-000123", vm.state.value.sentTrackingNo)
    }

    @Test
    fun otherAgencyTopicShowsWhoToCallInsteadOfSending() {
        fill()
        vm.selectCategory(ELECTRICITY)
        assertTrue(vm.state.value.isRedirected)

        vm.submit()

        assertTrue(repo.submissions.isEmpty())
        assertFalse(vm.state.value.isFinished)
    }

    @Test
    fun offlineSubmissionIsQueuedAndSaidSo() {
        repo.outcome = SubmitOutcome.Queued
        fill()
        vm.submit()

        assertTrue(vm.state.value.queued)
        vm.submit()
        assertEquals(1, repo.submissions.size, "a finished form cannot be sent twice")
    }

    @Test
    fun loginProblemKeepsTheTextAndUsesANewKeyNextTime() {
        repo.outcome = SubmitOutcome.Rejected(ApiError(ApiError.Kind.SERVER, ApiError.UNAUTHENTICATED))
        fill()
        vm.submit()

        assertEquals(ComplaintProblem.LOGIN, vm.state.value.problem)
        assertEquals("Lamba yanmıyor", vm.state.value.title)

        repo.outcome = SubmitOutcome.Sent(detailDto())
        vm.submit()
        assertEquals(listOf("key-1", "key-2"), repo.submissions.map { it.second })
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class ComplaintsHomeViewModelTest {
    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun visitingTheTabSendsWaitingComplaints() {
        val body = CreateComplaintBody("COMPLAINT", "cat1", "[ÖRNEK] Başlık", "[ÖRNEK] Açıklama metni")
        val repo = FakeComplaintRepository().apply {
            outbox += PendingComplaint("k01", body, 0)
            outbox += PendingComplaint("k02", body, 0, rejectedCode = "COMPLAINT_RATE_LIMITED")
            flushSends = true
        }
        val vm = ComplaintsHomeViewModel(repo)
        assertEquals(2, vm.state.value.pending.size)

        vm.sendPending()

        assertEquals(listOf("KST-2026-000901"), vm.state.value.justSent)
        assertEquals(listOf("k02"), vm.state.value.pending.map { it.key }, "refused one stays until the user deletes it")

        vm.discard("k02")
        assertTrue(vm.state.value.pending.isEmpty())
    }
}
