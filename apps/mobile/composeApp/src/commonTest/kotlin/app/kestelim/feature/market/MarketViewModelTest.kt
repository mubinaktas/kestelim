package app.kestelim.feature.market

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.market.MarketRepository
import app.kestelim.data.market.MarketScheduleDto
import app.kestelim.data.market.WEEK_JSON
import app.kestelim.data.network.ApiJson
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
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import kotlinx.datetime.LocalDate

internal class FakeMarketRepository(var result: CachedResult<MarketScheduleDto>) : MarketRepository {
    override suspend fun week() = result
}

@OptIn(ExperimentalCoroutinesApi::class)
class MarketViewModelTest {
    private val dto = ApiJson.decodeFromString(MarketScheduleDto.serializer(), WEEK_JSON)

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun todayAndLaterDaysAreSplitAndOpenNowFollowsTheClock() {
        val clock = FakeClock(instant("2026-12-08T09:00:00Z")) // Tuesday 12:00 local
        val vm = MarketViewModel(FakeMarketRepository(CachedResult(dto, clock.now(), null)), clock)

        val state = vm.state.value
        assertEquals(LocalDate(2026, 12, 8), state.today?.date)
        assertEquals(listOf(LocalDate(2026, 12, 9), LocalDate(2026, 12, 10)), state.laterDays.map { it.date })
        assertTrue(state.today!!.markets.single().isOpenAt(clock.now()))

        clock.advance(6.hours) // 18:00 local: closed (closing time is exclusive)
        vm.tick()
        assertFalse(vm.state.value.today!!.markets.single().isOpenAt(clock.now()))
    }

    @Test
    fun movedMarketIsANoticeWithTheNewAddress() {
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val vm = MarketViewModel(FakeMarketRepository(CachedResult(dto, clock.now(), null)), clock)

        val moved = vm.state.value.laterDays.first().markets.single()
        assertEquals(MarketStatus.MOVED, moved.status)
        assertTrue(moved.status.isNotice)
        assertEquals("[ÖRNEK] Yeni yer", moved.address)
        assertEquals("[ÖRNEK] Yol çalışması", moved.note)
    }

    @Test
    fun afterMidnightTheSavedWeekMovesOnByADay() {
        val clock = FakeClock(instant("2026-12-08T20:59:00Z")) // 23:59 Tuesday
        val vm = MarketViewModel(FakeMarketRepository(CachedResult(dto, clock.now(), null)), clock)
        assertEquals(LocalDate(2026, 12, 8), vm.state.value.today?.date)

        clock.advance(1.hours) // 00:59 Wednesday
        vm.tick()

        assertEquals(LocalDate(2026, 12, 9), vm.state.value.today?.date)
        assertEquals(listOf(LocalDate(2026, 12, 10)), vm.state.value.laterDays.map { it.date })
    }

    @Test
    fun notConfiguredIsNotTheSameAsNoMarket() {
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val empty = dto.copy(configured = false, days = emptyList())
        val vm = MarketViewModel(FakeMarketRepository(CachedResult(empty, clock.now(), null)), clock)

        assertFalse(vm.state.value.configured)
        assertTrue(vm.state.value.hasContent)
    }

    @Test
    fun offlineWithoutCopyIsAnError() {
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val offline = ApiError(ApiError.Kind.NETWORK)
        val vm = MarketViewModel(FakeMarketRepository(CachedResult(null, null, offline)), clock)

        assertEquals(offline, vm.state.value.error)
        assertNull(vm.state.value.today)
    }

    @Test
    fun unknownStatusIsStillShownAsANotice() {
        assertEquals(MarketStatus.OTHER, MarketStatus.from("WEATHER_ALERT"))
        assertTrue(MarketStatus.OTHER.isNotice)
        assertEquals(MarketStatus.OTHER, MarketStatus.from("OTHER"))
    }
}
