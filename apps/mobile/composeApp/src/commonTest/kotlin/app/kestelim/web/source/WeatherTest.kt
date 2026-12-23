package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.time.Instant
import kotlinx.datetime.LocalDate

class WeatherTest {
    private fun ms(text: String) = Instant.parse(text).toEpochMilliseconds()
    private fun entry(time: String, temp: Double, symbol: String, rain: Double, span: String = "next_1_hours") =
        """{"time":"$time","data":{"instant":{"details":{"air_temperature":$temp,"wind_speed":2.5,"relative_humidity":70}},"$span":{"summary":{"symbol_code":"$symbol"},"details":{"precipitation_amount":$rain}}}}"""

    private val weather = assertNotNull(
        WeatherSource.parse(
            """{"type":"Feature","properties":{"meta":{},"timeseries":[""" + listOf(
                entry("2026-12-23T08:00:00Z", 15.3, "partlycloudy_day", 0.0), entry("2026-12-23T09:00:00Z", 16.0, "cloudy", 0.0),
                entry("2026-12-23T22:00:00Z", 4.0, "clearsky_night", 0.0, "next_6_hours"), entry("2026-12-24T04:00:00Z", 2.0, "fog", 0.1, "next_6_hours"),
                entry("2026-12-24T10:00:00Z", 9.6, "lightrainshowers_day", 1.4, "next_6_hours"), entry("2026-12-25T04:00:00Z", 1.0, "snow", 1.0, "next_6_hours"),
            ).joinToString(",") + "]}}",
        ),
    )

    @Test
    fun theHourThatHoldsNowIsShown() {
        assertEquals(15.3, weather.at(ms("2026-12-23T08:59:00Z"))?.temp)
        assertEquals(Sky.PART, weather.at(ms("2026-12-23T08:10:00Z"))?.sky)
        assertEquals(true, weather.at(ms("2026-12-23T23:10:00Z"))?.night)
    }

    @Test
    fun anOldCopySaysNothingAboutNow() {
        assertNull(weather.at(ms("2026-12-25T11:00:00Z")))
        assertNull(weather.at(ms("2026-12-23T07:00:00Z")))
    }

    @Test
    fun aDayRunsFromMidnightInKestelAndAHalfDayIsLeftOut() {
        val day = weather.days(ms("2026-12-23T08:10:00Z")).single()
        assertEquals(LocalDate(2026, 12, 24), day.date)
        assertEquals(2.0, day.min)
        assertEquals(9.6, day.max)
        assertEquals(Sky.RAIN, day.sky)
        assertEquals(1.5, day.rainMm, 0.001)
    }

    @Test
    fun somethingElseThanAForecastIsRefused() {
        assertNull(WeatherSource.parse("<html></html>"))
        assertNull(WeatherSource.parse("""{"properties":{"timeseries":[]}}"""))
        assertEquals(Sky.STORM, skyOf("heavyrainandthunder"))
        assertNull(skyOf("frogs"))
    }

    @Test
    fun eventsGetTheirYearFromTheOrderOfTheList() {
        fun e(day: String, month: String) = EventItem("$day $month", day, month, "", "https://kesteledeger.com/$day$month", null)
        val list = listOf(e("05", "Oca"), e("23", "Ara"), e("21", "Ara"), e("04", "Kas"), e("24", "Ara"), e("??", "Ara"))
        val today = LocalDate(2026, 12, 23)
        assertEquals(listOf(LocalDate(2027, 1, 5), LocalDate(2026, 12, 23), LocalDate(2026, 12, 21), LocalDate(2026, 11, 4), LocalDate(2026, 12, 24), null), EventDates.of(list, today).map { it.second })
        assertEquals(listOf("23 Ara", "24 Ara", "05 Oca"), EventDates.coming(list, today).map { it.first.title })
        assertEquals(LocalDate(2025, 12, 24), EventDates.of(listOf(e("02", "Haz"), e("24", "Ara")), LocalDate(2026, 6, 1))[1].second)
    }

    @Test
    fun theSlidesOfTheHomePageAreTheGallery() {
        val url = "https://www.kestel.bel.tr/upload/slaytlar/a_1.webp"
        assertEquals(listOf(url), SpecialPages.slides("""<img src="$url"><div style="background:url('$url')"></div><img src="https://www.kestel.bel.tr/upload/haberler/b.webp">"""))
    }

    @Test
    fun byDayTheHomePageNamesTheComingNightsPharmacy() {
        fun p(name: String, from: String, to: String) = DutyPharmacy(name, "", null, null, null, ms(from), ms(to))
        val all = listOf(p("A", "2026-12-22T15:30:00Z", "2026-12-23T05:30:00Z"), p("B", "2026-12-23T15:30:00Z", "2026-12-24T05:30:00Z"), p("C", "2026-12-24T15:30:00Z", "2026-12-25T05:30:00Z"))
        fun at(time: String) = app.kestelim.web.ui.dutyToShow(all, ms(time)).map { it.name }
        assertEquals(listOf("A"), at("2026-12-23T04:00:00Z"))
        assertEquals(listOf("B"), at("2026-12-23T09:00:00Z"))
        assertEquals(listOf("B"), at("2026-12-23T20:00:00Z"))
        assertEquals(emptyList(), at("2026-12-26T09:00:00Z"))
    }
}
