package app.kestelim.a11y

import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.AnnouncementPageDto
import app.kestelim.data.localinfo.EmergencyContactDto
import app.kestelim.data.localinfo.MuhtarDto
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.market.MarketScheduleDto
import app.kestelim.data.market.WEEK_JSON
import app.kestelim.data.network.ApiJson
import app.kestelim.data.pharmacy.DUTY_JSON
import app.kestelim.data.pharmacy.DutyListingDto
import app.kestelim.feature.announcement.AnnouncementDetailScreen
import app.kestelim.feature.announcement.AnnouncementDetailViewModel
import app.kestelim.feature.announcement.AnnouncementsScreen
import app.kestelim.feature.announcement.AnnouncementsViewModel
import app.kestelim.feature.announcement.FakeLocalInfoRepository
import app.kestelim.feature.announcement.announcementDto
import app.kestelim.feature.appointment.AppointmentsHomeScreen
import app.kestelim.feature.appointment.BookingScreen
import app.kestelim.feature.appointment.BookingViewModel
import app.kestelim.feature.appointment.FakeAppointmentRepository
import app.kestelim.feature.complaint.ComplaintsHomeScreen
import app.kestelim.feature.complaint.ComplaintsHomeViewModel
import app.kestelim.feature.complaint.FakeComplaintRepository
import app.kestelim.feature.emergency.EmergencyContactsScreen
import app.kestelim.feature.emergency.EmergencyContactsViewModel
import app.kestelim.feature.event.EventDetailScreen
import app.kestelim.feature.event.EventDetailViewModel
import app.kestelim.feature.event.EventReminderViewModel
import app.kestelim.feature.event.EventsScreen
import app.kestelim.feature.event.EventsViewModel
import app.kestelim.feature.event.FakeEventRepository
import app.kestelim.feature.library.FakeLibraryRepository
import app.kestelim.feature.library.LibraryScreen
import app.kestelim.feature.library.LibraryViewModel
import app.kestelim.feature.market.FakeMarketRepository
import app.kestelim.feature.market.MarketScreen
import app.kestelim.feature.market.MarketViewModel
import app.kestelim.feature.neighborhood.NeighborhoodsScreen
import app.kestelim.feature.neighborhood.NeighborhoodsViewModel
import app.kestelim.feature.pharmacy.FakePharmacyRepository
import app.kestelim.feature.pharmacy.PharmacyScreen
import app.kestelim.feature.pharmacy.PharmacyViewModel
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking

/**
 * Accessibility audit (K-095) extended to the information, appointment, library, event and complaint-list
 * screens that were not covered yet (K-139). Each screen at 100 % and 200 % font size.
 */
@OptIn(ExperimentalTestApi::class)
class InfoAndBookingA11yTest {

    private val localInfo = object : FakeLocalInfoRepository() {
        override suspend fun emergencyContacts() = CachedResult(
            listOf(
                EmergencyContactDto("e1", "Acil Çağrı", "112", "EMERGENCY", 1),
                EmergencyContactDto("e2", "[ÖRNEK] Belediye çağrı merkezi", "0224 000 00 00", "MUNICIPALITY", 2),
            ),
            null,
            null,
        )
        override suspend fun neighborhoods() = CachedResult(
            listOf(
                NeighborhoodDto("n1", "[ÖRNEK] Kale", MuhtarDto("[ÖRNEK] Muhtar", "0224 000 00 01", "[ÖRNEK] Adres")),
                NeighborhoodDto("n2", "[ÖRNEK] Barakfakı"),
            ),
            null,
            null,
        )
    }

    @Test
    fun pharmacyScreenWithNearestButton() = scales { scale ->
        val clock = FakeClock(instant("2026-12-08T18:00:00Z"))
        val dto = ApiJson.decodeFromString(DutyListingDto.serializer(), DUTY_JSON)
        val vm = PharmacyViewModel(FakePharmacyRepository(CachedResult(dto, clock.now(), null)), clock)
        setContent { A11yHost(scale) { PharmacyScreen(vm, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 4)
        assertAccessible(density)
    }

    @Test
    fun marketScreen() = scales { scale ->
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val dto = ApiJson.decodeFromString(MarketScheduleDto.serializer(), WEEK_JSON)
        val vm = MarketViewModel(FakeMarketRepository(CachedResult(dto, clock.now(), null)), clock)
        setContent { A11yHost(scale) { MarketScreen(vm, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun emergencyContacts() = scales { scale ->
        val vm = EmergencyContactsViewModel(localInfo, FakeClock(instant("2026-12-08T09:00:00Z")))
        setContent { A11yHost(scale) { EmergencyContactsScreen(vm, onBack = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 3)
        assertAccessible(density)
    }

    @Test
    fun neighborhoods() = scales { scale ->
        val vm = NeighborhoodsViewModel(localInfo, FakeClock(instant("2026-12-08T09:00:00Z")))
        setContent { A11yHost(scale) { NeighborhoodsScreen(vm, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun announcementsListAndDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val at = "2026-12-08T09:00:00.000Z"
        val repo = object : FakeLocalInfoRepository() {}.apply {
            pages[0] = CachedResult(AnnouncementPageDto(at, 2, listOf(announcementDto("a1"), announcementDto("a2", type = "EMERGENCY"))), clock.now(), null)
        }
        setContent {
            A11yHost(scale) { AnnouncementsScreen(AnnouncementsViewModel(repo, clock), onOpen = {}, onBack = {}, onCallAlternative = {}) }
        }
        waitForIdle()
        assertTrue(clickableCount() >= 3)
        assertAccessible(density)
    }

    @Test
    fun announcementDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val vm = AnnouncementDetailViewModel(FakeLocalInfoRepository(), clock, "a1")
        setContent { A11yHost(scale) { AnnouncementDetailScreen(vm, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertAccessible(density)
    }

    @Test
    fun eventsList() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val repo = FakeEventRepository()
        setContent { A11yHost(scale) { EventsScreen(EventsViewModel(repo, clock), onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun eventDetailWithReminderChoices() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val repo = FakeEventRepository()
        val tokens = loggedIn()
        setContent {
            A11yHost(scale) {
                EventDetailScreen(
                    EventDetailViewModel(repo, clock, "ev1"),
                    EventReminderViewModel(tokens, repo, "ev1"),
                    onLogin = {},
                    onBack = {},
                    onCallAlternative = {},
                )
            }
        }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun appointmentsHome() = scales { scale ->
        setContent { A11yHost(scale) { AppointmentsHomeScreen(onNew = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun bookingFirstStep() = scales { scale ->
        val vm = BookingViewModel(FakeAppointmentRepository(), FakeClock(instant("2026-12-08T09:00:00Z"))) { "k" }
        setContent {
            A11yHost(scale) {
                BookingScreen(vm, onExit = {}, onLogin = {}, onOpenProfile = {}, onOpenMine = {}, onCallAlternative = {})
            }
        }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun libraryWhenLoggedIn() = scales { scale ->
        val vm = LibraryViewModel(loggedIn(), FakeLibraryRepository(), FakeClock(instant("2026-12-08T07:00:00Z"))) { "k" }
        setContent { A11yHost(scale) { LibraryScreen(vm, onBack = {}, onLogin = {}, onOpenProfile = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 3)
        assertAccessible(density)
    }

    @Test
    fun complaintsHome() = scales { scale ->
        setContent { A11yHost(scale) { ComplaintsHomeScreen(ComplaintsHomeViewModel(FakeComplaintRepository()), onNew = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 1)
        assertAccessible(density)
    }

    private fun loggedIn(): SecureTokenStore {
        val tokens = SecureTokenStore(InMemoryKeyValueStore())
        runBlocking { tokens.save(StoredTokens("a", "r")) }
        return tokens
    }

    private fun scales(block: ComposeUiTest.(Float) -> Unit) {
        for (scale in listOf(1f, 2f)) runComposeUiTest { block(scale) }
    }
}
