package app.kestelim.data.profile

import app.kestelim.data.auth.TokenStore
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall

interface ProfileRepository {
    suspend fun me(): ApiResult<ProfileDto>
    suspend fun update(fullName: String, neighborhoodId: String?): ApiResult<ProfileDto>
    suspend fun acceptKvkk(version: String): ApiResult<ProfileDto>
    suspend fun setNotifications(settings: NotificationSettingsDto): ApiResult<NotificationSettingsDto>

    /** "Verilerimi indir": the server's export, pretty-printed (K-090). */
    suspend fun exportData(): ApiResult<String>

    /** On success the local session is cleared too: the server has ended every session (K-028). */
    suspend fun deleteAccount(): ApiResult<Unit>

    /**
     * "Tüm cihazlardan çıkış" (CLAUDE.md §5.3, K-034). Only the server call: the caller then runs
     * [app.kestelim.data.auth.AuthRepository.logout] so this device is cleaned up like a normal logout.
     */
    suspend fun logoutAllDevices(): ApiResult<Unit>
}

class NetworkProfileRepository(
    private val api: ProfileApi,
    private val tokenStore: TokenStore,
) : ProfileRepository {
    override suspend fun me() = apiCall { api.me() }

    override suspend fun update(fullName: String, neighborhoodId: String?) =
        apiCall { api.update(UpdateProfileBody(fullName.trim(), neighborhoodId)) }

    override suspend fun acceptKvkk(version: String) = apiCall { api.acceptKvkk(version) }

    override suspend fun setNotifications(settings: NotificationSettingsDto) = apiCall {
        api.putNotificationSettings(
            NotificationSettingsBody(
                appointmentReminders = settings.appointmentReminders,
                complaintUpdates = settings.complaintUpdates,
                announcements = settings.announcements,
                outages = settings.outages,
                events = settings.events,
                marketDay = settings.marketDay,
                pharmacyMorning = settings.pharmacyMorning,
            ),
        )
    }

    override suspend fun exportData() = apiCall { PersonalDataExport.prettyJson(api.export()) }

    override suspend fun deleteAccount(): ApiResult<Unit> {
        val result = apiCall { api.deleteAccount() }
        if (result is ApiResult.Success) tokenStore.clear()
        return result
    }

    override suspend fun logoutAllDevices(): ApiResult<Unit> = apiCall { api.logoutAllDevices() }
}
