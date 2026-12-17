package app.kestelim.a11y

import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.event.EventDto
import app.kestelim.data.event.EventPageDto
import app.kestelim.data.event.EventReminderDto
import app.kestelim.data.event.EventRepository
import app.kestelim.data.event.eventJson
import app.kestelim.data.lostfound.LostFoundListDto
import app.kestelim.data.lostfound.lfListJson
import app.kestelim.data.lostfound.lfSummaryJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.outage.OutageDto
import app.kestelim.data.outage.OutagePageDto
import app.kestelim.data.outage.OutageRepository
import app.kestelim.data.outage.outageJson
import app.kestelim.data.outage.outagePageJson
import app.kestelim.data.poi.MapItemDto
import app.kestelim.data.poi.MapPageDto
import app.kestelim.data.poi.PoiRepository
import app.kestelim.data.poi.mapItemJson
import app.kestelim.data.poi.mapPageJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.data.survey.SurveySummaryDto
import app.kestelim.data.waste.WasteCalendarDto
import app.kestelim.data.waste.WasteRepository
import app.kestelim.data.waste.wasteJson
import app.kestelim.feature.event.EventsScreen
import app.kestelim.feature.event.EventsViewModel
import app.kestelim.feature.lostfound.FakeLostFoundRepository
import app.kestelim.feature.lostfound.LostFoundListScreen
import app.kestelim.feature.lostfound.LostFoundListViewModel
import app.kestelim.feature.outage.OUTAGES_PAGE
import app.kestelim.feature.outage.OutagesScreen
import app.kestelim.feature.outage.OutagesViewModel
import app.kestelim.feature.places.PLACES_PAGE
import app.kestelim.feature.places.PlacesScreen
import app.kestelim.feature.places.PlacesViewModel
import app.kestelim.feature.survey.FakeSurveyRepository
import app.kestelim.feature.survey.SurveysScreen
import app.kestelim.feature.survey.SurveysViewModel
import app.kestelim.feature.waste.NEIGHBORHOODS
import app.kestelim.feature.waste.WasteScreen
import app.kestelim.feature.waste.WasteViewModel
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test

/**
 * Offline, error and empty states of every Faz 4 list screen (K-151; CLAUDE.md §9 "çıkmaz sokak yok"):
 *  - FAILED: no network and nothing saved → "Tekrar dene" + "Telefonla ulaşın", never a blank screen;
 *  - OFFLINE: saved copy without network → the copy plus the "İnternet bağlantısı yok" banner;
 *  - EMPTY: the server answered with nothing → a plain sentence saying so (not an error).
 * Each state is also run through the accessibility audit at 100 % and 200 %.
 */
@OptIn(ExperimentalTestApi::class)
class Faz4StatesTest {

    private enum class Mode { FAILED, OFFLINE, EMPTY }

    private val now = instant("2026-12-09T08:00:00Z")
    private val offline = ApiError(ApiError.Kind.NETWORK)

    private fun <T> result(mode: Mode, full: T, empty: T): CachedResult<T> = when (mode) {
        Mode.FAILED -> CachedResult(null, null, offline)
        Mode.OFFLINE -> CachedResult(full, instant("2026-12-09T06:00:00Z"), offline)
        Mode.EMPTY -> CachedResult(empty, null, null)
    }

    private fun ComposeUiTest.assertState(mode: Mode, emptyText: String) {
        waitForIdle()
        when (mode) {
            Mode.FAILED -> {
                onNodeWithText("Tekrar dene").assertHasClickAction()
                onNodeWithText("Telefonla ulaşın").assertHasClickAction()
            }
            Mode.OFFLINE -> onNodeWithText("İnternet bağlantısı yok").assertExists()
            Mode.EMPTY -> onNodeWithText(emptyText, substring = true).assertExists()
        }
        assertAccessible(density)
    }

    private fun each(block: ComposeUiTest.(Mode, Float) -> Unit) {
        for (mode in Mode.entries) for (scale in listOf(1f, 2f)) runComposeUiTest { block(mode, scale) }
    }

    private fun neighborhood(): MyNeighborhood {
        val prefs = InMemoryKeyValueStore()
        return MyNeighborhood(prefs).also { it.set(NeighborhoodRef("n1", "[ÖRNEK] Bir")) }
    }

    @Test
    fun places() = each { mode, scale ->
        val repo = object : PoiRepository {
            override suspend fun map() = result(
                mode,
                ApiJson.decodeFromString(MapPageDto.serializer(), PLACES_PAGE),
                ApiJson.decodeFromString(MapPageDto.serializer(), mapPageJson(true)),
            )
            override suspend fun place(id: String) = CachedResult(ApiJson.decodeFromString(MapItemDto.serializer(), mapItemJson(id)), null, null)
        }
        setContent { A11yHost(scale) { PlacesScreen(PlacesViewModel(repo, FakeClock(now)), onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        assertState(mode, "Bu türde kayıtlı yer yok.")
    }

    @Test
    fun wasteDays() = each { mode, scale ->
        val repo = object : WasteRepository {
            override suspend fun calendar(neighborhoodId: String) = result(
                mode,
                ApiJson.decodeFromString(WasteCalendarDto.serializer(), wasteJson(neighborhoodId)),
                ApiJson.decodeFromString(WasteCalendarDto.serializer(), wasteJson(neighborhoodId, days = "")),
            )
        }
        val vm = WasteViewModel(repo, neighborhood(), { CachedResult(NEIGHBORHOODS, null, null) }, { null }, FakeClock(instant("2026-12-09T06:00:00Z")))
        setContent { A11yHost(scale) { WasteScreen(vm, onBack = {}, onCallAlternative = {}) } }
        assertState(mode, "Önümüzdeki iki haftada kayıtlı toplama günü yok.")
    }

    @Test
    fun outages() = each { mode, scale ->
        val repo = object : OutageRepository {
            override suspend fun outages(neighborhoodId: String?) = result(
                mode,
                ApiJson.decodeFromString(OutagePageDto.serializer(), OUTAGES_PAGE),
                ApiJson.decodeFromString(OutagePageDto.serializer(), outagePageJson()),
            )
            override suspend fun outage(id: String) = CachedResult(ApiJson.decodeFromString(OutageDto.serializer(), outageJson(id)), null, null)
        }
        val vm = OutagesViewModel(repo, neighborhood(), { CachedResult(NEIGHBORHOODS, null, null) }, FakeClock(now))
        setContent { A11yHost(scale) { OutagesScreen(vm, onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        assertState(mode, "Mahallenizde ve ilçe genelinde şu an bildirilmiş bir kesinti yok.")
    }

    @Test
    fun surveys() = each { mode, scale ->
        val repo = object : FakeSurveyRepository() {
            override suspend fun surveys(neighborhoodId: String?): CachedResult<List<SurveySummaryDto>> {
                val full = super.surveys(neighborhoodId).value!!
                return result(mode, full, emptyList())
            }
        }
        val vm = SurveysViewModel(repo, SecureTokenStore(InMemoryKeyValueStore()), MyNeighborhood(InMemoryKeyValueStore()), FakeClock(now))
        setContent { A11yHost(scale) { SurveysScreen(vm, onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        assertState(mode, "Şu an açık anket yok.")
    }

    @Test
    fun lostFound() = each { mode, scale ->
        val repo = object : FakeLostFoundRepository() {
            override suspend fun list(kind: String?, page: Int) = result(
                mode,
                ApiJson.decodeFromString(LostFoundListDto.serializer(), lfListJson(1, lfSummaryJson("a"))),
                ApiJson.decodeFromString(LostFoundListDto.serializer(), lfListJson(0)),
            )
        }
        setContent {
            A11yHost(scale) {
                LostFoundListScreen(LostFoundListViewModel(repo, FakeClock(now)), onOpen = {}, onNew = {}, onMine = {}, onBack = {}, onCallAlternative = {})
            }
        }
        assertState(mode, "Şu an yayında ilan yok.")
    }

    @Test
    fun events() = each { mode, scale ->
        val event = ApiJson.decodeFromString(EventDto.serializer(), eventJson())
        val repo = object : EventRepository {
            override suspend fun events() = result(mode, EventPageDto("x", 1, listOf(event)), EventPageDto("x", 0, emptyList()))
            override suspend fun event(id: String) = CachedResult(event, null, null)
            override suspend fun myReminders(): ApiResult<List<EventReminderDto>> = ApiResult.Success(emptyList())
            override suspend fun setReminder(eventId: String, minutesBefore: Int): ApiResult<EventReminderDto> = ApiResult.Failure(offline)
            override suspend fun removeReminder(eventId: String): ApiResult<Unit> = ApiResult.Success(Unit)
        }
        setContent { A11yHost(scale) { EventsScreen(EventsViewModel(repo, FakeClock(now)), onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        assertState(mode, "Yaklaşan etkinlik yok.")
    }
}
