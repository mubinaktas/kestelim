package app.kestelim.data.poi

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import kotlinx.serialization.Serializable

/**
 * "Harita & önemli yerler" (CLAUDE.md §6.7, API K-084 on `feat/faz4-poi`). Public. One answer holds the
 * important places plus pharmacies and market places that have coordinates (their own tables).
 */
class PoiApi(private val client: HttpClient) {
    /** Every layer at once; the phone filters by category so a saved copy serves every filter offline. */
    suspend fun map(): MapPageDto = client.get("api/v1/poi").body()

    /** Only for `kind = POI`; pharmacies and market places have their own endpoints. */
    suspend fun place(id: String): MapItemDto = client.get("api/v1/poi/$id").body()
}

@Serializable
data class MapNeighborhoodDto(val id: String, val name: String)

@Serializable
data class MapItemDto(
    val id: String,
    /** POI, PHARMACY or MARKET: which table the row comes from. */
    val kind: String,
    val category: String,
    val name: String,
    val address: String? = null,
    val lat: Double,
    val lng: Double,
    val phone: String? = null,
    val openingHours: String? = null,
    val description: String? = null,
    val neighborhood: MapNeighborhoodDto? = null,
    /** Istanbul day the entry was last checked against its official source (K-084). */
    val sourceCheckedOn: String? = null,
)

/** [configured] is false while no important place has been entered yet (`TODO(VERİ)`). */
@Serializable
data class MapPageDto(val configured: Boolean, val items: List<MapItemDto>)
