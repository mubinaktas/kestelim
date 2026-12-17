package app.kestelim.feature.pharmacy

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.network.ApiJson
import app.kestelim.data.pharmacy.DUTY_JSON
import app.kestelim.data.pharmacy.DutyListingDto
import app.kestelim.data.pharmacy.PharmacyRepository
import app.kestelim.data.remote.ApiError
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.minutes
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

internal class FakePharmacyRepository(var result: CachedResult<DutyListingDto>) : PharmacyRepository {
    var calls = 0
    override suspend fun dutyNow(): CachedResult<DutyListingDto> {
        calls++
        return result
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class PharmacyViewModelTest {
    private val dto = ApiJson.decodeFromString(DutyListingDto.serializer(), DUTY_JSON)
    private val offline = ApiError(ApiError.Kind.NETWORK)

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun freshListShowsOnDutyPharmacyWithoutWarnings() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val vm = PharmacyViewModel(FakePharmacyRepository(CachedResult(dto, clock.now(), null)), clock)

        val state = vm.state.value
        assertFalse(state.isLoading)
        assertEquals(1, state.visible.size)
        assertTrue(state.visible.single().isOnDutyAt(state.now!!))
        assertFalse(state.isStale)
        assertNull(state.offlineSavedAt)
    }

    @Test
    fun offlineCopyIsShownWithItsSavedTime() {
        val savedAt = instant("2026-12-08T17:00:00Z")
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val vm = PharmacyViewModel(FakePharmacyRepository(CachedResult(dto, savedAt, offline)), clock)

        assertEquals(savedAt, vm.state.value.offlineSavedAt)
        assertNull(vm.state.value.error)
        assertEquals(1, vm.state.value.visible.size)
    }

    @Test
    fun nothingSavedAndOfflineShowsErrorWithRetry() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val repo = FakePharmacyRepository(CachedResult(null, null, offline))
        val vm = PharmacyViewModel(repo, clock)

        assertEquals(offline, vm.state.value.error)

        repo.result = CachedResult(dto, clock.now(), null)
        vm.refresh()

        assertNull(vm.state.value.error)
        assertEquals(2, repo.calls)
    }

    @Test
    fun tickAfterShiftEndRemovesItAndAgeingDataTurnsStale() {
        // Data from 08:30 local on Dec 8; opened offline at 08:20 local on Dec 9 (23 h 50 min old).
        val clock = FakeClock(instant("2026-12-09T05:20:00Z"))
        val vm = PharmacyViewModel(FakePharmacyRepository(CachedResult(dto, clock.now(), offline)), clock)
        assertEquals(1, vm.state.value.visible.size)
        assertFalse(vm.state.value.isStale)

        clock.advance(40.minutes) // 09:00 local: the night shift is over and the data is 24.5 h old
        vm.tick()

        assertTrue(vm.state.value.visible.isEmpty())
        assertTrue(vm.state.value.isStale)
    }

    @Test
    fun malformedTimestampIsAnErrorNotACrash() {
        val broken = dto.copy(pharmacies = dto.pharmacies.map { it.copy(startsAt = "yesterday") })
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val vm = PharmacyViewModel(FakePharmacyRepository(CachedResult(broken, clock.now(), null)), clock)

        assertEquals(ApiError.Kind.UNKNOWN, vm.state.value.error?.kind)
    }
}
