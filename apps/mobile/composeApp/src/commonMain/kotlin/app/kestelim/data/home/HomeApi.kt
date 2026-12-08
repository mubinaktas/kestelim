package app.kestelim.data.home

import app.kestelim.data.localinfo.AnnouncementPageDto
import app.kestelim.data.market.MarketInfoDto
import app.kestelim.data.pharmacy.DutyListingDto
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

/** `GET /api/v1/home` (CLAUDE.md §15): one cached call for the home screen's "today" cards. */
class HomeApi(private val client: HttpClient) {
    suspend fun summary(neighborhoodId: String?): HomeSummaryDto = client.get("api/v1/home") {
        neighborhoodId?.let { parameter("neighborhoodId", it) }
    }.body()
}

@Serializable
data class HomeSummaryDto(
    val at: String,
    val date: String,
    val markets: MarketsTodayDto? = null,
    val pharmacies: DutyListingDto? = null,
    val announcements: AnnouncementPageDto? = null,
    val gallery: List<GalleryPhotoDto>? = null,
    /** Sections that failed on the server; each is null above and gets its own message. */
    val unavailable: List<String> = emptyList(),
)

@Serializable
data class MarketsTodayDto(
    val at: String,
    val date: String,
    val configured: Boolean,
    val markets: List<TodayMarketDto> = emptyList(),
)

@Serializable
data class TodayMarketDto(
    val market: MarketInfoDto,
    val date: String,
    val status: String,
    val opensAt: String? = null,
    val closesAt: String? = null,
    val opensAtLocal: String? = null,
    val closesAtLocal: String? = null,
    val address: String,
    val lat: Double? = null,
    val lng: Double? = null,
    val note: String? = null,
    val openNow: Boolean = false,
)

@Serializable
data class GalleryPhotoDto(
    val id: String,
    val title: String,
    val locationName: String? = null,
    /** Always shown as the caption credit (CLAUDE.md §7). */
    val photographer: String,
    val license: String,
    val licenseNote: String? = null,
    val sourceUrl: String? = null,
    /** Null until the media CDN is configured. */
    val url: String? = null,
)
