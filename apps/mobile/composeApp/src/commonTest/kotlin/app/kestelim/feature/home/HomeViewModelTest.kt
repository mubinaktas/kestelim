package app.kestelim.feature.home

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
    fun recentAnnouncementsSkipEndedOnesAndAreCapped() {
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val ids = (1..7).map { "n$it" }
        val items = ids.map { announcementJson(it) } + announcementJson("ended", end = "2026-12-08T12:00:00.000Z")
        val dto = parse(homeJson(MARKETS_TODAY, pageJson(items.size, *items.toTypedArray())))
        val vm = HomeViewModel(FakeHomeRepository(CachedResult(dto, clock.now(), null)), clock)

        val recent = vm.state.value.recent
        assertEquals(HomeMapping.RECENT_ON_HOME, recent.size)
        assertTrue(recent.none { it.id == "ended" }, "an announcement whose window ended must not be on the carousel")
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
}
