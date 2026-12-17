package app.kestelim.feature.places

import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.network.ApiJson
import app.kestelim.data.poi.MapItemDto
import app.kestelim.data.poi.MapPageDto
import app.kestelim.data.poi.PoiRepository
import app.kestelim.data.poi.mapItemJson
import app.kestelim.data.poi.mapPageJson
import app.kestelim.data.remote.ApiError
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

internal class FakePoiRepository(private val page: String?) : PoiRepository {
    override suspend fun map(): CachedResult<MapPageDto> =
        page?.let { CachedResult(ApiJson.decodeFromString(MapPageDto.serializer(), it), null, null) }
            ?: CachedResult(null, null, ApiError(ApiError.Kind.NETWORK))

    override suspend fun place(id: String): CachedResult<MapItemDto> =
        CachedResult(ApiJson.decodeFromString(MapItemDto.serializer(), mapItemJson(id)), null, null)
}

/** Kestel centre-ish; places 1 km apart north of it. */
private val HOME = GeoPoint(40.20, 29.21)

internal val PLACES_PAGE = mapPageJson(
    false,
    mapItemJson("far", category = "PARK", name = "[ÖRNEK] A Parkı", lat = 40.23, lng = 29.21),
    mapItemJson("near", kind = "PHARMACY", category = "PHARMACY", name = "[ÖRNEK] Z Eczanesi", lat = 40.201, lng = 29.21),
    mapItemJson("mid", category = "HOSPITAL", name = "[ÖRNEK] Devlet Hastanesi", lat = 40.21, lng = 29.21),
    mapItemJson("new", category = "SPACEPORT", name = "[ÖRNEK] Yeni tür", lat = 40.22, lng = 29.21),
)

@OptIn(ExperimentalCoroutinesApi::class)
class PlacesViewModelTest {
    private val clock = FakeClock(instant("2026-12-08T09:00:00Z"))

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun vm() = PlacesViewModel(FakePoiRepository(PLACES_PAGE), clock)

    @Test
    fun withoutLocationListIsByCategoryOrderThenName() {
        val v = vm()
        val rows = PlaceRules.rows(v.state.value.content!!.places, null, null)
        assertEquals(listOf("mid", "near", "far", "new"), rows.map { it.place.id })
        assertNull(rows.first().distanceMeters)
        assertFalse(v.state.value.content!!.configured)
    }

    @Test
    fun unknownCategoryFallsUnderOther() {
        val places = vm().state.value.content!!.places
        assertEquals(PlaceCategory.OTHER, places.first { it.id == "new" }.category)
        assertEquals(
            listOf(PlaceCategory.HOSPITAL, PlaceCategory.PHARMACY, PlaceCategory.PARK, PlaceCategory.OTHER),
            PlaceRules.categoriesPresent(places),
        )
    }

    @Test
    fun categoryFilterKeepsOnlyThatLayer() {
        val v = vm()
        v.selectCategory(PlaceCategory.PHARMACY)
        assertEquals(listOf("near"), PlaceRules.rows(v.state.value.content!!.places, v.filter.value.category, null).map { it.place.id })
    }

    @Test
    fun nearestSortsByDistanceAfterTheLocationArrives() {
        val v = vm()
        val answer = CompletableDeferred<LocationResult>()
        v.findNearest(LocationProvider { answer.await() })
        assertEquals(NearestState.LOCATING, v.filter.value.nearest)
        answer.complete(LocationResult.Found(HOME))
        assertEquals(NearestState.ON, v.filter.value.nearest)
        val rows = PlaceRules.rows(v.state.value.content!!.places, null, v.filter.value.origin)
        assertEquals(listOf("near", "mid", "new", "far"), rows.map { it.place.id })
        assertEquals(111.0, rows.first().distanceMeters!!, 2.0)

        v.stopNearest()
        assertNull(v.filter.value.origin)
        assertEquals(NearestState.OFF, v.filter.value.nearest)
    }

    @Test
    fun refusedLocationKeepsTheListWorking() {
        val v = vm()
        v.findNearest(LocationProvider { LocationResult.Denied })
        assertEquals(NearestState.DENIED, v.filter.value.nearest)
        assertNull(v.filter.value.origin)
        assertEquals(4, PlaceRules.rows(v.state.value.content!!.places, null, v.filter.value.origin).size)

        v.findNearest(LocationProvider { LocationResult.Unavailable })
        assertEquals(NearestState.UNAVAILABLE, v.filter.value.nearest)
    }

    @Test
    fun secondTapWhileLocatingIsIgnored() {
        val v = vm()
        var calls = 0
        val answer = CompletableDeferred<LocationResult>()
        val provider = LocationProvider { calls++; answer.await() }
        v.findNearest(provider)
        v.findNearest(provider)
        assertEquals(1, calls)
    }

    @Test
    fun nothingSavedAndOfflineIsAnError() {
        val v = PlacesViewModel(FakePoiRepository(null), clock)
        assertEquals(ApiError.Kind.NETWORK, v.state.value.error?.kind)
    }
}
