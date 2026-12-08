package app.kestelim.feature.appointment

import app.kestelim.data.appointment.AppointmentDto
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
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
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
class MyAppointmentsViewModelTest {
    private val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun listsOnlyAfterLoginAndSortsUpcomingByTime() = runTest {
        val scopes = mutableListOf<Boolean>()
        val repo = object : FakeAppointmentRepository() {
            override suspend fun mine(upcoming: Boolean): ApiResult<List<AppointmentDto>> {
                scopes += upcoming
                return ApiResult.Success(
                    listOf(
                        appointmentDto("late", startsAt = "2026-12-10T07:00:00.000Z"),
                        appointmentDto("soon", startsAt = "2026-12-09T07:00:00.000Z"),
                    ),
                )
            }
        }
        val vm = MyAppointmentsViewModel(tokens, repo, clock)
        assertFalse(vm.state.value.loggedIn)
        assertNull(vm.state.value.items)

        tokens.save(StoredTokens("a", "r"))
        assertEquals(listOf("soon", "late"), vm.state.value.items?.map { it.id })

        vm.showPast(true)
        assertEquals(listOf(true, false), scopes)
        assertEquals(listOf("late", "soon"), vm.state.value.items?.map { it.id }, "past: newest first")
    }

    @Test
    fun logoutClearsTheList() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val vm = MyAppointmentsViewModel(tokens, FakeAppointmentRepository(), clock)
        assertTrue(vm.state.value.loggedIn)

        tokens.clear()

        assertFalse(vm.state.value.loggedIn)
        assertNull(vm.state.value.items)
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class AppointmentDetailViewModelTest {
    private val clock = FakeClock(instant("2026-12-08T07:00:00Z"))

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun cancelNeedsConfirmationAndUpdatesTheStatus() {
        val vm = AppointmentDetailViewModel(FakeAppointmentRepository(), "a1", clock)
        assertTrue(vm.state.value.appointment!!.canCancelAt(clock.now()))

        vm.askCancel()
        assertTrue(vm.state.value.confirmCancel)
        vm.confirmCancel()

        assertTrue(vm.state.value.cancelled)
        assertEquals(AppointmentStatus.CANCELLED_BY_USER, vm.state.value.appointment?.status)
        assertFalse(vm.state.value.appointment!!.canCancelAt(clock.now()))
    }

    @Test
    fun tooLateIsExplainedAndTheAppointmentStays() {
        val repo = object : FakeAppointmentRepository() {
            override suspend fun cancel(id: String) = ApiResult.Failure(ApiError(ApiError.Kind.SERVER, "CANCEL_TOO_LATE"))
        }
        val vm = AppointmentDetailViewModel(repo, "a1", clock)

        vm.askCancel()
        vm.confirmCancel()

        assertEquals(CancelProblem.TOO_LATE, vm.state.value.cancelProblem)
        assertEquals(AppointmentStatus.BOOKED, vm.state.value.appointment?.status)
    }

    @Test
    fun cancelButtonDisappearsAfterTheDeadline() {
        val a = appointmentDto().copy(changeableUntil = "2026-12-08T08:00:00.000Z").let {
            it.copy(status = "BOOKED")
        }
        val domain = a.toDomain()
        assertTrue(domain.canCancelAt(clock.now()))
        assertFalse(domain.canCancelAt(clock.now() + 1.hours))
        assertFalse(appointmentDto(changeable = false).toDomain().canCancelAt(clock.now()))
        assertNull(appointmentDto(status = "SOMETHING_NEW").toDomain().status)
    }
}
