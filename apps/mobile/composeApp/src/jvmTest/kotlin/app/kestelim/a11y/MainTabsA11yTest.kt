package app.kestelim.a11y

import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
import app.kestelim.data.auth.LoginOutcome
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.home.HomeRepository
import app.kestelim.data.home.HomeSummaryDto
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.network.ApiJson
import app.kestelim.data.pharmacy.DUTY_JSON
import app.kestelim.data.profile.NotificationSettingsDto
import app.kestelim.data.profile.ProfileDto
import app.kestelim.data.profile.ProfileRepository
import app.kestelim.data.profile.profileJson
import app.kestelim.data.remote.ApiResult
import app.kestelim.feature.home.HomeScreen
import app.kestelim.feature.home.HomeViewModel
import app.kestelim.feature.profile.ProfileScreen
import app.kestelim.feature.profile.ProfileViewModel
import app.kestelim.testing.InMemoryKeyValueStore
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertTrue

private val HOME = """
{ "at": "2026-12-08T18:00:00.000Z", "date": "2026-12-08", "markets": null,
  "pharmacies": $DUTY_JSON, "announcements": null, "gallery": [], "unavailable": [] }
"""

private class StaticProfileRepository : ProfileRepository {
    private val p = ApiJson.decodeFromString(ProfileDto.serializer(), profileJson())
    override suspend fun me() = ApiResult.Success(p)
    override suspend fun update(fullName: String, neighborhoodId: String?) = ApiResult.Success(p)
    override suspend fun acceptKvkk(version: String) = ApiResult.Success(p)
    override suspend fun setNotifications(settings: NotificationSettingsDto) = ApiResult.Success(settings)
    override suspend fun deleteAccount() = ApiResult.Success(Unit)
    override suspend fun exportData() = ApiResult.Success("{}")
    override suspend fun logoutAllDevices() = ApiResult.Success(Unit)
}

private class LocalOnlyAuth(private val tokens: SecureTokenStore) : AuthRepository {
    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> = AuthResult.Failure(AuthError.UNKNOWN)
    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> = AuthResult.Failure(AuthError.UNKNOWN)
    override suspend fun logout() = tokens.clear()
}

/** Home and Profile tabs: the first screen everybody sees and the one with switches (K-095). */
@OptIn(ExperimentalTestApi::class)
class MainTabsA11yTest {

    @Test
    fun homeTab() {
        for (scale in listOf(1f, 2f)) runComposeUiTest {
            val dto = ApiJson.decodeFromString(HomeSummaryDto.serializer(), HOME)
            val vm = HomeViewModel(object : HomeRepository {
                override suspend fun summary(neighborhoodId: String?) = CachedResult(dto, null, null)
            })
            setContent { A11yHost(scale) { HomeScreen(vm, onQuickAction = {}, onOpenAnnouncement = {}) } }
            waitForIdle()
            assertTrue(clickableCount() >= 6, "quick actions + today cards")
            assertAccessible(density)
        }
    }

    @Test
    fun profileTabLoggedIn() {
        for (scale in listOf(1f, 2f)) runComposeUiTest {
            val tokens = SecureTokenStore(InMemoryKeyValueStore())
            runBlocking { tokens.save(StoredTokens("a", "r")) }
            val vm = ProfileViewModel(tokens, LocalOnlyAuth(tokens), StaticProfileRepository()) {
                CachedResult(listOf(NeighborhoodDto("n1", "[ÖRNEK] Mahalle")), null, null)
            }
            setContent { A11yHost(scale) { ProfileScreen(vm, onLoginClick = {}, onCallAlternative = {}) } }
            waitUntil(timeoutMillis = 5_000) { vm.state.value.profile != null }
            waitForIdle()
            assertTrue(clickableCount() >= 8, "form, 7 notification switches, account buttons")
            assertAccessible(density)
        }
    }
}
