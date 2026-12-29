package app.kestelim.web

import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.data.cache.JsonCache
import app.kestelim.resources.Res
import app.kestelim.resources.web_alert_snow
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.AlertScheduler
import app.kestelim.web.source.AlertTopic
import app.kestelim.web.source.DutyChamber
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.NewsAlerts
import app.kestelim.web.source.PlannedAlert
import app.kestelim.web.source.WeatherSource
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.ui.Routes
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.datetime.LocalDate
import org.jetbrains.compose.resources.getString

/** The notifications handed to the phone beforehand (K-297). */
class AlertPlanTest {
    private val clock = FakeClock(instant("2026-12-29T09:00:00Z"))
    private val store = InMemoryKeyValueStore()
    private var online = true
    private var handed: List<PlannedAlert> = emptyList()
    private val phone = object : AlertScheduler {
        override fun start() = Unit
        override fun stop() = Unit
        override fun plan(alerts: List<PlannedAlert>) { handed = alerts }
    }

    private fun duty(day: Int) = """<input name="tarih1"><div class="col-md-12 nobetci"><h4 class="red"><strong>ÖRNEK $day ECZANESİ</strong> - KESTEL</h4>
        <p><i class='fa fa-home main-color'></i> [ÖRNEK] MAH. NO:1<br><i class='fa fa-phone main-color'></i> <a href="tel:0224 000 00 00">x</a>
        <a href="https://www.google.com/maps?q=40.20231,29.20797">Harita</a> <span class="red">$day.12.2026 18:00 / ${day + 1}.12.2026 08:30</span></p></div>"""

    private fun snow(day: String) = """{"properties":{"timeseries":[{"time":"${day}T09:00:00Z","data":{"instant":{"details":{"air_temperature":-1.0,"wind_speed":2.0}},"next_1_hours":{"summary":{"symbol_code":"snow"},"details":{"precipitation_amount":1.0}}}}]}}"""

    private val fetcher = object : WebPageFetcher {
        override suspend fun get(url: String): String = when {
            !online -> error("offline")
            url == DutyChamber.URL -> duty(29)
            url == WeatherSource.URL -> snow("2026-12-30")
            else -> error("not here")
        }
        override suspend fun dutyOn(day: LocalDate) = if (!online) error("offline") else if (day.day == 30) duty(30) else """<input name="tarih1">"""
    }
    private fun alerts() = NewsAlerts(KestelWebContent(fetcher, JsonCache(store, clock), clock), store, clock, phone)

    @Test
    fun nothingIsPlannedUntilTheUserWantsIt() = runTest {
        alerts().replan()
        assertEquals(emptyList(), handed)
    }

    @Test
    fun whatIsChosenIsHandedOverAtItsTimeAndLeadsToItsScreen() = runTest {
        val alerts = alerts().apply { turn(true); choose(AlertTopic.DUTY, true) }
        alerts.replan()
        assertEquals(listOf("2026-12-29T15:00:00Z", "2026-12-30T15:00:00Z"), handed.filter { it.topic == AlertTopic.DUTY }.map { at(it) })
        assertTrue("ÖRNEK 30 ECZANESİ" in handed.single { at(it) == "2026-12-30T15:00:00Z" }.alert.text)
        val weather = handed.single { it.topic == AlertTopic.WEATHER }
        assertEquals("2026-12-29T16:30:00Z", at(weather))
        assertEquals(getString(Res.string.web_alert_snow), weather.alert.text)
        // New Year's Day is the first important day to come.
        assertEquals("2027-01-01T06:00:00Z", at(handed.first { it.topic == AlertTopic.DAYS }))
        assertEquals(handed.sortedBy { it.atMs }, handed)
        assertEquals(handed.size, handed.map { it.id }.toSet().size)
        handed.forEach { assertNotNull(Routes.forLink(assertNotNull(DeepLinks.fromUri(it.alert.link), it.alert.link)), it.alert.link) }
        // Offline, what was read before still counts.
        online = false
        val before = handed
        alerts.replan()
        assertEquals(before, handed)
    }

    @Test
    fun aTopicTurnedOffAndTheWholeTurnedOffTakeTheirAlertsBack() = runTest {
        val alerts = alerts().apply { turn(true); choose(AlertTopic.DUTY, true) }
        alerts.replan()
        alerts.choose(AlertTopic.DUTY, false)
        assertTrue(handed.isNotEmpty() && handed.none { it.topic == AlertTopic.DUTY })
        assertEquals(false, AlertTopic.DUTY in alerts().topics.value)
        alerts.turn(false)
        assertEquals(emptyList(), handed)
    }

    @Test
    fun oneThatIsOverIsNotPlannedAgain() = runTest {
        clock.advance(kotlin.time.Duration.parse("8h"))
        val alerts = alerts().apply { turn(true); choose(AlertTopic.DUTY, true) }
        alerts.replan()
        assertEquals(listOf("2026-12-30T15:00:00Z"), handed.filter { it.topic == AlertTopic.DUTY }.map { at(it) })
        assertTrue(handed.none { it.topic == AlertTopic.WEATHER })
    }

    private fun at(p: PlannedAlert) = kotlin.time.Instant.fromEpochMilliseconds(p.atMs).toString()
}
