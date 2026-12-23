package app.kestelim.web.source

import app.kestelim.core.time.KestelTime
import app.kestelim.data.network.ApiJson
import kotlin.math.abs
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

enum class Sky { SUN, PART, CLOUD, FOG, RAIN, SLEET, SNOW, STORM }

/** The weather from [ms] on. The first two days are given by the hour, later ones by six hours. */
@Serializable
data class WeatherHour(val ms: Long, val temp: Double, val symbol: String?, val rainMm: Double, val windMs: Double = 0.0) {
    val night: Boolean get() = symbol?.endsWith("_night") == true
    val sky: Sky? get() = symbol?.let(::skyOf)
}

data class WeatherDay(val date: LocalDate, val min: Double, val max: Double, val sky: Sky?, val rainMm: Double)

@Serializable
data class Weather(val hours: List<WeatherHour>) {
    /** The entry that holds [nowMs]; null when the copy on the phone is too old to say anything about now. */
    fun at(nowMs: Long): WeatherHour? = hours.lastOrNull { it.ms <= nowMs }?.takeIf { nowMs - it.ms < SIX_HOURS && it.symbol != null }

    fun next(nowMs: Long, count: Int): List<WeatherHour> = hours.filter { it.ms > nowMs && it.symbol != null }.take(count)

    /** Whole days from tomorrow on. The last one given may stop before noon and would show too low a high; it is left out. */
    fun days(nowMs: Long): List<WeatherDay> {
        val today = KestelTime.date(Instant.fromEpochMilliseconds(nowMs))
        return hours.groupBy { KestelTime.date(Instant.fromEpochMilliseconds(it.ms)) }.filter { (day, l) -> day > today && l.any { hourOf(it) in 12..17 } }.map { (day, l) ->
            WeatherDay(day, l.minOf { it.temp }, l.maxOf { it.temp }, l.filter { it.symbol != null }.minByOrNull { abs(hourOf(it) - 13) }?.sky, l.sumOf { it.rainMm })
        }
    }

    private fun hourOf(h: WeatherHour) = KestelTime.local(Instant.fromEpochMilliseconds(h.ms)).hour

    companion object {
        private const val SIX_HOURS = 6 * 3_600_000L
    }
}

/**
 * The weather in Kestel (K-216) from MET Norway's open service, whose terms allow use in apps (CC BY 4.0, named on the
 * screen). It is asked for the town's fixed place: nothing of the user's is sent, not even the location.
 */
internal object WeatherSource {
    const val URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=40.198&lon=29.212"

    fun parse(json: String): Weather? {
        val answer = try {
            ApiJson.decodeFromString(Answer.serializer(), json)
        } catch (e: IllegalArgumentException) {
            return null
        }
        val hours = answer.properties.timeseries.mapNotNull { t ->
            val at = runCatching { Instant.parse(t.time) }.getOrNull() ?: return@mapNotNull null
            val now = t.data.instant.details
            val span = t.data.hour ?: t.data.six ?: t.data.twelve
            WeatherHour(at.toEpochMilliseconds(), now.temp ?: return@mapNotNull null, span?.summary?.symbol, (t.data.hour ?: t.data.six)?.details?.rain ?: 0.0, now.wind ?: 0.0)
        }
        return Weather(hours.sortedBy { it.ms }).takeIf { hours.isNotEmpty() }
    }

    @Serializable private data class Answer(val properties: Properties)
    @Serializable private data class Properties(val timeseries: List<Entry>)
    @Serializable private data class Entry(val time: String, val data: Data)
    @Serializable private data class Data(
        val instant: Moment, @SerialName("next_1_hours") val hour: Span? = null,
        @SerialName("next_6_hours") val six: Span? = null, @SerialName("next_12_hours") val twelve: Span? = null,
    )
    @Serializable private data class Moment(val details: Details)
    @Serializable private data class Span(val summary: Summary? = null, val details: Details? = null)
    @Serializable private data class Summary(@SerialName("symbol_code") val symbol: String? = null)
    @Serializable private data class Details(
        @SerialName("air_temperature") val temp: Double? = null, @SerialName("wind_speed") val wind: Double? = null,
        @SerialName("precipitation_amount") val rain: Double? = null,
    )
}

/** MET Norway's symbol codes, e.g. "lightrainshowers_day"; null for one we do not know. */
internal fun skyOf(symbol: String): Sky? {
    val s = symbol.substringBefore('_')
    return when {
        "thunder" in s -> Sky.STORM
        "sleet" in s -> Sky.SLEET
        "snow" in s -> Sky.SNOW
        "rain" in s -> Sky.RAIN
        s == "clearsky" -> Sky.SUN
        s == "fair" || s == "partlycloudy" -> Sky.PART
        s == "cloudy" -> Sky.CLOUD
        s == "fog" -> Sky.FOG
        else -> null
    }
}
