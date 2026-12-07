package app.kestelim.feature.appointment

import app.kestelim.data.appointment.AppointmentDto
import app.kestelim.data.appointment.AppointmentRepository
import app.kestelim.data.appointment.ServiceDto
import app.kestelim.data.appointment.ServiceRefDto
import app.kestelim.data.appointment.SlotDto
import app.kestelim.data.appointment.UnitDto
import app.kestelim.data.appointment.UnitRefDto
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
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
import kotlinx.coroutines.test.setMain
import kotlinx.datetime.LocalDate

internal val UNIT = UnitDto("u1", "[ÖRNEK] Birim", address = "[ÖRNEK] Adres")
internal val SERVICE = ServiceDto("s1", "u1", "[ÖRNEK] Hizmet", requiredDocuments = listOf("[ÖRNEK] Belge"), durationMinutes = 15, bookAheadDays = 3)

internal fun appointmentDto(id: String = "a1", status: String = "BOOKED", startsAt: String = "2026-12-09T07:00:00.000Z", changeable: Boolean = true) =
    AppointmentDto(
        id = id, status = status, code = "ACD347", qrPayload = "KST:$id", startsAt = startsAt, endsAt = startsAt,
        service = ServiceRefDto("s1", "[ÖRNEK] Hizmet", listOf("[ÖRNEK] Belge")), unit = UnitRefDto("u1", "[ÖRNEK] Birim"),
        changeable = changeable, createdAt = "2026-12-08T07:00:00.000Z",
    )

internal open class FakeAppointmentRepository : AppointmentRepository {
    var slots: List<SlotDto> = listOf(
        SlotDto("t1", "2026-12-09T07:00:00.000Z", "2026-12-09T07:15:00.000Z", 1, 1, "AVAILABLE"),
        SlotDto("t2", "2026-12-09T07:15:00.000Z", "2026-12-09T07:30:00.000Z", 1, 0, "FULL"),
    )
    val slotQueries = mutableListOf<Pair<String, String>>()
    val bookings = mutableListOf<Pair<String, String>>() // slotId to idempotency key
    var bookResults = ArrayDeque<ApiResult<AppointmentDto>>()

    override suspend fun units() = ApiResult.Success(listOf(UNIT))
    override suspend fun services(unitId: String) = ApiResult.Success(listOf(SERVICE))
    override suspend fun slots(serviceId: String, from: String, to: String): ApiResult<List<SlotDto>> {
        slotQueries += from to to
        return ApiResult.Success(slots)
    }
    override suspend fun book(slotId: String, note: String?, idempotencyKey: String): ApiResult<AppointmentDto> {
        bookings += slotId to idempotencyKey
        return bookResults.removeFirstOrNull() ?: ApiResult.Success(appointmentDto())
    }
    override suspend fun mine(upcoming: Boolean): ApiResult<List<AppointmentDto>> = ApiResult.Success(emptyList())
    override suspend fun appointment(id: String): ApiResult<AppointmentDto> = ApiResult.Success(appointmentDto(id))
    override suspend fun cancel(id: String): ApiResult<AppointmentDto> = ApiResult.Success(appointmentDto(id, "CANCELLED_BY_USER"))
}

@OptIn(ExperimentalCoroutinesApi::class)
class BookingViewModelTest {
    private val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
    private val repo = FakeAppointmentRepository()
    private var keys = 0
    private val vm by lazy { BookingViewModel(repo, clock, newIdempotencyKey = { "key-${++keys}" }) }

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun walkToConfirm() {
        vm.selectUnit(UNIT)
        vm.selectService(SERVICE)
        vm.selectDay(LocalDate(2026, 12, 9))
        vm.selectSlot(vm.state.value.daySlots.first { it.id == "t1" })
    }

    @Test
    fun fiveChoicesLeadToTheCode() {
        assertEquals(listOf(UNIT), vm.state.value.units)
        walkToConfirm()
        assertEquals(BookingStep.CONFIRM, vm.state.value.step)
        assertEquals(listOf("2026-12-08" to "2026-12-10"), repo.slotQueries, "bookAheadDays = 3")

        vm.confirm()

        assertEquals(BookingStep.DONE, vm.state.value.step)
        assertEquals("ACD347", vm.state.value.booked?.code)
    }

    @Test
    fun closedOrFullDayAndFullTimeCannotBeChosen() {
        vm.selectUnit(UNIT)
        vm.selectService(SERVICE)
        vm.selectDay(LocalDate(2026, 12, 10)) // no slots → closed
        assertEquals(BookingStep.DAY, vm.state.value.step)

        vm.selectDay(LocalDate(2026, 12, 9))
        vm.selectSlot(vm.state.value.daySlots.first { it.id == "t2" }) // full
        assertEquals(BookingStep.TIME, vm.state.value.step)
    }

    @Test
    fun retryAfterALostAnswerReusesTheIdempotencyKey() {
        repo.bookResults.addLast(ApiResult.Failure(ApiError(ApiError.Kind.NETWORK)))
        walkToConfirm()

        vm.confirm()
        assertEquals(BookingProblem.OTHER, vm.state.value.problem)
        vm.confirm()

        assertEquals(listOf("t1" to "key-1", "t1" to "key-1"), repo.bookings, "a retry must not book twice")
        assertEquals(BookingStep.DONE, vm.state.value.step)
    }

    @Test
    fun takenSlotReturnsToTimesWithFreshSlotsAndANewKey() {
        repo.bookResults.addLast(ApiResult.Failure(ApiError(ApiError.Kind.SERVER, "SLOT_FULL")))
        walkToConfirm()

        vm.confirm()

        assertEquals(BookingStep.TIME, vm.state.value.step)
        assertEquals(BookingProblem.SLOT_TAKEN, vm.state.value.problem)
        assertNull(vm.state.value.slot)
        assertEquals(2, repo.slotQueries.size, "times are reloaded")

        vm.selectSlot(vm.state.value.daySlots.first { it.id == "t1" })
        vm.confirm()
        assertEquals("key-2", repo.bookings.last().second)
    }

    @Test
    fun loginProblemIsExplained() {
        repo.bookResults.addLast(ApiResult.Failure(ApiError(ApiError.Kind.SERVER, ApiError.UNAUTHENTICATED)))
        walkToConfirm()

        vm.confirm()

        assertEquals(BookingProblem.LOGIN, vm.state.value.problem)
        assertEquals(BookingStep.CONFIRM, vm.state.value.step)
    }

    @Test
    fun backWalksStepByStepAndLeavesFromTheFirst() {
        walkToConfirm()
        assertTrue(vm.back())
        assertEquals(BookingStep.TIME, vm.state.value.step)
        assertTrue(vm.back())
        assertTrue(vm.back())
        assertTrue(vm.back())
        assertEquals(BookingStep.UNIT, vm.state.value.step)
        assertFalse(vm.back())
    }
}
