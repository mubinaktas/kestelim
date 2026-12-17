package app.kestelim.feature.library

import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.library.AvailabilityDto
import app.kestelim.data.library.AvailableResourceDto
import app.kestelim.data.library.LibraryRepository
import app.kestelim.data.library.LibraryReservationDto
import app.kestelim.data.library.LibraryUnit
import app.kestelim.data.library.OccupancyDto
import app.kestelim.data.library.ReservationResourceDto
import app.kestelim.data.library.ReserveBody
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertIs
import kotlin.test.assertFalse
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

private fun desk(id: String, free: Boolean) = AvailableResourceDto(id, "DESK", "[ÖRNEK] Masa $id", layoutX = 100, layoutY = 200, free = free)

private fun reservation(id: String = "r1", status: String = "BOOKED") = LibraryReservationDto(
    id, status, "K7X2", "LIB1.$id.sig", "2026-12-09T07:00:00.000Z", "2026-12-09T09:00:00.000Z",
    ReservationResourceDto("d1", "[ÖRNEK] Masa 1", type = "DESK"), createdAt = "2026-12-08T07:00:00.000Z",
)

internal class FakeLibraryRepository : LibraryRepository {
    var free = mutableMapOf("1" to true, "2" to false)
    val windows = mutableListOf<Triple<String, Int, Int>>()
    val reservations = mutableListOf<Pair<ReserveBody, String>>()
    var results = ArrayDeque<ApiResult<LibraryReservationDto>>()
    val released = mutableListOf<String>()
    var mineItems = listOf<LibraryReservationDto>()

    override suspend fun libraries() = ApiResult.Success(listOf(LibraryUnit("lib", "[ÖRNEK] Kütüphane")))
    override suspend fun occupancy(unitId: String) = ApiResult.Success(OccupancyDto(60, 38, "2026-12-08T07:00:00.000Z"))
    override suspend fun availability(unitId: String, date: String, startMinute: Int, endMinute: Int): ApiResult<AvailabilityDto> {
        windows += Triple(date, startMinute, endMinute)
        return ApiResult.Success(AvailabilityDto(date, startMinute, endMinute, free.map { (id, f) -> desk(id, f) }))
    }
    override suspend fun reserve(body: ReserveBody, idempotencyKey: String): ApiResult<LibraryReservationDto> {
        reservations += body to idempotencyKey
        return results.removeFirstOrNull() ?: ApiResult.Success(reservation())
    }
    override suspend fun mine() = ApiResult.Success(mineItems)
    override suspend fun release(id: String): ApiResult<Unit> {
        released += id
        return ApiResult.Success(Unit)
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class LibraryViewModelTest {
    private val clock = FakeClock(instant("2026-12-08T07:00:00Z")) // 10:00 Istanbul
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private val repo = FakeLibraryRepository()
    private var keys = 0
    private val vm by lazy { LibraryViewModel(tokens, repo, clock, newKey = { "key-${++keys}" }) }

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun opensOnTheLibraryTodayFromTheNextHalfHourForTwoHours() {
        val s = vm.state.value
        assertEquals("lib", s.unit?.id)
        assertEquals(38, s.occupancy?.occupiedDesks)
        assertEquals(Triple("2026-12-08", 600, 720), repo.windows.last())
        assertEquals(1, s.freeCount)
    }

    @Test
    fun takenDeskCannotBeSelectedAndBestDeskSendsNoResourceId() {
        vm.select("2")
        assertNull(vm.state.value.selectedId)

        vm.setNeedsPower(true)
        vm.reserve()

        val (body, _) = repo.reservations.single()
        assertNull(body.resourceId)
        assertEquals("lib", body.unitId)
        assertEquals(listOf("POWER"), body.features)
        assertEquals("[ÖRNEK] Masa 1", vm.state.value.booked?.resource?.name)
    }

    @Test
    fun retryKeepsTheKeyAndATakenDeskReloadsTheMap() {
        vm.select("1")
        repo.results.addLast(ApiResult.Failure(ApiError(ApiError.Kind.NETWORK)))
        vm.reserve()
        repo.results.addLast(ApiResult.Failure(ApiError(ApiError.Kind.SERVER, "LIBRARY_RESOURCE_TAKEN")))
        repo.free["1"] = false
        val windowsBefore = repo.windows.size
        vm.reserve()

        assertEquals(listOf("key-1", "key-1"), repo.reservations.map { it.second })
        assertEquals(LibraryProblem.TAKEN, vm.state.value.problem)
        assertEquals(windowsBefore + 1, repo.windows.size)
        assertNull(vm.state.value.selectedId, "the taken desk is no longer selected")
    }

    @Test
    fun changingTheTimeReloadsAvailability() {
        vm.selectStart(20 * 60)
        vm.selectDuration(180)
        assertEquals(Triple("2026-12-08", 1200, 1380), repo.windows.last())
    }

    @Test
    fun myReservationsAppearAfterLoginAndCanBeReleased() = runTest {
        repo.mineItems = listOf(reservation("r9"))
        assertTrue(vm.state.value.mine.isEmpty())

        tokens.save(StoredTokens("a", "r"))
        assertEquals(listOf("r9"), vm.state.value.mine.map { it.id })

        vm.release("r9")
        assertEquals(listOf("r9"), repo.released)
    }

    @Test
    fun theCardFollowsTheDeskScanWhileTheWindowIsOpen() = runTest {
        tokens.save(StoredTokens("a", "r"))
        repo.mineItems = listOf(reservation("r1")) // starts 2026-12-09T07:00Z
        vm.refreshMine()
        val r = vm.state.value.mine.single()
        assertEquals(CheckInPhase.Upcoming(instant("2026-12-09T06:55:00Z")), vm.state.value.checkInPhase(r))
        assertFalse(vm.state.value.needsLiveRefresh, "no polling a day ahead")

        clock.current = instant("2026-12-09T06:58:00Z")
        vm.tick()
        assertIs<CheckInPhase.Open>(vm.state.value.checkInPhase(r))
        assertTrue(vm.state.value.needsLiveRefresh)

        // The librarian scans the QR; the next tick picks it up.
        repo.mineItems = listOf(reservation("r1", "CHECKED_IN").copy(checkedInAt = "2026-12-09T06:59:00.000Z"))
        clock.current = instant("2026-12-09T06:58:30Z")
        vm.tick()
        val now = vm.state.value.mine.single()
        assertEquals(CheckInPhase.Done(instant("2026-12-09T06:59:00Z")), vm.state.value.checkInPhase(now))
        assertFalse(vm.state.value.needsLiveRefresh)
    }

    @Test
    fun aMissedWindowIsSaidAndTheReleaseIsPickedUp() = runTest {
        tokens.save(StoredTokens("a", "r"))
        repo.mineItems = listOf(reservation("r1"))
        clock.current = instant("2026-12-09T07:16:00Z")
        vm.tick()
        assertEquals(CheckInPhase.Missed, vm.state.value.checkInPhase(vm.state.value.mine.single()))

        repo.mineItems = listOf(reservation("r1", "RELEASED_NO_SHOW"))
        vm.tick()
        assertNull(vm.state.value.checkInPhase(vm.state.value.mine.single()))
    }
}
