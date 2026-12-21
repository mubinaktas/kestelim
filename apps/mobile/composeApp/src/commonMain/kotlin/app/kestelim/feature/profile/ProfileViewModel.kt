package app.kestelim.feature.profile

import app.kestelim.core.files.FileSaver
import app.kestelim.core.files.SaveResult
import app.kestelim.core.time.KestelTime
import app.kestelim.data.profile.PersonalDataExport
import kotlin.time.Clock
import app.kestelim.core.push.NotificationPermission
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.data.profile.NotificationSettingsDto
import app.kestelim.data.profile.ProfileDto
import app.kestelim.data.profile.ProfileRepository
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class NeighborhoodOption(val id: String, val name: String)

data class ProfileUiState(
    val loggedIn: Boolean = false,
    val isLoading: Boolean = false,
    val profile: ProfileDto? = null,
    val loadError: ApiError? = null,
    // "Bilgilerim" form
    val nameInput: String = "",
    val neighborhoodId: String? = null,
    val neighborhoods: List<NeighborhoodOption> = emptyList(),
    val isSaving: Boolean = false,
    val saved: Boolean = false,
    val nameInvalid: Boolean = false,
    val saveError: ApiError? = null,
    // KVKK
    val isAcceptingKvkk: Boolean = false,
    val kvkkError: ApiError? = null,
    // Notifications
    val notificationError: ApiError? = null,
    // Account deletion
    val confirmDelete: Boolean = false,
    val isDeleting: Boolean = false,
    val deleteError: ApiError? = null,
    val deleted: Boolean = false,
    // "Tüm cihazlardan çıkış" (K-034)
    val confirmLogoutAll: Boolean = false,
    val isLoggingOutAll: Boolean = false,
    val logoutAllError: ApiError? = null,
    val loggedOutEverywhere: Boolean = false,
    // "Verilerimi indir" (KVKK)
    val isExporting: Boolean = false,
    val exportResult: SaveResult? = null,
    val exportError: ApiError? = null,
    // OS notification permission (K-091); null until checked
    val pushConfigured: Boolean = false,
    val pushAllowed: Boolean? = null,
    /** The prompt was shown in this session and refused: point to system settings instead. */
    val pushRefused: Boolean = false,
) {
    val needsKvkk: Boolean get() = profile?.kvkk?.consentRequired == true

    /** Server has a newer notice than this app version: the user must update the app (409). */
    val kvkkNeedsAppUpdate: Boolean get() = kvkkError?.code == KVKK_VERSION_MISMATCH

    val canSave: Boolean
        get() = !isSaving && profile != null &&
            (nameInput.trim() != profile.fullName.orEmpty() || neighborhoodId != profile.neighborhood?.id)

    companion object {
        const val KVKK_VERSION_MISMATCH = "KVKK_VERSION_MISMATCH"
    }
}

class ProfileViewModel(
    private val tokenStore: TokenStore,
    private val authRepository: AuthRepository,
    private val repository: ProfileRepository,
    private val clock: Clock = Clock.System,
    /** True when this build can receive push (Firebase configured). */
    pushConfigured: Boolean = false,
    /** Tells the device registrar to send the new token / "no push" to the server. */
    private val onPushChanged: () -> Unit = {},
    private val loadNeighborhoods: suspend () -> CachedResult<List<NeighborhoodDto>>,
) : ViewModel() {

    private val _state = MutableStateFlow(ProfileUiState(pushConfigured = pushConfigured))
    val state: StateFlow<ProfileUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            tokenStore.isLoggedIn.collect { loggedIn ->
                if (loggedIn) {
                    _state.update { it.copy(loggedIn = true, deleted = false, loggedOutEverywhere = false) }
                    load()
                } else {
                    // Logged out here, on another screen, or the session ended on the server.
                    _state.update {
                        ProfileUiState(
                            loggedIn = false,
                            deleted = it.deleted,
                            loggedOutEverywhere = it.loggedOutEverywhere,
                            pushConfigured = it.pushConfigured,
                        )
                    }
                }
            }
        }
    }

    fun load() {
        _state.update { it.copy(isLoading = true, loadError = null) }
        viewModelScope.launch {
            when (val r = repository.me()) {
                is ApiResult.Success -> _state.update { it.withProfile(r.value).copy(isLoading = false) }
                is ApiResult.Failure -> _state.update { it.copy(isLoading = false, loadError = r.error) }
            }
            if (_state.value.neighborhoods.isEmpty()) {
                val options = loadNeighborhoods().value.orEmpty().map { NeighborhoodOption(it.id, it.name) }
                _state.update { it.copy(neighborhoods = options) }
            }
        }
    }

    fun onNameChange(value: String) {
        _state.update { it.copy(nameInput = value.take(ProfileRules.NAME_MAX_LENGTH), nameInvalid = false, saved = false, saveError = null) }
    }

    fun onNeighborhoodChange(id: String?) {
        _state.update { it.copy(neighborhoodId = id, saved = false, saveError = null) }
    }

    fun save() {
        val s = _state.value
        if (!s.canSave) return
        if (!ProfileRules.isValidName(s.nameInput)) {
            _state.update { it.copy(nameInvalid = true) }
            return
        }
        _state.update { it.copy(isSaving = true, saveError = null) }
        viewModelScope.launch {
            when (val r = repository.update(s.nameInput, s.neighborhoodId)) {
                is ApiResult.Success -> _state.update { it.withProfile(r.value).copy(isSaving = false, saved = true) }
                is ApiResult.Failure -> _state.update { it.copy(isSaving = false, saveError = r.error) }
            }
        }
    }

    fun acceptKvkk() {
        if (_state.value.isAcceptingKvkk) return
        _state.update { it.copy(isAcceptingKvkk = true, kvkkError = null) }
        viewModelScope.launch {
            when (val r = repository.acceptKvkk(KVKK_NOTICE_VERSION)) {
                is ApiResult.Success -> _state.update { it.withProfile(r.value).copy(isAcceptingKvkk = false) }
                is ApiResult.Failure -> _state.update { it.copy(isAcceptingKvkk = false, kvkkError = r.error) }
            }
        }
    }

    /** Optimistic: the switch moves at once and moves back if the server refuses. */
    fun setNotification(change: (NotificationSettingsDto) -> NotificationSettingsDto) {
        val profile = _state.value.profile ?: return
        val before = profile.notificationSettings
        val after = change(before).copy(emergency = true)
        _state.update { it.copy(profile = profile.copy(notificationSettings = after), notificationError = null) }
        viewModelScope.launch {
            when (val r = repository.setNotifications(after)) {
                is ApiResult.Success -> _state.update { st ->
                    st.copy(profile = st.profile?.copy(notificationSettings = r.value))
                }
                is ApiResult.Failure -> _state.update { st ->
                    st.copy(profile = st.profile?.copy(notificationSettings = before), notificationError = r.error)
                }
            }
        }
    }

    fun logout() {
        viewModelScope.launch { authRepository.logout() }
    }

    fun askLogoutAll() = _state.update { it.copy(confirmLogoutAll = true, logoutAllError = null) }

    fun cancelLogoutAll() = _state.update { it.copy(confirmLogoutAll = false) }

    fun confirmLogoutAll() {
        if (_state.value.isLoggingOutAll) return
        _state.update { it.copy(isLoggingOutAll = true, logoutAllError = null) }
        viewModelScope.launch {
            when (val r = repository.logoutAllDevices()) {
                is ApiResult.Success -> {
                    _state.update { it.copy(isLoggingOutAll = false, confirmLogoutAll = false, loggedOutEverywhere = true) }
                    // Same local cleanup as a normal logout (tokens + offline complaint queue).
                    authRepository.logout()
                }
                // This device stays signed in: nothing was revoked, the user can retry.
                is ApiResult.Failure -> _state.update { it.copy(isLoggingOutAll = false, logoutAllError = r.error) }
            }
        }
    }

    /** KVKK "Verilerimi indir": fetch the export, then let the user choose where to save it (K-090). */
    fun downloadData(saver: FileSaver) {
        if (_state.value.isExporting) return
        _state.update { it.copy(isExporting = true, exportResult = null, exportError = null) }
        viewModelScope.launch {
            when (val r = repository.exportData()) {
                is ApiResult.Failure -> _state.update { it.copy(isExporting = false, exportError = r.error) }
                is ApiResult.Success -> {
                    val result = saver.save(
                        PersonalDataExport.fileName(KestelTime.date(clock.now())),
                        PersonalDataExport.MIME_TYPE,
                        r.value.encodeToByteArray(),
                    )
                    _state.update { it.copy(isExporting = false, exportResult = result.takeIf { res -> res != SaveResult.CANCELLED }) }
                }
            }
        }
    }

    /** On screen start and on every return to the app (the user may have changed system settings). */
    fun checkNotifications(permission: NotificationPermission) {
        viewModelScope.launch {
            val allowed = permission.isGranted()
            val before = _state.value.pushAllowed
            _state.update { it.copy(pushAllowed = allowed, pushRefused = it.pushRefused && !allowed) }
            if (before != null && before != allowed) onPushChanged()
        }
    }

    /** Only on the user's tap (CLAUDE.md §10.1), never at app start. */
    fun allowNotifications(permission: NotificationPermission) {
        viewModelScope.launch {
            val allowed = permission.request()
            _state.update { it.copy(pushAllowed = allowed, pushRefused = !allowed) }
            onPushChanged()
        }
    }

    fun askDelete() = _state.update { it.copy(confirmDelete = true, deleteError = null) }

    fun cancelDelete() = _state.update { it.copy(confirmDelete = false) }

    fun confirmDelete() {
        if (_state.value.isDeleting) return
        _state.update { it.copy(isDeleting = true, deleteError = null) }
        viewModelScope.launch {
            when (val r = repository.deleteAccount()) {
                // Tokens are cleared by the repository; the isLoggedIn collector resets the rest.
                is ApiResult.Success -> {
                    _state.update { it.copy(isDeleting = false, confirmDelete = false, deleted = true) }
                    // Tokens are already gone; this still runs the local cleanup (offline complaint queue).
                    authRepository.logout()
                }
                is ApiResult.Failure -> _state.update { it.copy(isDeleting = false, deleteError = r.error) }
            }
        }
    }

    private fun ProfileUiState.withProfile(p: ProfileDto) = copy(
        profile = p,
        loadError = null,
        nameInput = p.fullName.orEmpty(),
        neighborhoodId = p.neighborhood?.id,
    )
}
