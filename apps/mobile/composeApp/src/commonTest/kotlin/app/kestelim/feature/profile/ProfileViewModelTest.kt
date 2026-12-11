package app.kestelim.feature.profile

import app.kestelim.core.files.SaveResult
import app.kestelim.core.files.FileSaver
import app.kestelim.core.push.NotificationPermission
import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
import app.kestelim.data.auth.LoginOutcome
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.network.ApiJson
import app.kestelim.data.profile.NotificationSettingsDto
import app.kestelim.data.profile.ProfileDto
import app.kestelim.data.profile.ProfileRepository
import app.kestelim.data.profile.profileJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

private fun profile(consentRequired: Boolean = false) = ApiJson.decodeFromString(ProfileDto.serializer(), profileJson(consentRequired))

private class FakeProfileRepository(private val tokens: SecureTokenStore) : ProfileRepository {
    var current = profile()
    var consentResult: ApiResult<ProfileDto>? = null
    var notificationsFail = false
    var deleteFails = false
    var logoutAllFails = false
    var logoutAllCalls = 0
    val updates = mutableListOf<Pair<String, String?>>()

    override suspend fun me(): ApiResult<ProfileDto> = ApiResult.Success(current)
    override suspend fun update(fullName: String, neighborhoodId: String?): ApiResult<ProfileDto> {
        updates += fullName to neighborhoodId
        current = current.copy(fullName = fullName.trim(), neighborhood = null)
        return ApiResult.Success(current)
    }
    override suspend fun acceptKvkk(version: String) = consentResult ?: ApiResult.Success(
        current.copy(kvkk = current.kvkk.copy(consentRequired = false, acceptedVersion = version)).also { current = it },
    )
    override suspend fun setNotifications(settings: NotificationSettingsDto): ApiResult<NotificationSettingsDto> =
        if (notificationsFail) ApiResult.Failure(ApiError(ApiError.Kind.NETWORK)) else ApiResult.Success(settings)
    var exportResult: ApiResult<String> = ApiResult.Success("{\n  \"format\": \"kestelim-personal-data/v1\"\n}")
    override suspend fun exportData() = exportResult
    override suspend fun deleteAccount(): ApiResult<Unit> {
        if (deleteFails) return ApiResult.Failure(ApiError(ApiError.Kind.NETWORK))
        tokens.clear()
        return ApiResult.Success(Unit)
    }
    override suspend fun logoutAllDevices(): ApiResult<Unit> {
        logoutAllCalls++
        return if (logoutAllFails) ApiResult.Failure(ApiError(ApiError.Kind.NETWORK)) else ApiResult.Success(Unit)
    }
}

private class NoopAuth(private val tokens: SecureTokenStore) : AuthRepository {
    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> = AuthResult.Failure(AuthError.UNKNOWN)
    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> = AuthResult.Failure(AuthError.UNKNOWN)
    override suspend fun logout() = tokens.clear()
}

@OptIn(ExperimentalCoroutinesApi::class)
class ProfileViewModelTest {
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private val repo = FakeProfileRepository(tokens)

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private suspend fun loggedInVm(): ProfileViewModel {
        tokens.save(StoredTokens("a", "r"))
        return vm()
    }

    private fun vm() = ProfileViewModel(tokens, NoopAuth(tokens), repo) {
        CachedResult(listOf(NeighborhoodDto("n1", "[ÖRNEK] Mahalle")), null, null)
    }

    @Test
    fun loggedOutShowsNothingPersonal() {
        val state = vm().state.value
        assertFalse(state.loggedIn)
        assertNull(state.profile)
    }

    @Test
    fun loginLoadsProfileAndNeighbourhoodOptions() = runTest {
        val vm = vm()
        tokens.save(StoredTokens("a", "r"))

        assertTrue(vm.state.value.loggedIn)
        assertEquals("Ayşe Yılmaz", vm.state.value.nameInput)
        assertEquals(listOf("n1"), vm.state.value.neighborhoods.map { it.id })
    }

    @Test
    fun kvkkMustBeAcceptedWithTheBundledVersion() = runTest {
        repo.current = profile(consentRequired = true)
        val vm = loggedInVm()
        assertTrue(vm.state.value.needsKvkk)

        vm.acceptKvkk()

        assertFalse(vm.state.value.needsKvkk)
        assertEquals(KVKK_NOTICE_VERSION, repo.current.kvkk.acceptedVersion)
    }

    @Test
    fun outdatedNoticeAsksForAnAppUpdate() = runTest {
        repo.current = profile(consentRequired = true)
        repo.consentResult = ApiResult.Failure(ApiError(ApiError.Kind.SERVER, "KVKK_VERSION_MISMATCH"))
        val vm = loggedInVm()

        vm.acceptKvkk()

        assertTrue(vm.state.value.kvkkNeedsAppUpdate)
        assertTrue(vm.state.value.needsKvkk)
    }

    @Test
    fun invalidNameIsNotSent() = runTest {
        val vm = loggedInVm()
        vm.onNameChange("1234")
        vm.save()

        assertTrue(vm.state.value.nameInvalid)
        assertTrue(repo.updates.isEmpty())
    }

    @Test
    fun clearingTheNeighbourhoodIsSaved() = runTest {
        val vm = loggedInVm()
        vm.onNeighborhoodChange(null)
        assertTrue(vm.state.value.canSave)

        vm.save()

        assertEquals(listOf<Pair<String, String?>>("Ayşe Yılmaz" to null), repo.updates)
        assertTrue(vm.state.value.saved)
        assertFalse(vm.state.value.canSave)
    }

    @Test
    fun failedNotificationChangeMovesTheSwitchBack() = runTest {
        repo.notificationsFail = true
        val vm = loggedInVm()

        vm.setNotification { it.copy(marketDay = true) }

        assertFalse(vm.state.value.profile!!.notificationSettings.marketDay)
        assertEquals(ApiError.Kind.NETWORK, vm.state.value.notificationError?.kind)
    }

    @Test
    fun emergencyCannotBeTurnedOff() = runTest {
        val vm = loggedInVm()
        vm.setNotification { it.copy(emergency = false) }
        assertTrue(vm.state.value.profile!!.notificationSettings.emergency)
    }

    @Test
    fun deleteNeedsConfirmationAndLogsOut() = runTest {
        val vm = loggedInVm()
        vm.askDelete()
        assertTrue(vm.state.value.confirmDelete)

        vm.confirmDelete()

        assertFalse(vm.state.value.loggedIn)
        assertTrue(vm.state.value.deleted)
        assertNull(vm.state.value.profile)
    }

    @Test
    fun failedDeleteKeepsTheAccountAndExplains() = runTest {
        repo.deleteFails = true
        val vm = loggedInVm()
        vm.askDelete()

        vm.confirmDelete()

        assertTrue(vm.state.value.loggedIn)
        assertTrue(vm.state.value.confirmDelete)
        assertEquals(ApiError.Kind.NETWORK, vm.state.value.deleteError?.kind)
    }

    @Test
    fun logoutAllNeedsConfirmationThenEndsTheLocalSessionToo() = runTest {
        val vm = loggedInVm()
        vm.askLogoutAll()
        assertTrue(vm.state.value.confirmLogoutAll)
        assertEquals(0, repo.logoutAllCalls)

        vm.confirmLogoutAll()

        assertEquals(1, repo.logoutAllCalls)
        assertFalse(vm.state.value.loggedIn)
        assertTrue(vm.state.value.loggedOutEverywhere)
        assertFalse(vm.state.value.deleted)
    }

    @Test
    fun cancelledLogoutAllDoesNothing() = runTest {
        val vm = loggedInVm()
        vm.askLogoutAll()
        vm.cancelLogoutAll()

        assertFalse(vm.state.value.confirmLogoutAll)
        assertEquals(0, repo.logoutAllCalls)
        assertTrue(vm.state.value.loggedIn)
    }

    @Test
    fun failedLogoutAllKeepsThisDeviceSignedInAndExplains() = runTest {
        repo.logoutAllFails = true
        val vm = loggedInVm()
        vm.askLogoutAll()

        vm.confirmLogoutAll()

        assertTrue(vm.state.value.loggedIn)
        assertTrue(vm.state.value.confirmLogoutAll)
        assertEquals(ApiError.Kind.NETWORK, vm.state.value.logoutAllError?.kind)
    }

    @Test
    fun loggingInAgainClearsTheLoggedOutEverywhereBanner() = runTest {
        val vm = loggedInVm()
        vm.askLogoutAll()
        vm.confirmLogoutAll()

        tokens.save(StoredTokens("a2", "r2"))

        assertTrue(vm.state.value.loggedIn)
        assertFalse(vm.state.value.loggedOutEverywhere)
    }

    private class FakeSaver(var result: SaveResult) : FileSaver {
        val saved = mutableListOf<Triple<String, String, String>>()
        override suspend fun save(suggestedName: String, mimeType: String, bytes: ByteArray): SaveResult {
            saved += Triple(suggestedName, mimeType, bytes.decodeToString())
            return result
        }
    }

    @Test
    fun personalDataIsSavedWhereTheUserChooses() = runTest {
        val vm = loggedInVm()
        val saver = FakeSaver(SaveResult.SAVED)

        vm.downloadData(saver)

        val (name, mime, text) = saver.saved.single()
        assertTrue(name.matches(Regex("kestelim-verilerim-\\d{4}-\\d{2}-\\d{2}\\.json")), name)
        assertEquals("application/json", mime)
        assertTrue("kestelim-personal-data/v1" in text)
        assertEquals(SaveResult.SAVED, vm.state.value.exportResult)
        assertFalse(vm.state.value.isExporting)
    }

    @Test
    fun cancellingTheSaveShowsNothingAndAFailureIsSaid() = runTest {
        val vm = loggedInVm()
        vm.downloadData(FakeSaver(SaveResult.CANCELLED))
        assertNull(vm.state.value.exportResult)

        vm.downloadData(FakeSaver(SaveResult.FAILED))
        assertEquals(SaveResult.FAILED, vm.state.value.exportResult)

        repo.exportResult = ApiResult.Failure(ApiError(ApiError.Kind.NETWORK))
        val saver = FakeSaver(SaveResult.SAVED)
        vm.downloadData(saver)
        assertTrue(saver.saved.isEmpty(), "nothing to save without the data")
        assertEquals(ApiError.Kind.NETWORK, vm.state.value.exportError?.kind)
    }

    private class FakePermission(var granted: Boolean, private val answer: Boolean) : NotificationPermission {
        var prompts = 0
        var settingsOpened = 0
        override suspend fun isGranted() = granted
        override suspend fun request(): Boolean {
            prompts++
            granted = answer
            return answer
        }
        override fun openSystemSettings() {
            settingsOpened++
        }
    }

    @Test
    fun notificationPermissionIsAskedOnlyOnTapAndTheServerIsTold() = runTest {
        var pushChanges = 0
        tokens.save(StoredTokens("a", "r"))
        val vm = ProfileViewModel(tokens, NoopAuth(tokens), repo, pushConfigured = true, onPushChanged = { pushChanges++ }) {
            CachedResult(emptyList(), null, null)
        }
        val permission = FakePermission(granted = false, answer = true)

        vm.checkNotifications(permission)
        assertEquals(false, vm.state.value.pushAllowed)
        assertEquals(0, permission.prompts, "no prompt without a tap")

        vm.allowNotifications(permission)
        assertEquals(true, vm.state.value.pushAllowed)
        assertEquals(1, pushChanges)

        // Turned off later in system settings: noticed on return, server told.
        permission.granted = false
        vm.checkNotifications(permission)
        assertEquals(2, pushChanges)
    }

    @Test
    fun refusedPermissionPointsToSettings() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val vm = ProfileViewModel(tokens, NoopAuth(tokens), repo, pushConfigured = true) { CachedResult(emptyList(), null, null) }

        vm.allowNotifications(FakePermission(granted = false, answer = false))

        assertEquals(false, vm.state.value.pushAllowed)
        assertTrue(vm.state.value.pushRefused)
    }
}
