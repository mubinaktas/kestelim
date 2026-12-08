package app.kestelim.data.appointment

import app.kestelim.data.auth.AuthorizedClient
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import io.ktor.http.ContentType
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import kotlinx.serialization.Serializable

/** Appointment endpoints (docs/API.md "Randevu", K-031). Catalog and slots are public; booking needs login. */
class AppointmentApi(private val public: HttpClient, private val authorized: AuthorizedClient) {

    suspend fun units(): List<UnitDto> = public.get("api/v1/units").body()

    suspend fun services(unitId: String): List<ServiceDto> = public.get("api/v1/units/$unitId/services").body()

    /** [from]/[to] are Istanbul days, inclusive, at most 31 days apart. */
    suspend fun slots(serviceId: String, from: String, to: String): List<SlotDto> =
        public.get("api/v1/services/$serviceId/slots") {
            parameter("from", from)
            parameter("to", to)
        }.body()

    /** Same [idempotencyKey] on a retry returns the first booking instead of a second one (CLAUDE.md §6.3). */
    suspend fun book(slotId: String, note: String?, idempotencyKey: String): AppointmentDto = authorized.request {
        method = HttpMethod.Post
        url("api/v1/appointments")
        header(IDEMPOTENCY_KEY, idempotencyKey)
        contentType(ContentType.Application.Json)
        setBody(BookBody(slotId, note?.takeIf { it.isNotBlank() }))
    }.body()

    suspend fun mine(scope: String): List<AppointmentDto> = authorized.request {
        url("api/v1/appointments/mine")
        parameter("scope", scope)
    }.body()

    suspend fun appointment(id: String): AppointmentDto = authorized.request { url("api/v1/appointments/$id") }.body()

    suspend fun cancel(id: String): AppointmentDto = authorized.request {
        method = HttpMethod.Post
        url("api/v1/appointments/$id/cancel")
        contentType(ContentType.Application.Json)
        setBody(CancelBody())
    }.body()

    companion object {
        const val IDEMPOTENCY_KEY = "Idempotency-Key"
    }
}

@Serializable
data class BookBody(val slotId: String, val note: String? = null)

@Serializable
data class CancelBody(val reason: String? = null)

@Serializable
data class UnitDto(
    val id: String,
    val name: String,
    val description: String? = null,
    val address: String? = null,
    val phone: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
)

@Serializable
data class ServiceDto(
    val id: String,
    val unitId: String,
    val name: String,
    val description: String? = null,
    val requiredDocuments: List<String> = emptyList(),
    val durationMinutes: Int,
    val requiresAppointment: Boolean = true,
    val cancelMinMinutes: Int = 0,
    val bookAheadDays: Int = 14,
)

@Serializable
data class SlotDto(
    val id: String,
    val startsAt: String,
    val endsAt: String,
    val capacity: Int,
    val available: Int,
    /** AVAILABLE, FULL, CLOSED, PAST */
    val state: String,
)

@Serializable
data class UnitRefDto(
    val id: String,
    val name: String,
    val address: String? = null,
    val phone: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
)

@Serializable
data class ServiceRefDto(val id: String, val name: String, val requiredDocuments: List<String> = emptyList())

@Serializable
data class AppointmentDto(
    val id: String,
    /** BOOKED, CANCELLED_BY_USER, CANCELLED_BY_UNIT, COMPLETED, NO_SHOW */
    val status: String,
    val code: String,
    val qrPayload: String,
    val startsAt: String,
    val endsAt: String,
    val service: ServiceRefDto,
    val unit: UnitRefDto,
    val note: String? = null,
    val channel: String = "APP",
    val changeable: Boolean = false,
    val changeableUntil: String? = null,
    val cancelledAt: String? = null,
    val createdAt: String,
)
