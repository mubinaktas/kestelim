package app.kestelim.data.event

import app.kestelim.data.auth.AuthorizedClient
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import io.ktor.http.ContentType
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import kotlinx.serialization.Serializable

/**
 * District events (CLAUDE.md §6.7, API K-083 on `feat/faz4-events`). The list and detail are public;
 * reminders ("Hatırlat") need a citizen session.
 */
class EventApi(private val client: HttpClient, private val authorized: AuthorizedClient) {
    suspend fun events(limit: Int): EventPageDto = client.get("api/v1/events") { parameter("limit", limit) }.body()

    suspend fun event(id: String): EventDto = client.get("api/v1/events/$id").body()

    suspend fun myReminders(): List<EventReminderDto> = authorized.request { url("api/v1/me/event-reminders") }.body()

    suspend fun setReminder(id: String, minutesBefore: Int): EventReminderDto = authorized.request {
        method = HttpMethod.Put
        url("api/v1/events/$id/reminder")
        contentType(ContentType.Application.Json)
        setBody(SetEventReminderBody(minutesBefore))
    }.body()

    suspend fun removeReminder(id: String) {
        authorized.request {
            method = HttpMethod.Delete
            url("api/v1/events/$id/reminder")
        }
    }
}

@Serializable
data class EventNeighborhoodDto(val id: String, val name: String)

@Serializable
data class EventDto(
    val id: String,
    val title: String,
    val description: String,
    val category: String,
    val venueName: String,
    val address: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
    val neighborhood: EventNeighborhoodDto? = null,
    val startsAt: String,
    /** null: the API assumes 3 hours. */
    val endsAt: String? = null,
    val organizer: String,
    val isFree: Boolean,
    val priceNote: String? = null,
    val contactPhone: String? = null,
    val externalUrl: String? = null,
    val status: String,
    val cancelReason: String? = null,
)

@Serializable
data class EventPageDto(val at: String, val total: Int, val items: List<EventDto>)

@Serializable
data class SetEventReminderBody(val minutesBefore: Int)

@Serializable
data class EventReminderDto(
    val eventId: String,
    val minutesBefore: Int,
    val remindAt: String,
    val sentAt: String? = null,
    val event: EventDto,
)
