package app.kestelim.data.localinfo

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

/** Public local-information endpoints (CLAUDE.md §15); field names follow the API's local-info DTOs. */
class LocalInfoApi(private val client: HttpClient) {
    suspend fun emergencyContacts(): List<EmergencyContactDto> = client.get("api/v1/emergency-contacts").body()

    suspend fun neighborhoods(): List<NeighborhoodDto> = client.get("api/v1/neighborhoods").body()

    suspend fun announcements(neighborhoodId: String?, limit: Int, offset: Int): AnnouncementPageDto =
        client.get("api/v1/announcements") {
            neighborhoodId?.let { parameter("neighborhoodId", it) }
            parameter("limit", limit)
            parameter("offset", offset)
        }.body()

    suspend fun announcement(id: String): AnnouncementDto = client.get("api/v1/announcements/$id").body()
}

@Serializable
data class EmergencyContactDto(
    val id: String,
    val name: String,
    val number: String,
    val category: String,
    val sortOrder: Int = 0,
    val source: String? = null,
    val sourceCheckedAt: String? = null,
)

@Serializable
data class MuhtarDto(val name: String? = null, val phone: String? = null, val address: String? = null)

@Serializable
data class NeighborhoodDto(
    val id: String,
    val name: String,
    val muhtar: MuhtarDto? = null,
    val lat: Double? = null,
    val lng: Double? = null,
    val source: String? = null,
    val sourceCheckedAt: String? = null,
)

@Serializable
data class AnnouncementDto(
    val id: String,
    val title: String,
    val body: String,
    /** ANNOUNCEMENT, OUTAGE, EVENT, EMERGENCY */
    val type: String,
    val publishStartAt: String,
    val publishEndAt: String? = null,
    val targetNeighborhoodIds: List<String> = emptyList(),
    val districtWide: Boolean = true,
    val active: Boolean = true,
)

@Serializable
data class AnnouncementPageDto(val at: String, val total: Int, val items: List<AnnouncementDto> = emptyList())
