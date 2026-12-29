package app.kestelim.web.source

import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.web_alert_day
import app.kestelim.resources.web_alert_day_text
import app.kestelim.resources.web_alert_duty
import app.kestelim.resources.web_alert_event
import app.kestelim.resources.web_alert_frost
import app.kestelim.resources.web_alert_heat
import app.kestelim.resources.web_alert_market
import app.kestelim.resources.web_alert_rain
import app.kestelim.resources.web_alert_snow
import app.kestelim.resources.web_alert_storm
import app.kestelim.resources.web_alert_tax
import app.kestelim.resources.web_alert_weather
import kotlin.math.roundToInt
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import org.jetbrains.compose.resources.getString

/** The notifications of the coming days whose time is known beforehand (K-297). Only from what the sources say; a day they are silent about has none. */
internal class AlertPlan(private val content: KestelWebContent, private val now: Instant) {
    private val today = KestelTime.date(now)

    suspend fun of(topics: Set<AlertTopic>): List<PlannedAlert> = topics.flatMap { topic ->
        when (topic) {
            AlertTopic.NEWS -> emptyList()
            AlertTopic.DUTY -> duties()
            AlertTopic.MARKETS -> markets()
            AlertTopic.EVENTS -> events()
            AlertTopic.WEATHER -> weather()
            AlertTopic.DAYS -> days()
        }
    }.filter { it.atMs > now.toEpochMilliseconds() }.sortedBy { it.atMs }.take(MOST)

    /** When the duty begins: 18:00 on working days, the morning on Sundays and holidays. */
    private suspend fun duties(): List<PlannedAlert> =
        (content.dutyPharmacies().value?.pharmacies.orEmpty() + content.dutyAhead().value.orEmpty())
            .filter { it.startMs != null }.distinctBy { it.name to it.startMs }.groupBy { it.startMs!! }.map { (start, l) ->
                val text = l.joinToString("\n") { p -> listOf(Pharmacies.nameOf(p.name), p.address).filter(String::isNotBlank).joinToString(" · ") }
                PlannedAlert("duty-$start", AlertTopic.DUTY, start, NewsAlert(getString(Res.string.web_alert_duty), text, link("pharmacy")))
            }

    private suspend fun markets(): List<PlannedAlert> {
        val all = content.markets().value.orEmpty()
        return (0 until WEEK).mapNotNull { n ->
            val day = today.plus(n, DateTimeUnit.DAY)
            val open = all.filter { it.day == day.dayOfWeek.isoDayNumber }.ifEmpty { return@mapNotNull null }
            PlannedAlert("market-$day", AlertTopic.MARKETS, at(day, 8, 30), NewsAlert(getString(Res.string.web_alert_market), open.joinToString("\n") { m -> listOf(m.name, m.address).filter(String::isNotBlank).joinToString(" · ") }, link("market")))
        }
    }

    /** The evening before. */
    private suspend fun events(): List<PlannedAlert> =
        EventDates.coming(content.events().value.orEmpty(), today).groupBy { it.second }.map { (day, l) ->
            PlannedAlert("event-$day", AlertTopic.EVENTS, at(day.plus(-1, DateTimeUnit.DAY), 18, 30), NewsAlert(getString(Res.string.web_alert_event), l.joinToString("\n") { it.first.title }, link("events")))
        }

    /** The evening before a day one should be ready for, not every day's weather. Farther than two days a forecast changes too much. */
    private suspend fun weather(): List<PlannedAlert> {
        val hours = content.weather().value?.hours.orEmpty().groupBy { KestelTime.date(Instant.fromEpochMilliseconds(it.ms)) }
        return (1..2).mapNotNull { n ->
            val day = today.plus(n, DateTimeUnit.DAY)
            val l = hours[day] ?: return@mapNotNull null
            val skies = l.map { it.sky }
            val text = when {
                Sky.SNOW in skies || Sky.SLEET in skies -> getString(Res.string.web_alert_snow)
                Sky.STORM in skies -> getString(Res.string.web_alert_storm)
                l.sumOf { it.rainMm } >= HEAVY_RAIN -> getString(Res.string.web_alert_rain)
                l.minOf { it.temp } <= FROST -> getString(Res.string.web_alert_frost, l.minOf { it.temp }.roundToInt().toString())
                l.maxOf { it.temp } >= HEAT -> getString(Res.string.web_alert_heat, l.maxOf { it.temp }.roundToInt().toString())
                else -> return@mapNotNull null
            }
            PlannedAlert("weather-$day", AlertTopic.WEATHER, at(day.plus(-1, DateTimeUnit.DAY), 19, 30), NewsAlert(getString(Res.string.web_alert_weather), text, link("weather")))
        }
    }

    /** The morning of the day; of a tax, three days before it is too late. */
    private suspend fun days(): List<PlannedAlert> = ImportantDays.coming(today).filter { it.from <= today.plus(MONTH, DateTimeUnit.DAY) }.map { d ->
        val name = getString(d.name)
        if (d.kind == DayKind.TAX) {
            PlannedAlert("day-${d.to}-tax", AlertTopic.DAYS, at(d.to.plus(-3, DateTimeUnit.DAY), 10, 0), NewsAlert(name, getString(Res.string.web_alert_tax), link("days")))
        } else {
            PlannedAlert("day-${d.from}-${d.name.key}", AlertTopic.DAYS, at(d.from, 9, 0), NewsAlert(getString(Res.string.web_alert_day, name), d.note?.let { getString(it) } ?: getString(Res.string.web_alert_day_text), link("days")))
        }
    }

    private fun at(day: LocalDate, hour: Int, minute: Int) = LocalDateTime(day, LocalTime(hour, minute)).toInstant(KestelTime.zone).toEpochMilliseconds()
    private fun link(screen: String) = "${DeepLinks.SCHEME}://$screen"

    private companion object {
        const val WEEK = 7
        const val MONTH = 30
        const val HEAVY_RAIN = 15.0
        const val FROST = -5.0
        const val HEAT = 35.0

        /** iOS keeps no more than 64. */
        const val MOST = 50
    }
}
