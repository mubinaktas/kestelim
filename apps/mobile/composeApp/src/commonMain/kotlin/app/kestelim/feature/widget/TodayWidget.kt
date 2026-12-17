package app.kestelim.feature.widget

import app.kestelim.core.time.KestelTime
import app.kestelim.data.home.HomeRepository
import app.kestelim.data.network.ApiJson
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.feature.home.HomeMapping
import app.kestelim.feature.home.Section
import app.kestelim.feature.market.MarketStatus
import app.kestelim.feature.pharmacy.DutyRules
import app.kestelim.feature.pharmacy.toDomain
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.serialization.Serializable

/**
 * Home-screen widget data, shared by Android (Glance) and a future iOS WidgetKit extension (K-096).
 * The snapshot is plain JSON so a Swift widget can read it from an App Group without Kotlin.
 * A widget is drawn long after the data was fetched, so [TodayWidgetModel.of] decides at draw time
 * what is still true (ended shifts are dropped, yesterday's markets are not shown as today's).
 */
@Serializable
data class TodayWidgetSnapshot(
    /** Kestel local date the data is for (yyyy-MM-dd). */
    val date: String,
    val builtAt: String,
    /** Served from the offline copy because the network failed. */
    val fromCache: Boolean,
    /** null = the section could not be loaded. Kept a few extra so later shifts can move up. */
    val pharmacies: List<Pharmacy>?,
    val pharmaciesStale: Boolean,
    val pharmaciesUpdatedAt: String?,
    /** null = unavailable; false = the municipality has not entered the market calendar yet. */
    val marketsConfigured: Boolean?,
    val markets: List<Market>,
) {
    @Serializable
    data class Pharmacy(val name: String, val phone: String?, val startsAt: String, val endsAt: String)

    @Serializable
    data class Market(
        val name: String,
        val neighborhood: String?,
        val opens: String?,
        val closes: String?,
        val cancelled: Boolean,
        val note: String?,
    )

    companion object {
        /** Shifts kept in the snapshot; the widget shows [TodayWidgetModel.PHARMACIES_SHOWN]. */
        const val PHARMACIES_KEPT = 6
    }
}

object TodayWidgetMapping {
    fun build(dto: app.kestelim.data.home.HomeSummaryDto, now: Instant, fromCache: Boolean): TodayWidgetSnapshot {
        val listing = dto.pharmacies?.let { runCatching { it.toDomain() }.getOrNull() }
        val markets = HomeMapping.markets(dto, KestelTime.date(now))
        val ready = (markets as? Section.Ready)?.value
        return TodayWidgetSnapshot(
            date = KestelTime.date(now).toString(),
            builtAt = now.toString(),
            fromCache = fromCache,
            pharmacies = listing?.let { l ->
                DutyRules.visible(l.pharmacies, now).take(TodayWidgetSnapshot.PHARMACIES_KEPT).map {
                    TodayWidgetSnapshot.Pharmacy(it.name, it.phones.firstOrNull(), it.startsAt.toString(), it.endsAt.toString())
                }
            },
            pharmaciesStale = listing?.let { DutyRules.isStale(it, now) } ?: false,
            pharmaciesUpdatedAt = listing?.dataUpdatedAt?.toString(),
            marketsConfigured = ready?.configured,
            markets = ready?.markets.orEmpty().map {
                TodayWidgetSnapshot.Market(
                    name = it.name,
                    neighborhood = it.neighborhoodName,
                    opens = it.opensAtLocal,
                    closes = it.closesAtLocal,
                    cancelled = it.status == MarketStatus.CANCELLED,
                    note = it.note,
                )
            },
        )
    }
}

/** What the widget draws at [now]; no text here, the platform picks Turkish strings (§0.7). */
data class TodayWidgetModel(
    val pharmacies: PharmaciesState,
    val markets: MarketsState,
    /** Yellow "may be out of date, call before you go" line (CLAUDE.md §6.5). */
    val pharmacyWarning: Boolean,
    val updatedAt: Instant?,
) {
    sealed interface PharmaciesState {
        data object Unavailable : PharmaciesState
        data object NoneLeftToday : PharmaciesState
        data class List(val items: kotlin.collections.List<PharmacyLine>) : PharmaciesState
    }

    data class PharmacyLine(val name: String, val phone: String?, val from: String, val until: String, val onDutyNow: Boolean)

    sealed interface MarketsState {
        /** Unavailable, or the saved copy is from another day. */
        data object Unknown : MarketsState
        data object NotConfigured : MarketsState
        data object NoMarketToday : MarketsState
        data class List(val items: kotlin.collections.List<TodayWidgetSnapshot.Market>) : MarketsState
    }

    companion object {
        const val PHARMACIES_SHOWN = 2

        fun of(snapshot: TodayWidgetSnapshot?, now: Instant): TodayWidgetModel {
            if (snapshot == null) {
                return TodayWidgetModel(PharmaciesState.Unavailable, MarketsState.Unknown, pharmacyWarning = false, updatedAt = null)
            }
            val today = KestelTime.date(now).toString()
            val updatedAt = snapshot.pharmaciesUpdatedAt?.let { runCatching { Instant.parse(it) }.getOrNull() }
            val pharmacies = snapshot.pharmacies?.let { list ->
                val lines = list.mapNotNull { p ->
                    val start = runCatching { Instant.parse(p.startsAt) }.getOrNull() ?: return@mapNotNull null
                    val end = runCatching { Instant.parse(p.endsAt) }.getOrNull() ?: return@mapNotNull null
                    if (now >= end) return@mapNotNull null
                    PharmacyLine(p.name, p.phone, KestelTime.hhmm(start), KestelTime.hhmm(end), onDutyNow = now >= start)
                }.take(PHARMACIES_SHOWN)
                if (lines.isEmpty()) PharmaciesState.NoneLeftToday else PharmaciesState.List(lines)
            } ?: PharmaciesState.Unavailable
            val markets = when {
                snapshot.date != today || snapshot.marketsConfigured == null -> MarketsState.Unknown
                !snapshot.marketsConfigured -> MarketsState.NotConfigured
                snapshot.markets.isEmpty() -> MarketsState.NoMarketToday
                else -> MarketsState.List(snapshot.markets)
            }
            val stale = snapshot.pharmaciesStale || updatedAt == null || now - updatedAt > DutyRules.STALE_AFTER
            return TodayWidgetModel(
                pharmacies = pharmacies,
                markets = markets,
                pharmacyWarning = pharmacies is PharmaciesState.List && stale,
                updatedAt = updatedAt,
            )
        }
    }
}

/**
 * Saves the last snapshot so the widget can draw without network.
 *
 * TODO(iOS, K-096): a WidgetKit extension runs in its own process, so the app must write this JSON
 * into an App Group (`NSUserDefaults(suiteName = "group.<bundle id>")`) and the Swift widget decodes
 * [TodayWidgetSnapshot] from key [KEY]. App Groups need the Apple Developer team (TODO(VERİ), K-022).
 */
class TodayWidgetStore(private val store: KeyValueStore) {
    fun read(): TodayWidgetSnapshot? = store.getString(KEY)?.let {
        runCatching { ApiJson.decodeFromString(TodayWidgetSnapshot.serializer(), it) }.getOrNull()
    }

    fun save(snapshot: TodayWidgetSnapshot) = store.putString(KEY, ApiJson.encodeToString(TodayWidgetSnapshot.serializer(), snapshot))

    companion object {
        const val KEY = "widget.today.v1"
    }
}

/**
 * Fetches the home summary (which falls back to its offline copy) and stores a fresh snapshot.
 * Returns the stored one when nothing could be loaded at all.
 */
class TodayWidgetRefresher(
    private val home: HomeRepository,
    private val store: TodayWidgetStore,
    private val clock: Clock = Clock.System,
) {
    suspend fun refresh(): TodayWidgetSnapshot? {
        val result = home.summary()
        val dto = result.value ?: return store.read()
        val snapshot = TodayWidgetMapping.build(dto, clock.now(), result.isFromCache)
        store.save(snapshot)
        return snapshot
    }
}
