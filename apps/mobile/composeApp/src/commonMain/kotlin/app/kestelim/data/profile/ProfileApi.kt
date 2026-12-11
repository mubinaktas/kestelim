package app.kestelim.data.profile

import app.kestelim.data.auth.AuthorizedClient
import io.ktor.client.call.body
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Citizen account endpoints (docs/API.md "Vatandaş hesabı"); all need a logged-in user. */
class ProfileApi(private val client: AuthorizedClient) {

    suspend fun me(): ProfileDto = client.request { url("api/v1/me") }.body()

    suspend fun update(body: UpdateProfileBody): ProfileDto = client.request {
        method = HttpMethod.Patch
        url("api/v1/me")
        contentType(ContentType.Application.Json)
        // Built by hand: the shared Json drops nulls, but here null means "clear the neighbourhood".
        setBody(
            buildJsonObject {
                put("fullName", body.fullName)
                put("neighborhoodId", body.neighborhoodId?.let(::JsonPrimitive) ?: JsonNull)
            },
        )
    }.body()

    suspend fun acceptKvkk(version: String): ProfileDto = client.request {
        method = HttpMethod.Post
        url("api/v1/me/kvkk-consent")
        contentType(ContentType.Application.Json)
        setBody(KvkkConsentBody(version))
    }.body()

    suspend fun putNotificationSettings(body: NotificationSettingsBody): NotificationSettingsDto = client.request {
        method = HttpMethod.Put
        url("api/v1/me/notification-settings")
        contentType(ContentType.Application.Json)
        setBody(body)
    }.body()

    /** K-034: revokes every citizen refresh token of the caller (204). */
    suspend fun logoutAllDevices() {
        client.request {
            method = HttpMethod.Post
            url("api/v1/auth/logout-all")
        }
    }

    /** KVKK export: every personal record the server holds about the user, as JSON. */
    suspend fun export(): String = client.request { url("api/v1/me/export") }.bodyAsText()

    suspend fun deleteAccount() {
        client.request {
            method = HttpMethod.Delete
            url("api/v1/me")
        }
    }
}

/** PATCH body; `neighborhoodId = null` clears the neighbourhood on the server. */
data class UpdateProfileBody(val fullName: String, val neighborhoodId: String?)

@Serializable
data class KvkkConsentBody(val version: String)

@Serializable
data class NeighborhoodRefDto(val id: String, val name: String)

@Serializable
data class KvkkStatusDto(
    val currentVersion: String,
    val acceptedVersion: String? = null,
    val acceptedAt: String? = null,
    val consentRequired: Boolean,
)

@Serializable
data class NotificationSettingsDto(
    val appointmentReminders: Boolean,
    val complaintUpdates: Boolean,
    val announcements: Boolean,
    val outages: Boolean,
    val events: Boolean,
    val marketDay: Boolean,
    val pharmacyMorning: Boolean,
    /** Emergency alerts cannot be turned off (K-029). */
    val emergency: Boolean = true,
)

/** PUT body: all seven topics are required; `emergency` is not sent. */
@Serializable
data class NotificationSettingsBody(
    val appointmentReminders: Boolean,
    val complaintUpdates: Boolean,
    val announcements: Boolean,
    val outages: Boolean,
    val events: Boolean,
    val marketDay: Boolean,
    val pharmacyMorning: Boolean,
)

@Serializable
data class ProfileDto(
    val id: String,
    val phone: String? = null,
    val fullName: String? = null,
    val neighborhood: NeighborhoodRefDto? = null,
    val kvkk: KvkkStatusDto,
    val notificationSettings: NotificationSettingsDto,
    val createdAt: String,
)
