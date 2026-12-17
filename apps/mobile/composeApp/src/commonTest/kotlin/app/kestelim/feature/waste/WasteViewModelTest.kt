package app.kestelim.feature.waste

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.data.waste.WasteCalendarDto
import app.kestelim.data.waste.WasteRepository
import app.kestelim.data.waste.wasteJson
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import kotlinx.datetime.LocalDate

internal class FakeWasteRepository(var online: Boolean = true) : WasteRepository {
    val asked = mutableListOf<String>()
    override suspend fun calendar(neighborhoodId: String): CachedResult<WasteCalendarDto> {
        asked += neighborhoodId
        return if (online) CachedResult(ApiJson.decodeFromString(WasteCalendarDto.serializer(), wasteJson(neighborhoodId)), null, null)
        else CachedResult(null, null, ApiError(ApiError.Kind.NETWORK))
    }
}

internal val NEIGHBORHOODS = listOf(NeighborhoodDto("n1", "[ÖRNEK] Bir"), NeighborhoodDto("n2", "[ÖRNEK] İki"))

@OptIn(ExperimentalCoroutinesApi::class)
class WasteViewModelTest {
    private val clock = FakeClock(instant("2026-12-09T06:00:00Z"))
    private val prefs = InMemoryKeyValueStore()

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun vm(repo: WasteRepository = FakeWasteRepository(), profile: NeighborhoodRef? = null) = WasteViewModel(
        repository = repo,
        myNeighborhood = MyNeighborhood(prefs),
        loadNeighborhoods = { CachedResult(NEIGHBORHOODS, null, null) },
        profileNeighborhood = { profile },
        clock = clock,
    )

    @Test
    fun guestWithoutChoiceIsAskedToPick() {
        val repo = FakeWasteRepository()
        val v = vm(repo)
        assertNull(v.state.value.neighborhood)
        assertEquals(2, v.state.value.options.size)
        assertTrue(repo.asked.isEmpty())
    }

    @Test
    fun profileNeighbourhoodIsUsedAndRemembered() {
        val v = vm(profile = NeighborhoodRef("n2", "[ÖRNEK] İki"))
        assertEquals("n2", v.state.value.calendar?.neighborhoodId)
        assertEquals("n2", MyNeighborhood(prefs).state.value?.id)
    }

    @Test
    fun savedChoiceWinsOverProfile() {
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Bir"))
        val v = vm(profile = NeighborhoodRef("n2", "[ÖRNEK] İki"))
        assertEquals("n1", v.state.value.neighborhood?.id)
    }

    @Test
    fun pastAndEmptyDaysAreDroppedAndMovesKeepTheirOtherDay() {
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Bir"))
        val days = vm().state.value.calendar!!.days
        assertEquals(listOf(LocalDate(2026, 12, 9), LocalDate(2026, 12, 10)), days.map { it.date })
        val moved = days[0].items[0]
        assertEquals(WasteStatus.MOVED_AWAY, moved.status)
        assertEquals(LocalDate(2026, 12, 10), moved.otherDate)
        assertEquals(WasteType.OTHER, days[0].items[1].type) // unknown "COMPOST"
        assertEquals(WasteStatus.MOVED_HERE, days[1].items[0].status)
    }

    @Test
    fun pickingANeighbourhoodSavesItAndLoads() {
        val repo = FakeWasteRepository()
        val v = vm(repo)
        v.select(NeighborhoodRef("n2", "[ÖRNEK] İki"))
        assertEquals(listOf("n2"), repo.asked)
        assertEquals("n2", MyNeighborhood(prefs).state.value?.id)
        assertEquals("n2", v.state.value.calendar?.neighborhoodId)
    }

    @Test
    fun offlineWithoutCopyShowsErrorAndRetryWorks() {
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Bir"))
        val repo = FakeWasteRepository(online = false)
        val v = vm(repo)
        assertEquals(ApiError.Kind.NETWORK, v.state.value.error?.kind)
        repo.online = true
        v.refresh()
        assertNull(v.state.value.error)
        assertEquals(2, v.state.value.calendar?.days?.size)
    }
}
