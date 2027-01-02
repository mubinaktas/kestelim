package app.kestelim.data.pharmacy

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

/** `GET /api/v1/pharmacies/duty` (CLAUDE.md §15). Field names follow the API's DutyListingDto. */
class PharmacyApi(private val client: HttpClient) {
    suspend fun dutyNow(): DutyListingDto = client.get("api/v1/pharmacies/duty").body()

    /** The duties that begin on [day], "2026-12-08". */
    suspend fun dutyOn(day: String): DutyListingDto = client.get("api/v1/pharmacies/duty") { parameter("date", day) }.body()
}

@Serializable
data class DutyListingDto(
    val mode: String,
    val at: String,
    val date: String,
    val source: DutySourceDto,
    val dataUpdatedAt: String? = null,
    val stale: Boolean = false,
    val pharmacies: List<DutyPharmacyDto> = emptyList(),
)

@Serializable
data class DutySourceDto(val name: String, val url: String)

@Serializable
data class DutyPharmacyDto(
    val id: String,
    val name: String,
    val address: String,
    val addressNote: String? = null,
    val phones: List<String> = emptyList(),
    val lat: Double? = null,
    val lng: Double? = null,
    val startsAt: String,
    val endsAt: String,
    val onDutyNow: Boolean = false,
)
