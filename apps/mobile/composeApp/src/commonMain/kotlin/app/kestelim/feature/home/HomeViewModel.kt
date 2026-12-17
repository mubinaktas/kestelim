package app.kestelim.feature.home

import app.kestelim.data.library.LibraryRepository
import app.kestelim.data.outage.OutageRepository
import app.kestelim.feature.outage.Outage
import app.kestelim.feature.outage.OutageRules
import app.kestelim.feature.outage.toDomain
import app.kestelim.data.remote.ApiResult
import kotlin.time.Duration.Companion.minutes
import kotlinx.coroutines.Job
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.time.KestelTime
import app.kestelim.data.home.HomeRepository
import app.kestelim.data.home.HomeSummaryDto
import app.kestelim.data.home.TodayMarketDto
import app.kestelim.data.remote.ApiError
import app.kestelim.feature.announcement.Announcement
import app.kestelim.feature.announcement.AnnouncementType
import app.kestelim.feature.announcement.toDomain
import app.kestelim.feature.market.MarketDay
import app.kestelim.feature.market.MarketStatus
import app.kestelim.feature.pharmacy.DutyListing
import app.kestelim.feature.pharmacy.DutyPharmacy
import app.kestelim.feature.pharmacy.DutyRules
import app.kestelim.feature.pharmacy.toDomain
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate

/** A section of the "today" card: loaded, or failed on its own without breaking the others. */
sealed interface Section<out T> {
    data object Loading : Section<Nothing>
    data object Unavailable : Section<Nothing>
    data class Ready<T>(val value: T) : Section<T>
}

data class TodayMarkets(val configured: Boolean, val markets: List<MarketDay>)

data class TodayPharmacies(val first: List<DutyPharmacy>, val isStale: Boolean, val updatedAt: Instant?)

/**
 * A landscape photo for the home hero (CLAUDE.md §7). Photographer and place are always shown as the caption;
 * a photo without a public URL (media CDN not configured) is not listed.
 */
data class GalleryPhoto(val id: String, val title: String, val locationName: String?, val photographer: String, val url: String)

/** "Şu an kütüphane doluluğu" (CLAUDE.md §6.3.1): shown only when the server lists a library. */
data class LibraryNow(val unitName: String, val occupied: Int, val total: Int, val at: Instant)

data class HomeUiState(
    val now: Instant? = null,
    val markets: Section<TodayMarkets> = Section.Loading,
    val pharmacies: Section<TodayPharmacies> = Section.Loading,
    /** Active emergency and outage notices, shown above everything (CLAUDE.md §6.2). */
    val urgent: List<Announcement> = emptyList(),
    val offlineSavedAt: Instant? = null,
    val library: LibraryNow? = null,
    /** Ongoing outages and those starting later today, for Mahallem (K-132); empty hides the card. */
    val outages: List<Outage> = emptyList(),
    /** Landscape photos with a URL (K-137); empty shows the plain hero. */
    val gallery: List<GalleryPhoto> = emptyList(),
    /** True when nothing could be loaded at all (no network and no saved copy). */
    val failed: ApiError? = null,
)

class HomeViewModel(
    private val repository: HomeRepository,
    private val clock: Clock = Clock.System,
    private val libraryRepository: LibraryRepository? = null,
    private val outageRepository: OutageRepository? = null,
    /** "Mahallem" at the time of loading; null shows district-wide and all neighbourhoods' outages. */
    private val neighborhoodId: () -> String? = { null },
) : ViewModel() {

    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    private var summary: HomeSummaryDto? = null

    // Declared before init: refresh() reads them.
    private var outageList: List<Outage> = emptyList()
    private var outagesLoadedAt: Instant? = null
    private var outageJob: Job? = null

    init {
        refresh()
    }

    fun refresh() {
        refreshLibrary()
        refreshOutages()
        viewModelScope.launch {
            val result = repository.summary()
            val dto = result.value
            if (dto == null) {
                _state.update {
                    it.copy(
                        now = clock.now(),
                        markets = Section.Unavailable,
                        pharmacies = Section.Unavailable,
                        failed = result.error ?: ApiError(ApiError.Kind.UNKNOWN),
                    )
                }
                return@launch
            }
            summary = dto
            _state.update { it.copy(offlineSavedAt = if (result.isFromCache) result.savedAt else null, failed = null) }
            recompute()
        }
    }

    /** Called every minute by the screen: on-duty status, ended notices and the day change. */
    fun tick() {
        recompute()
        val shown = _state.value.library
        if (shown == null || clock.now() - shown.at >= LIBRARY_REFRESH) refreshLibrary()
        if (outagesLoadedAt.let { it == null || clock.now() - it >= LIBRARY_REFRESH }) refreshOutages()
    }

    /** Best effort like the library card: a failure keeps the last list (the saved copy when offline). */
    private fun refreshOutages() {
        val repo = outageRepository ?: return
        if (outageJob?.isActive == true) return
        outageJob = viewModelScope.launch {
            val result = repo.outages(neighborhoodId())
            outagesLoadedAt = clock.now()
            result.value?.let { page -> outageList = page.items.mapNotNull { runCatching { it.toDomain() }.getOrNull() } }
            _state.update { it.copy(outages = OutageRules.forToday(outageList, clock.now())) }
        }
    }

    /** Best effort: no library, no network or an error simply hides the card (never a stale number as "now"). */
    private fun refreshLibrary() {
        val repo = libraryRepository ?: return
        if (libraryJob?.isActive == true) return
        libraryJob = viewModelScope.launch {
            val unit = (repo.libraries() as? ApiResult.Success)?.value?.firstOrNull()
            val occupancy = unit?.let { (repo.occupancy(it.id) as? ApiResult.Success)?.value }
            _state.update {
                it.copy(
                    library = if (unit != null && occupancy != null && occupancy.totalDesks > 0) {
                        LibraryNow(unit.name, occupancy.occupiedDesks, occupancy.totalDesks, clock.now())
                    } else {
                        null
                    },
                )
            }
        }
    }

    private var libraryJob: Job? = null

    companion object {
        /** Occupancy changes slowly; the public endpoint is cached for 15 s on the server. */
        val LIBRARY_REFRESH = 5.minutes
    }

    private fun recompute() {
        val dto = summary ?: return
        val now = clock.now()
        _state.update {
            it.copy(
                now = now,
                markets = HomeMapping.markets(dto, KestelTime.date(now)),
                pharmacies = HomeMapping.pharmacies(dto, now),
                urgent = HomeMapping.urgent(dto, now),
                outages = OutageRules.forToday(outageList, now),
                gallery = HomeMapping.gallery(dto),
            )
        }
    }
}

object HomeMapping {
    /** Shows at most this many pharmacies on the home card (CLAUDE.md §6.2: "en yakın 2"). */
    const val PHARMACIES_ON_HOME = 2

    /** Keeps the server order; drops photos without a web URL (cleartext is still blocked by the platform network config outside debug) or a photographer credit (§7: credit is mandatory). */
    fun gallery(dto: HomeSummaryDto): List<GalleryPhoto> = dto.gallery.orEmpty().mapNotNull { p ->
        val url = p.url?.takeIf { it.startsWith("https://") || it.startsWith("http://") } ?: return@mapNotNull null
        if (p.photographer.isBlank()) return@mapNotNull null
        GalleryPhoto(p.id, p.title, p.locationName?.takeIf { it.isNotBlank() }, p.photographer.trim(), url)
    }

    fun markets(dto: HomeSummaryDto, today: LocalDate): Section<TodayMarkets> {
        val m = dto.markets ?: return Section.Unavailable
        // A saved copy from yesterday must not claim to be today's markets.
        if (runCatching { LocalDate.parse(m.date) }.getOrNull() != today) return Section.Unavailable
        val markets = runCatching { m.markets.map { it.toMarketDay() } }.getOrElse { return Section.Unavailable }
        return Section.Ready(TodayMarkets(m.configured, markets))
    }

    fun pharmacies(dto: HomeSummaryDto, now: Instant): Section<TodayPharmacies> {
        val listing: DutyListing = dto.pharmacies?.let { runCatching { it.toDomain() }.getOrNull() } ?: return Section.Unavailable
        val visible = DutyRules.visible(listing.pharmacies, now)
        return Section.Ready(
            TodayPharmacies(visible.take(PHARMACIES_ON_HOME), DutyRules.isStale(listing, now), listing.dataUpdatedAt),
        )
    }

    fun urgent(dto: HomeSummaryDto, now: Instant): List<Announcement> =
        dto.announcements?.items.orEmpty()
            .mapNotNull { runCatching { it.toDomain() }.getOrNull() }
            .filter { it.type == AnnouncementType.EMERGENCY || it.type == AnnouncementType.OUTAGE }
            .filter { it.isActiveAt(now) }

    private fun TodayMarketDto.toMarketDay() = MarketDay(
        id = market.id,
        name = market.name,
        neighborhoodName = market.neighborhoodName,
        date = LocalDate.parse(date),
        status = MarketStatus.from(status),
        opensAt = opensAt?.let(Instant::parse),
        closesAt = closesAt?.let(Instant::parse),
        opensAtLocal = opensAtLocal,
        closesAtLocal = closesAtLocal,
        address = address,
        lat = lat,
        lng = lng,
        note = note,
        transportInfo = market.transportInfo,
    )
}
