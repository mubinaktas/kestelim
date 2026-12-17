package app.kestelim.a11y

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.runComposeUiTest
import androidx.compose.ui.unit.dp
import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
import app.kestelim.data.auth.LoginOutcome
import app.kestelim.data.remote.ApiResult
import app.kestelim.feature.auth.LoginScreen
import app.kestelim.feature.auth.LoginViewModel
import app.kestelim.feature.complaint.ComplaintDetailScreen
import app.kestelim.feature.complaint.ComplaintDetailViewModel
import app.kestelim.feature.complaint.ComplaintFormScreen
import app.kestelim.feature.complaint.ComplaintFormViewModel
import app.kestelim.feature.complaint.FakeComplaintRepository
import app.kestelim.feature.complaint.detailDto
import app.kestelim.feature.places.FakePoiRepository
import app.kestelim.feature.places.PLACES_PAGE
import app.kestelim.feature.places.PlaceDetailScreen
import app.kestelim.feature.places.PlaceDetailViewModel
import app.kestelim.feature.places.PlacesScreen
import app.kestelim.feature.places.PlacesViewModel
import app.kestelim.feature.outage.FakeOutageRepository
import app.kestelim.feature.outage.OutageDetailScreen
import app.kestelim.feature.outage.OutageDetailViewModel
import app.kestelim.feature.outage.OutagesScreen
import app.kestelim.feature.outage.OutagesViewModel
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.feature.survey.FakeSurveyRepository
import app.kestelim.feature.survey.SurveyDetailScreen
import app.kestelim.feature.survey.SurveyDetailViewModel
import app.kestelim.feature.survey.SurveysScreen
import app.kestelim.feature.survey.SurveysViewModel
import app.kestelim.feature.lostfound.FakeLostFoundRepository
import app.kestelim.feature.lostfound.LostFoundFormScreen
import app.kestelim.feature.lostfound.LostFoundFormViewModel
import app.kestelim.feature.lostfound.LostFoundListScreen
import app.kestelim.feature.lostfound.LostFoundListViewModel
import app.kestelim.feature.services.ServicesScreen
import app.kestelim.feature.waste.FakeWasteRepository
import app.kestelim.feature.waste.NEIGHBORHOODS
import app.kestelim.feature.waste.WasteScreen
import app.kestelim.feature.waste.WasteViewModel
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFails
import kotlin.test.assertTrue

private object NoAuth : AuthRepository {
    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> = AuthResult.Success(Unit)
    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> = AuthResult.Failure(AuthError.UNKNOWN)
    override suspend fun logout() = Unit
}

/** Screens a citizen reaches most, at normal and 200 % font size (CLAUDE.md §9, §14; K-095). */
@OptIn(ExperimentalTestApi::class)
class ScreensA11yTest {

    @Test
    fun auditCatchesAnUnlabelledTinyButton() = runComposeUiTest {
        setContent { A11yHost { Box(Modifier.size(24.dp).clickable {}) } }
        val e = assertFails { assertAccessible(density) }
        assertTrue("no text or content description" in e.message.orEmpty())
        assertTrue("touch area" in e.message.orEmpty())
    }

    @Test
    fun servicesScreen() = scales { scale ->
        setContent { A11yHost(scale) { ServicesScreen(onOpen = {}) } }
        assertTrue(clickableCount() >= 3)
        assertAccessible(density)
    }

    @Test
    fun loginScreen() = scales { scale ->
        setContent { A11yHost(scale) { LoginScreen(LoginViewModel(NoAuth), onBack = {}, onLoggedIn = {}) } }
        assertAccessible(density)
    }

    @Test
    fun complaintForm() = scales { scale ->
        val vm = ComplaintFormViewModel(FakeComplaintRepository(), newKey = { "k" })
        setContent {
            A11yHost(scale) {
                ComplaintFormScreen(vm, onBack = {}, onLogin = {}, onOpenProfile = {}, onCallAlternative = {})
            }
        }
        waitForIdle()
        assertTrue(clickableCount() >= 3)
        assertAccessible(density)
    }

    @Test
    fun complaintRatingStarsAreReadOutOneByOne() = scales { scale ->
        val repo = object : FakeComplaintRepository() {
            override suspend fun detail(trackingNo: String) = ApiResult.Success(detailDto(trackingNo, status = "RESOLVED", canRate = true))
        }
        val vm = ComplaintDetailViewModel(repo, "KST-2026-000123")
        setContent { A11yHost(scale) { ComplaintDetailScreen(vm, onBack = {}, onCallAlternative = {}) } }
        waitUntil(timeoutMillis = 5_000) { onAllNodesWithContentDescription("yıldız", substring = true).fetchSemanticsNodes().size == 5 }
        assertAccessible(density)
        assertEquals(5, onAllNodesWithContentDescription("yıldız", substring = true).fetchSemanticsNodes().size)
    }

    @Test
    fun placesListAndDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        val repo = FakePoiRepository(PLACES_PAGE)
        setContent { A11yHost(scale) { PlacesScreen(PlacesViewModel(repo, clock), onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 5)
        assertAccessible(density)
    }

    @Test
    fun placeDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-08T09:00:00Z"))
        setContent { A11yHost(scale) { PlaceDetailScreen(PlaceDetailViewModel(FakePoiRepository(PLACES_PAGE), clock, "p1"), onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun wasteScreen() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T06:00:00Z"))
        val prefs = InMemoryKeyValueStore()
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Bir"))
        val vm = WasteViewModel(FakeWasteRepository(), MyNeighborhood(prefs), { CachedResult(NEIGHBORHOODS, null, null) }, { null }, clock)
        setContent { A11yHost(scale) { WasteScreen(vm, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun outagesListAndDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val prefs = InMemoryKeyValueStore()
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Bir"))
        val vm = OutagesViewModel(FakeOutageRepository(), MyNeighborhood(prefs), { CachedResult(NEIGHBORHOODS, null, null) }, clock)
        setContent { A11yHost(scale) { OutagesScreen(vm, onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 4)
        assertAccessible(density)
    }

    @Test
    fun outageDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        setContent { A11yHost(scale) { OutageDetailScreen(OutageDetailViewModel(FakeOutageRepository(), clock, "o1"), onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 2)
        assertAccessible(density)
    }

    @Test
    fun surveysList() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val vm = SurveysViewModel(FakeSurveyRepository(), SecureTokenStore(InMemoryKeyValueStore()), MyNeighborhood(InMemoryKeyValueStore()), clock)
        setContent { A11yHost(scale) { SurveysScreen(vm, onOpen = {}, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 4)
        assertAccessible(density)
    }

    @Test
    fun surveyBallotWhenLoggedIn() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val tokens = SecureTokenStore(InMemoryKeyValueStore())
        kotlinx.coroutines.runBlocking { tokens.save(StoredTokens("a", "r")) }
        val vm = SurveyDetailViewModel(FakeSurveyRepository(), tokens, "s1", clock)
        setContent { A11yHost(scale) { SurveyDetailScreen(vm, onLogin = {}, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 6) // 2 + 3 options, submit, back
        assertAccessible(density)
    }

    @Test
    fun surveyResults() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val repo = FakeSurveyRepository(closesAt = "2026-12-08T21:00:00.000Z", resultsAvailable = true)
        val vm = SurveyDetailViewModel(repo, SecureTokenStore(InMemoryKeyValueStore()), "s1", clock)
        setContent { A11yHost(scale) { SurveyDetailScreen(vm, onLogin = {}, onBack = {}, onCallAlternative = {}) } }
        waitForIdle()
        assertAccessible(density)
    }

    @Test
    fun lostFoundListAndDetail() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        setContent {
            A11yHost(scale) {
                LostFoundListScreen(LostFoundListViewModel(FakeLostFoundRepository(), clock), onOpen = {}, onNew = {}, onMine = {}, onBack = {}, onCallAlternative = {})
            }
        }
        waitForIdle()
        assertTrue(clickableCount() >= 6)
        assertAccessible(density)
    }

    @Test
    fun lostFoundFormWhenLoggedIn() = scales { scale ->
        val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
        val tokens = SecureTokenStore(InMemoryKeyValueStore())
        kotlinx.coroutines.runBlocking { tokens.save(StoredTokens("a", "r")) }
        val vm = LostFoundFormViewModel(FakeLostFoundRepository(), tokens, { CachedResult(NEIGHBORHOODS, null, null) }, null, clock) { "k" }
        setContent { A11yHost(scale) { LostFoundFormScreen(vm, onLogin = {}, onDone = {}, onBack = {}) } }
        waitForIdle()
        assertTrue(clickableCount() >= 10)
        assertAccessible(density)
    }

    private fun scales(block: androidx.compose.ui.test.ComposeUiTest.(Float) -> Unit) {
        for (scale in listOf(1f, 2f)) runComposeUiTest { block(scale) }
    }
}
