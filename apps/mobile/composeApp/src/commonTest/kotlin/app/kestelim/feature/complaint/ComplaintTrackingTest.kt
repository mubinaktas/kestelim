package app.kestelim.feature.complaint

import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.complaint.ComplaintDetailDto
import app.kestelim.data.complaint.ComplaintPageDto
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.InMemoryKeyValueStore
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

@OptIn(ExperimentalCoroutinesApi::class)
class ComplaintTrackingTest {
    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun myComplaintsPageAfterLoginWithoutDuplicates() = runTest {
        val tokens = SecureTokenStore(InMemoryKeyValueStore())
        val pages = mutableListOf<Int>()
        val repo = object : FakeComplaintRepository() {
            override suspend fun mine(page: Int): ApiResult<ComplaintPageDto> {
                pages += page
                val a = detailDto("KST-1").complaint.copy(id = "a")
                val b = detailDto("KST-2").complaint.copy(id = "b")
                return ApiResult.Success(ComplaintPageDto(if (page == 1) listOf(a) else listOf(a, b), 2, page, 20))
            }
        }
        val vm = MyComplaintsViewModel(tokens, repo)
        assertNull(vm.state.value.items)

        tokens.save(StoredTokens("x", "y"))
        assertTrue(vm.state.value.canLoadMore)
        vm.loadMore()

        assertEquals(listOf(1, 2), pages)
        assertEquals(listOf("a", "b"), vm.state.value.items?.map { it.id })
        assertFalse(vm.state.value.canLoadMore)
    }

    @Test
    fun commentIsSentAndTheFieldCleared() {
        val vm = ComplaintDetailViewModel(FakeComplaintRepository(), "KST-2026-000123")
        vm.onComment("x")
        assertFalse(vm.state.value.canSendComment, "at least 2 characters")

        vm.onComment("Lamba hâlâ yanmıyor")
        vm.sendComment()

        assertEquals(TrackingAction.COMMENT, vm.state.value.done)
        assertEquals("", vm.state.value.commentText)
    }

    @Test
    fun ratingOnlyWhenTheServerAllowsIt() {
        var rated = 0
        val repo = object : FakeComplaintRepository() {
            override suspend fun detail(trackingNo: String) = ApiResult.Success(detailDto(status = "RESOLVED", canRate = true))
            override suspend fun rate(id: String, score: Int, note: String?): ApiResult<ComplaintDetailDto> {
                rated = score
                return ApiResult.Success(detailDto(status = "CLOSED"))
            }
        }
        val vm = ComplaintDetailViewModel(repo, "KST-2026-000123")
        vm.rate()
        assertEquals(0, rated, "no score chosen")

        vm.onScore(4)
        vm.rate()

        assertEquals(4, rated)
        assertEquals(ComplaintStatus.CLOSED, vm.state.value.status)
        assertFalse(vm.state.value.detail!!.actions.canRate)
    }

    @Test
    fun reopenRefusalsAreExplainedAndStateChangeReloads() {
        var loads = 0
        var code = "COMPLAINT_REOPEN_EXPIRED"
        val repo = object : FakeComplaintRepository() {
            override suspend fun detail(trackingNo: String): ApiResult<ComplaintDetailDto> {
                loads++
                return ApiResult.Success(detailDto(status = "RESOLVED", canReopen = true))
            }
            override suspend fun reopen(id: String, reason: String) = ApiResult.Failure(ApiError(ApiError.Kind.SERVER, code))
        }
        val vm = ComplaintDetailViewModel(repo, "KST-2026-000123")
        vm.onReopenReason("Hâlâ karanlık")
        vm.reopen()
        assertEquals(TrackingProblem.REOPEN_EXPIRED, vm.state.value.problem)
        assertEquals(1, loads)

        code = "COMPLAINT_STATE_INVALID"
        vm.reopen()
        assertEquals(TrackingProblem.STATE_CHANGED, vm.state.value.problem)
        assertEquals(2, loads, "the current state is loaded again")
    }

    @Test
    fun unknownStatusHasNoBadge() {
        assertNull(ComplaintStatus.from("ARCHIVED"))
        assertEquals(ComplaintStatus.IN_PROGRESS, ComplaintStatus.from("IN_PROGRESS"))
    }
}
