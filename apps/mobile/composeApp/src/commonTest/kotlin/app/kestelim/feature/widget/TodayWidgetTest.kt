package app.kestelim.feature.widget

import app.kestelim.data.remote.ApiError
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.home.HomeRepository
import app.kestelim.data.home.HomeSummaryDto
import app.kestelim.data.network.ApiJson
import app.kestelim.data.pharmacy.DUTY_JSON
import app.kestelim.feature.widget.TodayWidgetModel.MarketsState
import app.kestelim.feature.widget.TodayWidgetModel.PharmaciesState
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue

private fun markets(configured: Boolean, status: String = "SCHEDULED") = """
{ "at": "2026-12-08T18:00:00.000Z", "date": "2026-12-08", "configured": $configured, "markets": ${if (!configured) "[]" else """[
  { "market": { "id": "m1", "name": "[ÖRNEK] Salı Pazarı", "neighborhoodName": "[ÖRNEK] Mahalle", "address": "[ÖRNEK] Yer" },
    "date": "2026-12-08", "status": "$status", "opensAt": null, "closesAt": null,
    "opensAtLocal": "08:00", "closesAtLocal": "18:00", "address": "[ÖRNEK] Yer", "note": null, "openNow": false } ]"""} }
"""

private fun summary(markets: String? = markets(true), pharmacies: String? = DUTY_JSON) = ApiJson.decodeFromString(
    HomeSummaryDto.serializer(),
    """{ "at": "2026-12-08T18:00:00.000Z", "date": "2026-12-08", "markets": ${markets ?: "null"},
        "pharmacies": ${pharmacies ?: "null"}, "announcements": null, "gallery": [], "unavailable": [] }""",
)

class TodayWidgetTest {
    private val evening = instant("2026-12-08T18:00:00Z") // 21:00 in Kestel

    @Test
    fun eveningShowsTheNightShiftInLocalTimeAndTodaysMarket() {
        val snap = TodayWidgetMapping.build(summary(), evening, fromCache = false)
        val model = TodayWidgetModel.of(snap, evening)

        val line = assertIs<PharmaciesState.List>(model.pharmacies).items.single()
        assertEquals("19:00", line.from)
        assertEquals("09:00", line.until)
        assertTrue(line.onDutyNow)
        assertEquals("0224 000 00 00", line.phone)
        assertEquals("[ÖRNEK] Salı Pazarı", assertIs<MarketsState.List>(model.markets).items.single().name)
        assertFalse(model.pharmacyWarning)
    }

    @Test
    fun afterMidnightTheShiftStaysButYesterdaysMarketIsNotShownAsToday() {
        val snap = TodayWidgetMapping.build(summary(), evening, fromCache = false)
        val model = TodayWidgetModel.of(snap, instant("2026-12-08T22:30:00Z")) // 01:30 on the 9th

        assertIs<PharmaciesState.List>(model.pharmacies)
        assertEquals(MarketsState.Unknown, model.markets)
    }

    @Test
    fun endedShiftDisappearsAtExactly0900() {
        val snap = TodayWidgetMapping.build(summary(), evening, fromCache = false)
        assertEquals(PharmaciesState.NoneLeftToday, TodayWidgetModel.of(snap, instant("2026-12-09T06:00:00Z")).pharmacies)
    }

    @Test
    fun staleSourceShowsTheCallFirstWarning() {
        val stale = DUTY_JSON.replace("\"stale\": false", "\"stale\": true")
        val model = TodayWidgetModel.of(TodayWidgetMapping.build(summary(pharmacies = stale), evening, false), evening)
        assertTrue(model.pharmacyWarning)
    }

    @Test
    fun missingCalendarIsNotTheSameAsNoMarketToday() {
        val notConfigured = TodayWidgetModel.of(TodayWidgetMapping.build(summary(markets(false)), evening, false), evening)
        assertEquals(MarketsState.NotConfigured, notConfigured.markets)

        val unavailable = TodayWidgetModel.of(TodayWidgetMapping.build(summary(markets = null, pharmacies = null), evening, false), evening)
        assertEquals(MarketsState.Unknown, unavailable.markets)
        assertEquals(PharmaciesState.Unavailable, unavailable.pharmacies)
    }

    @Test
    fun cancelledMarketIsFlagged() {
        val model = TodayWidgetModel.of(TodayWidgetMapping.build(summary(markets(true, "CANCELLED")), evening, false), evening)
        assertTrue(assertIs<MarketsState.List>(model.markets).items.single().cancelled)
    }

    @Test
    fun nothingSavedYetDrawsUnavailableNotFakeData() {
        val model = TodayWidgetModel.of(null, evening)
        assertEquals(PharmaciesState.Unavailable, model.pharmacies)
        assertEquals(MarketsState.Unknown, model.markets)
        assertNull(model.updatedAt)
    }

    @Test
    fun refresherStoresTheSnapshotAndFallsBackToItWhenEverythingFails() = runTest {
        val clock = FakeClock(evening)
        var result: CachedResult<HomeSummaryDto> = CachedResult(summary(), evening, null)
        val repo = object : HomeRepository {
            override suspend fun summary(neighborhoodId: String?) = result
        }
        val store = TodayWidgetStore(InMemoryKeyValueStore())
        val refresher = TodayWidgetRefresher(repo, store, clock)

        val fresh = refresher.refresh()
        assertEquals(fresh, store.read())

        result = CachedResult(null, null, ApiError(ApiError.Kind.NETWORK))
        assertEquals(fresh, refresher.refresh())
    }
}
