package app.kestelim.feature.home

import app.kestelim.data.library.AvailabilityDto
import app.kestelim.data.library.LibraryRepository
import app.kestelim.data.library.LibraryReservationDto
import app.kestelim.data.library.LibraryUnit
import app.kestelim.data.library.OccupancyDto
import app.kestelim.data.library.ReserveBody
import app.kestelim.data.remote.ApiResult
import kotlin.test.assertNull
import kotlin.time.Duration.Companion.minutes
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.home.HomeRepository
import app.kestelim.data.home.HomeSummaryDto
import app.kestelim.data.localinfo.announcementJson
import app.kestelim.data.localinfo.pageJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.pharmacy.DUTY_JSON
import app.kestelim.data.remote.ApiError
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

/** Shape of the API's HomeSummaryDto (apps/api/src/home/home.controller.ts). */
private fun homeJson(markets: String?, announcements: String?, unavailable: String = "[]") = """
{
  "at": "2026-12-08T18:00:00.000Z",
  "date": "2026-12-08",
  "markets": ${markets ?: "null"},
  "pharmacies": $DUTY_JSON,
  "announcements": ${announcements ?: "null"},
  "gallery": [],
  "unavailable": $unavailable
}
"""

private const val MARKETS_TODAY = """
{ "at": "2026-12-08T18:00:00.000Z", "date": "2026-12-08", "configured": true, "markets": [
  { "market": { "id": "m1", "name": "[ÖRNEK] Salı Pazarı", "neighborhoodName": null, "address": "[ÖRNEK] Yer" },
    "date": "2026-12-08", "status": "CANCELLED", "opensAt": null, "closesAt": null,
    "opensAtLocal": "08:00", "closesAtLocal": "18:00", "address": "[ÖRNEK] Yer", "note": "[ÖRNEK] Bayram", "openNow": false }
] }
"""

private class FakeHomeRepository(var result: CachedResult<HomeSummaryDto>) : HomeRepository {
    override suspend fun summary(neighborhoodId: String?) = result
}

private class FakeLibraries(
    var units: ApiResult<List<LibraryUnit>> = ApiResult.Success(listOf(LibraryUnit("lib", "[ÖRNEK] Kütüphane"))),
    var occupancy: ApiResult<OccupancyDto> = ApiResult.Success(OccupancyDto(60, 38, "2026-12-08T07:00:00.000Z")),
) : LibraryRepository {
    var occupancyCalls = 0
    override suspend fun libraries() = units
    override suspend fun occupancy(unitId: String): ApiResult<OccupancyDto> {
        occupancyCalls++
        return occupancy
    }
    override suspend fun availability(unitId: String, date: String, startMinute: Int, endMinute: Int): ApiResult<AvailabilityDto> = error("unused")
    override suspend fun reserve(body: ReserveBody, idempotencyKey: String): ApiResult<LibraryReservationDto> = error("unused")
    override suspend fun mine(): ApiResult<List<LibraryReservationDto>> = error("unused")
    override suspend fun release(id: String): ApiResult<Unit> = error("unused")
}

@OptIn(ExperimentalCoroutinesApi::class)
class HomeViewModelTest {
    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun parse(json: String) = ApiJson.decodeFromString(HomeSummaryDto.serializer(), json)

    @Test
    fun todayCardShowsMarketsPharmaciesAndUrgentNotices() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val dto = parse(
            homeJson(
                MARKETS_TODAY,
                pageJson(3, announcementJson("e1", "EMERGENCY"), announcementJson("o1", "OUTAGE"), announcementJson("n1")),
            ),
        )
        val vm = HomeViewModel(FakeHomeRepository(CachedResult(dto, clock.now(), null)), clock)

        val state = vm.state.value
        val markets = assertIs<Section.Ready<TodayMarkets>>(state.markets).value
        assertEquals("CANCELLED", markets.markets.single().status.name)
        val pharmacies = assertIs<Section.Ready<TodayPharmacies>>(state.pharmacies).value
        assertEquals(1, pharmacies.first.size)
        assertEquals(listOf("e1", "o1"), state.urgent.map { it.id }, "plain announcements stay off the home banner")
    }

    @Test
    fun outageCardUsesMahallemAndKeepsTheLastListWhenOffline() {
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val dto = parse(homeJson(MARKETS_TODAY, null))
        val outages = app.kestelim.feature.outage.FakeOutageRepository()
        val vm = HomeViewModel(
            FakeHomeRepository(CachedResult(dto, clock.now(), null)),
            clock,
            outageRepository = outages,
            neighborhoodId = { "n1" },
        )
        assertEquals(listOf<String?>("n1"), outages.asked)
        assertEquals(listOf("o-active", "o-tonight"), vm.state.value.outages.map { it.id })

        outages.online = false
        clock.advance(11.hours) // 22:00 Istanbul: the evening outage has started
        vm.tick()
        assertEquals(2, outages.asked.size)
        assertEquals(listOf("o-active", "o-tonight"), vm.state.value.outages.map { it.id })
        clock.advance(90.minutes) // 23:30: the evening outage's end has passed
        vm.tick()
        assertEquals(listOf("o-active"), vm.state.value.outages.map { it.id })
    }

    @Test
    fun brokenSectionIsUnavailableWithoutHidingTheOthers() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val dto = parse(homeJson(markets = null, announcements = null, unavailable = """["markets","announcements"]"""))
        val vm = HomeViewModel(FakeHomeRepository(CachedResult(dto, clock.now(), null)), clock)

        assertEquals(Section.Unavailable, vm.state.value.markets)
        assertIs<Section.Ready<TodayPharmacies>>(vm.state.value.pharmacies)
    }

    @Test
    fun yesterdaysSavedMarketsAreNotShownAsToday() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val dto = parse(homeJson(MARKETS_TODAY, null))
        val vm = HomeViewModel(FakeHomeRepository(CachedResult(dto, clock.now(), ApiError(ApiError.Kind.NETWORK))), clock)
        assertIs<Section.Ready<TodayMarkets>>(vm.state.value.markets)

        clock.advance(6.hours) // 00:00 local on Dec 9
        vm.tick()

        assertEquals(Section.Unavailable, vm.state.value.markets)
    }

    @Test
    fun nothingAtAllOfflineOffersRetry() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val repo = FakeHomeRepository(CachedResult(null, null, ApiError(ApiError.Kind.NETWORK)))
        val vm = HomeViewModel(repo, clock)

        assertEquals(ApiError.Kind.NETWORK, vm.state.value.failed?.kind)
        assertEquals(Section.Unavailable, vm.state.value.pharmacies)

        repo.result = CachedResult(parse(homeJson(MARKETS_TODAY, null)), clock.now(), null)
        vm.refresh()

        assertEquals(null, vm.state.value.failed)
        assertTrue(vm.state.value.pharmacies is Section.Ready)
    }

    @Test
    fun libraryCardShowsCurrentOccupancyAndRefreshesEveryFewMinutes() {
        val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
        val libraries = FakeLibraries()
        val vm = HomeViewModel(FakeHomeRepository(CachedResult(parse(homeJson(null, null)), clock.now(), null)), clock, libraries)

        assertEquals(LibraryNow("[ÖRNEK] Kütüphane", 38, 60, clock.now()), vm.state.value.library)

        clock.advance(1.minutes)
        vm.tick()
        assertEquals(1, libraries.occupancyCalls, "not every minute")

        clock.advance(5.minutes)
        libraries.occupancy = ApiResult.Success(OccupancyDto(60, 41, "2026-12-08T07:06:00.000Z"))
        vm.tick()
        assertEquals(41, vm.state.value.library?.occupied)
    }

    @Test
    fun noLibraryOrNoAnswerHidesTheCard() {
        val clock = FakeClock(instant("2026-12-08T07:00:00Z"))
        val home = FakeHomeRepository(CachedResult(parse(homeJson(null, null)), clock.now(), null))

        assertNull(HomeViewModel(home, clock, FakeLibraries(units = ApiResult.Success(emptyList()))).state.value.library)
        val offline = FakeLibraries(occupancy = ApiResult.Failure(ApiError(ApiError.Kind.NETWORK)))
        val vm = HomeViewModel(home, clock, offline)
        assertNull(vm.state.value.library, "no stale number shown as 'now'")
        assertNull(HomeViewModel(home, clock).state.value.library)
    }
}
