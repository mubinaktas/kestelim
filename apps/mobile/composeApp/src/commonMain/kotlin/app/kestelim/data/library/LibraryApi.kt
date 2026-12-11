package app.kestelim.data.library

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

/** Library desk/room booking (docs/API.md "Kütüphane", K-033). Maps and availability are public. */
class LibraryApi(private val public: HttpClient, private val authorized: AuthorizedClient) {

    suspend fun resources(unitId: String): List<LibraryResourceDto> = public.get("api/v1/library/units/$unitId/resources").body()

    /** [date] is an Istanbul day; minutes count from local midnight. */
    suspend fun availability(unitId: String, date: String, startMinute: Int, endMinute: Int): AvailabilityDto =
        public.get("api/v1/library/units/$unitId/availability") {
            parameter("date", date)
            parameter("startMinute", startMinute)
            parameter("endMinute", endMinute)
        }.body()

    suspend fun occupancy(unitId: String): OccupancyDto = public.get("api/v1/library/units/$unitId/occupancy").body()

    /** Without [ReserveBody.resourceId] the server picks the best free desk ("bana en uygun masa"). */
    suspend fun reserve(body: ReserveBody, idempotencyKey: String): LibraryReservationDto = authorized.request {
        method = HttpMethod.Post
        url("api/v1/library/reservations")
        header("Idempotency-Key", idempotencyKey)
        contentType(ContentType.Application.Json)
        setBody(body)
    }.body()

    suspend fun mine(): List<LibraryReservationDto> = authorized.request { url("api/v1/library/reservations/mine") }.body()

    /** Before the start: cancel. After: frees the rest of the block. */
    suspend fun release(id: String) {
        authorized.request {
            method = HttpMethod.Post
            url("api/v1/library/reservations/$id/release")
        }
    }
}

@Serializable
data class LibraryResourceDto(
    val id: String,
    /** DESK, ROOM, EVENT */
    val type: String,
    val name: String,
    val zone: String? = null,
    val floor: Int? = null,
    val capacity: Int = 1,
    val features: List<String> = emptyList(),
    /** Seat-map position, 0–1000 on both axes; null when not placed on the map. */
    val layoutX: Int? = null,
    val layoutY: Int? = null,
)

@Serializable
data class AvailableResourceDto(
    val id: String,
    val type: String,
    val name: String,
    val zone: String? = null,
    val floor: Int? = null,
    val capacity: Int = 1,
    val features: List<String> = emptyList(),
    val layoutX: Int? = null,
    val layoutY: Int? = null,
    val free: Boolean,
)

@Serializable
data class AvailabilityDto(val date: String, val startMinute: Int, val endMinute: Int, val resources: List<AvailableResourceDto> = emptyList())

@Serializable
data class OccupancyDto(val totalDesks: Int, val occupiedDesks: Int, val at: String)

@Serializable
data class ReserveBody(
    val unitId: String? = null,
    val resourceId: String? = null,
    val date: String,
    val startMinute: Int,
    val endMinute: Int,
    val features: List<String>? = null,
)

@Serializable
data class ReservationResourceDto(val id: String, val name: String, val zone: String? = null, val floor: Int? = null, val type: String)

@Serializable
data class LibraryReservationDto(
    val id: String,
    /** BOOKED, CHECKED_IN, COMPLETED, CANCELLED, RELEASED_NO_SHOW */
    val status: String,
    val code: String,
    val qrPayload: String,
    val startsAt: String,
    val endsAt: String,
    val resource: ReservationResourceDto,
    val checkedInAt: String? = null,
    val createdAt: String,
)
