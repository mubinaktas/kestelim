package app.kestelim.data.outage

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

/**
 * Water / electricity / gas outages and road works (CLAUDE.md §6.7, API K-086). Public. The list holds
 * ongoing, planned (next 14 days) and recently ended ones (24 h).
 */
class OutageApi(private val client: HttpClient) {
    /** [neighborhoodId]: only district-wide ones and those of this neighbourhood; null = all. */
    suspend fun outages(neighborhoodId: String?): OutagePageDto = client.get("api/v1/outages") {
        neighborhoodId?.let { parameter("neighborhoodId", it) }
    }.body()

    suspend fun outage(id: String): OutageDto = client.get("api/v1/outages/$id").body()
}

@Serializable
data class OutageDto(
    val id: String,
    /** WATER, ELECTRICITY, NATURAL_GAS, ROAD, OTHER */
    val utility: String,
    val title: String,
    val description: String,
    /** BUSKİ, UEDAŞ, Bursagaz, belediye … as written by the panel. */
    val provider: String,
    val providerPhone: String? = null,
    val neighborhoodIds: List<String> = emptyList(),
    val districtWide: Boolean = false,
    val affectedArea: String? = null,
    val startsAt: String,
    val endsAt: String? = null,
    val resolvedAt: String? = null,
    val status: String,
    val urgent: Boolean = false,
)

@Serializable
data class OutagePageDto(val at: String, val items: List<OutageDto>)
