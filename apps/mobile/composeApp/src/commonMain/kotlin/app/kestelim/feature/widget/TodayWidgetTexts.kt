package app.kestelim.feature.widget

import app.kestelim.core.time.KestelTime
import app.kestelim.feature.widget.TodayWidgetModel.MarketsState
import app.kestelim.feature.widget.TodayWidgetModel.PharmaciesState
import app.kestelim.resources.Res
import app.kestelim.resources.widget_market_cancelled
import app.kestelim.resources.widget_market_header
import app.kestelim.resources.widget_market_line
import app.kestelim.resources.widget_market_none
import app.kestelim.resources.widget_market_not_configured
import app.kestelim.resources.widget_market_unknown
import app.kestelim.resources.widget_pharmacy_header
import app.kestelim.resources.widget_pharmacy_line
import app.kestelim.resources.widget_pharmacy_none
import app.kestelim.resources.widget_pharmacy_stale
import app.kestelim.resources.widget_pharmacy_unavailable
import app.kestelim.resources.widget_title
import app.kestelim.resources.widget_updated
import kotlin.time.Clock
import org.jetbrains.compose.resources.getString

/** Ready-to-draw Turkish lines, so the platform widget (Glance / WidgetKit) holds no text of its own. */
data class TodayWidgetTexts(
    val title: String,
    val pharmacyHeader: String,
    val pharmacyLines: List<String>,
    val pharmacyWarning: String?,
    val marketHeader: String,
    val marketLines: List<String>,
    val footer: String?,
)

suspend fun TodayWidgetModel.texts(): TodayWidgetTexts {
    val pharmacyLines = when (val p = pharmacies) {
        PharmaciesState.Unavailable -> listOf(getString(Res.string.widget_pharmacy_unavailable))
        PharmaciesState.NoneLeftToday -> listOf(getString(Res.string.widget_pharmacy_none))
        is PharmaciesState.List -> p.items.map { getString(Res.string.widget_pharmacy_line, it.name, it.from, it.until) }
    }
    val marketLines = when (val m = markets) {
        MarketsState.Unknown -> listOf(getString(Res.string.widget_market_unknown))
        MarketsState.NotConfigured -> listOf(getString(Res.string.widget_market_not_configured))
        MarketsState.NoMarketToday -> listOf(getString(Res.string.widget_market_none))
        is MarketsState.List -> m.items.map {
            val name = listOfNotNull(it.name, it.neighborhood).joinToString(", ")
            when {
                it.cancelled -> getString(Res.string.widget_market_cancelled, name)
                it.opens != null && it.closes != null -> getString(Res.string.widget_market_line, name, it.opens, it.closes)
                else -> name
            }
        }
    }
    return TodayWidgetTexts(
        title = getString(Res.string.widget_title),
        pharmacyHeader = getString(Res.string.widget_pharmacy_header),
        pharmacyLines = pharmacyLines,
        pharmacyWarning = if (pharmacyWarning) getString(Res.string.widget_pharmacy_stale) else null,
        marketHeader = getString(Res.string.widget_market_header),
        marketLines = marketLines,
        footer = updatedAt?.let {
            getString(Res.string.widget_updated, KestelTime.ddmmyyyy(KestelTime.date(it)) + " " + KestelTime.hhmm(it))
        },
    )
}

/** Entry point for the platform widgets: refresh (offline copy as fallback), decide, word. */
suspend fun TodayWidgetRefresher.loadTexts(clock: Clock = Clock.System): TodayWidgetTexts =
    TodayWidgetModel.of(refresh(), clock.now()).texts()
