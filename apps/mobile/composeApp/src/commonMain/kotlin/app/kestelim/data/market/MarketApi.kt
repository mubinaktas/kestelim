package app.kestelim.data.market

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

/** `GET /api/v1/markets/schedule` (CLAUDE.md §15). Field names follow the API's markets DTOs. */
class MarketApi(private val client: HttpClient) {
    /** [from] and [to] are Istanbul days "YYYY-MM-DD", inclusive. */
    suspend fun schedule(from: String, to: String): MarketScheduleDto =
        client.get("api/v1/markets/schedule") {
            parameter("from", from)
            parameter("to", to)
        }.body()
}

@Serializable
data class MarketScheduleDto(
    val from: String,
    val to: String,
    /** False until the municipality's schedule is entered: say "not added yet", never "no market". */
    val configured: Boolean,
    val days: List<MarketScheduleDayDto> = emptyList(),
)

@Serializable
data class MarketScheduleDayDto(
    val date: String,
    /** 0 = Monday … 6 = Sunday */
    val weekday: Int,
    val markets: List<MarketOccurrenceDto> = emptyList(),
)

@Serializable
data class MarketOccurrenceDto(
    val market: MarketInfoDto,
    val date: String,
    /** SCHEDULED, CANCELLED, MOVED, TIME_CHANGED */
    val status: String,
    val opensAt: String? = null,
    val closesAt: String? = null,
    val opensAtLocal: String? = null,
    val closesAtLocal: String? = null,
    val address: String,
    val lat: Double? = null,
    val lng: Double? = null,
    val note: String? = null,
)

@Serializable
data class MarketInfoDto(
    val id: String,
    val name: String,
    val neighborhoodName: String? = null,
    val address: String,
    val lat: Double? = null,
    val lng: Double? = null,
    val description: String? = null,
    val transportInfo: String? = null,
)
