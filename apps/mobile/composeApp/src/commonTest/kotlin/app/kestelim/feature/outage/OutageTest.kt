package app.kestelim.feature.outage

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.network.ApiJson
import app.kestelim.data.outage.OutageDto
import app.kestelim.data.outage.OutagePageDto
import app.kestelim.data.outage.OutageRepository
import app.kestelim.data.outage.outageJson
import app.kestelim.data.outage.outagePageJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

internal fun outage(id: String, startsAt: String, endsAt: String?, resolvedAt: String? = null) =
    ApiJson.decodeFromString(OutageDto.serializer(), outageJson(id, startsAt = startsAt, endsAt = endsAt, resolvedAt = resolvedAt)).toDomain()

/** "o-active" ongoing, "o-tonight" planned later today, "o-tomorrow", "o-over" (end passed), "o-fixed". */
internal val OUTAGES_PAGE = outagePageJson(
    outageJson("o-tomorrow", startsAt = "2026-12-10T06:00:00.000Z", endsAt = "2026-12-10T10:00:00.000Z", status = "PLANNED"),
    outageJson("o-over", startsAt = "2026-12-09T01:00:00.000Z", endsAt = "2026-12-09T05:00:00.000Z", status = "ENDED"),
    outageJson("o-tonight", utility = "ELECTRICITY", startsAt = "2026-12-09T19:00:00.000Z", endsAt = "2026-12-09T20:30:00.000Z", status = "PLANNED"),
    outageJson("o-active", startsAt = "2026-12-09T06:00:00.000Z", endsAt = null),
    outageJson("o-fixed", startsAt = "2026-12-09T02:00:00.000Z", endsAt = null, resolvedAt = "2026-12-09T04:00:00.000Z", status = "RESOLVED"),
)

internal class FakeOutageRepository(var online: Boolean = true) : OutageRepository {
    val asked = mutableListOf<String?>()
    override suspend fun outages(neighborhoodId: String?): CachedResult<OutagePageDto> {
        asked += neighborhoodId
        return if (online) CachedResult(ApiJson.decodeFromString(OutagePageDto.serializer(), OUTAGES_PAGE), null, null)
        else CachedResult(null, null, ApiError(ApiError.Kind.NETWORK))
    }

    override suspend fun outage(id: String) = CachedResult(ApiJson.decodeFromString(OutageDto.serializer(), outageJson(id)), null, null)
}

@OptIn(ExperimentalCoroutinesApi::class)
class OutageTest {
    // 11:00 in Istanbul on 9 December.
    private val clock = FakeClock(instant("2026-12-09T08:00:00Z"))

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun statusFollowsTheApiRules() {
        val now = clock.now()
        assertEquals(OutageStatus.PLANNED, outage("a", "2026-12-09T09:00:00Z", null).statusAt(now))
        assertEquals(OutageStatus.ACTIVE, outage("a", "2026-12-09T08:00:00Z", "2026-12-09T08:00:01Z").statusAt(now))
        assertEquals(OutageStatus.ENDED, outage("a", "2026-12-09T07:00:00Z", "2026-12-09T08:00:00Z").statusAt(now))
        assertEquals(OutageStatus.RESOLVED, outage("a", "2026-12-09T09:00:00Z", null, resolvedAt = "2026-12-09T07:00:00Z").statusAt(now))
    }

    @Test
    fun listOrderIsActivePlannedEndedResolved() {
        val v = OutagesViewModel(FakeOutageRepository(), MyNeighborhood(InMemoryKeyValueStore()), { CachedResult(emptyList(), null, null) }, clock)
        assertEquals(listOf("o-active", "o-tonight", "o-tomorrow", "o-over", "o-fixed"), v.state.value.items?.map { it.id })
    }

    @Test
    fun homeCardShowsOngoingAndLaterTodayUntilIstanbulMidnight() {
        val items = ApiJson.decodeFromString(OutagePageDto.serializer(), OUTAGES_PAGE).items.map { it.toDomain() }
        assertEquals(listOf("o-active", "o-tonight"), OutageRules.forToday(items, clock.now()).map { it.id })
        // 23:30 Istanbul: "o-tomorrow" (09:00 next day) is still not today.
        assertEquals(listOf("o-active"), OutageRules.forToday(items, instant("2026-12-09T20:30:00Z")).map { it.id })
        // 00:30 Istanbul on the 10th: the morning outage is planned for "today" now.
        assertEquals(listOf("o-active", "o-tomorrow"), OutageRules.forToday(items, instant("2026-12-09T21:30:00Z")).map { it.id })
    }

    @Test
    fun mahallemFiltersAndShowAllDropsTheFilter() {
        val prefs = InMemoryKeyValueStore()
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Bir"))
        val repo = FakeOutageRepository()
        val v = OutagesViewModel(repo, MyNeighborhood(prefs), { CachedResult(listOf(NeighborhoodDto("n2", "[ÖRNEK] İki")), null, null) }, clock)
        v.setShowAll(true)
        v.selectNeighborhood(NeighborhoodRef("n2", "[ÖRNEK] İki"))
        assertEquals(listOf("n1", null, "n2"), repo.asked)
        assertEquals("n2", MyNeighborhood(prefs).state.value?.id)
        assertEquals(false, v.state.value.showAll)
        assertEquals(1, v.state.value.options.size)
    }

    @Test
    fun guestWithoutMahallemSeesEverything() {
        val repo = FakeOutageRepository()
        OutagesViewModel(repo, MyNeighborhood(InMemoryKeyValueStore()), { CachedResult(emptyList(), null, null) }, clock)
        assertEquals(listOf<String?>(null), repo.asked)
    }

    @Test
    fun offlineWithoutCopyIsAnError() {
        val v = OutagesViewModel(FakeOutageRepository(online = false), MyNeighborhood(InMemoryKeyValueStore()), { CachedResult(emptyList(), null, null) }, clock)
        assertEquals(ApiError.Kind.NETWORK, v.state.value.error?.kind)
        assertNull(v.state.value.items)
    }
}
