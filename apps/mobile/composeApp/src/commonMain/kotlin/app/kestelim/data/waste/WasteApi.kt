package app.kestelim.data.waste

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

/** Waste collection / street cleaning days of a neighbourhood (CLAUDE.md §6.7, API K-085). Public. */
class WasteApi(private val client: HttpClient) {
    /** [from]/[to]: Istanbul days `YYYY-MM-DD`, inclusive, at most 31 days. */
    suspend fun calendar(neighborhoodId: String, from: String, to: String): WasteCalendarDto =
        client.get("api/v1/waste-collection") {
            parameter("neighborhoodId", neighborhoodId)
            parameter("from", from)
            parameter("to", to)
        }.body()
}

@Serializable
data class WasteNeighborhoodDto(val id: String, val name: String)

@Serializable
data class WasteItemDto(
    /** HOUSEHOLD, RECYCLING, BULKY, GARDEN, STREET_CLEANING, OTHER */
    val type: String,
    /** Free text from the crews, e.g. "20:00'den sonra çıkarın" (K-085). */
    val timeNote: String? = null,
    val note: String? = null,
    /** SCHEDULED, CANCELLED, MOVED_AWAY, MOVED_HERE */
    val status: String,
    val reason: String? = null,
    /** MOVED_AWAY: the new day. MOVED_HERE: the original day. */
    val otherDate: String? = null,
)

@Serializable
data class WasteDayDto(val date: String, val items: List<WasteItemDto>)

/** [configured] is false while no schedule was entered for the neighbourhood (`TODO(VERİ)`). */
@Serializable
data class WasteCalendarDto(
    val configured: Boolean,
    val neighborhood: WasteNeighborhoodDto,
    val days: List<WasteDayDto>,
)
