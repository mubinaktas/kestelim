package app.kestelim.feature.announcement

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.AnnouncementDto
import app.kestelim.data.localinfo.AnnouncementPageDto
import app.kestelim.data.localinfo.EmergencyContactDto
import app.kestelim.data.localinfo.LocalInfoRepository
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.localinfo.announcementJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

internal fun announcementDto(id: String, type: String = "ANNOUNCEMENT", end: String? = null): AnnouncementDto =
    ApiJson.decodeFromString(AnnouncementDto.serializer(), announcementJson(id, type, end))

internal open class FakeLocalInfoRepository : LocalInfoRepository {
    val pages = mutableMapOf<Int, CachedResult<AnnouncementPageDto>>()
    override suspend fun emergencyContacts(): CachedResult<List<EmergencyContactDto>> = CachedResult(emptyList(), null, null)
    override suspend fun neighborhoods(): CachedResult<List<NeighborhoodDto>> = CachedResult(emptyList(), null, null)
    override suspend fun announcements(neighborhoodId: String?, offset: Int): CachedResult<AnnouncementPageDto> =
        pages[offset] ?: CachedResult(null, null, ApiError(ApiError.Kind.NETWORK))
    override suspend fun announcement(id: String): CachedResult<AnnouncementDto> = CachedResult(announcementDto(id), null, null)
}

@OptIn(ExperimentalCoroutinesApi::class)
class AnnouncementsViewModelTest {
    private val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
    private val at = "2026-12-08T09:00:00.000Z"

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun loadMoreAppendsTheNextPageWithoutDuplicates() {
        val repo = FakeLocalInfoRepository().apply {
            pages[0] = CachedResult(AnnouncementPageDto(at, 3, listOf(announcementDto("a1"), announcementDto("a2"))), clock.now(), null)
            pages[2] = CachedResult(AnnouncementPageDto(at, 3, listOf(announcementDto("a2"), announcementDto("a3"))), clock.now(), null)
        }
        val vm = AnnouncementsViewModel(repo, clock)
        assertTrue(vm.state.value.canLoadMore)

        vm.loadMore()

        assertEquals(listOf("a1", "a2", "a3"), vm.state.value.items?.map { it.id })
        assertFalse(vm.state.value.canLoadMore)
    }

    @Test
    fun offlineCopyHidesEndedItemsAndDoesNotPage() {
        val ended = announcementDto("old", type = "OUTAGE", end = "2026-12-08T08:00:00.000Z")
        val repo = FakeLocalInfoRepository().apply {
            pages[0] = CachedResult(
                AnnouncementPageDto(at, 5, listOf(ended, announcementDto("a1", type = "EMERGENCY"))),
                instant("2026-12-08T07:00:00Z"),
                ApiError(ApiError.Kind.NETWORK),
            )
        }
        val vm = AnnouncementsViewModel(repo, clock)

        val state = vm.state.value
        assertEquals(listOf("a1"), state.items?.map { it.id })
        assertEquals(AnnouncementType.EMERGENCY, state.items?.single()?.type)
        assertEquals(instant("2026-12-08T07:00:00Z"), state.offlineSavedAt)
        assertFalse(state.canLoadMore)
    }

    @Test
    fun failedLoadMoreKeepsTheListAndShowsAnError() {
        val repo = FakeLocalInfoRepository().apply {
            pages[0] = CachedResult(AnnouncementPageDto(at, 3, listOf(announcementDto("a1"))), clock.now(), null)
        }
        val vm = AnnouncementsViewModel(repo, clock)

        vm.loadMore()

        assertEquals(1, vm.state.value.items?.size)
        assertEquals(ApiError.Kind.NETWORK, vm.state.value.loadMoreError?.kind)
    }

    @Test
    fun unknownTypeIsAPlainAnnouncement() {
        assertEquals(AnnouncementType.ANNOUNCEMENT, AnnouncementType.from("SURVEY"))
    }
}
