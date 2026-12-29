package app.kestelim.web

import androidx.compose.ui.graphics.toAwtImage
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isToggleable
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.runDesktopComposeUiTest
import app.kestelim.a11y.A11yHost
import app.kestelim.core.push.NotificationPermission
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.AlertScheduler
import app.kestelim.web.source.AlertTopic
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.NewsAlert
import app.kestelim.web.source.NewsAlerts
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.ui.AlertsScreen
import app.kestelim.web.ui.KeepPlanned
import java.io.File
import javax.imageio.ImageIO
import kotlin.test.Test
import kotlin.test.assertEquals

/** "Bildirimler" (K-297). With KESTELIM_SHOTS set to a directory, keeps pictures there. */
@OptIn(ExperimentalTestApi::class)
class AlertsScreenTest {
    @Test
    fun topicsAreChosenAndTheNextOnesShown() = page(1f)

    @Test
    fun largeLettersFitToo() = page(2f)

    private fun page(letters: Float) = runDesktopComposeUiTest(390, (1500 * letters * letters).toInt()) {
        val clock = FakeClock(instant("2026-12-29T09:00:00Z"))
        val nothing = object : WebPageFetcher { override suspend fun get(url: String): String = error("offline") }
        val shown = mutableListOf<NewsAlert>()
        val phone = object : AlertScheduler {
            override fun start() = Unit
            override fun stop() = Unit
            override fun show(alert: NewsAlert) { shown += alert }
        }
        val allowed = object : NotificationPermission {
            override suspend fun isGranted() = true
            override suspend fun request() = true
            override fun openSystemSettings() = Unit
        }
        val alerts = NewsAlerts(KestelWebContent(nothing, JsonCache(InMemoryKeyValueStore(), clock), clock), InMemoryKeyValueStore(), clock, phone)
        setContent { A11yHost(letters) { KeepPlanned(alerts); AlertsScreen(alerts, clock, permission = allowed) } }
        onNode(isToggleable()).assertIsOff().performClick()
        waitForIdle()
        onNode(hasText("Nöbetçi eczane") and isToggleable()).assertIsOff().performClick().assertIsOn()
        assertEquals(true, AlertTopic.DUTY in alerts.topics.value)
        onNodeWithText("Bugün Yılbaşı").assertExists()
        System.getenv("KESTELIM_SHOTS")?.let { ImageIO.write(onRoot().captureToImage().toAwtImage(), "png", File(it).apply { mkdirs() }.resolve("bildirim-$letters.png")) }
        if (letters == 1f) {
            onNodeWithText("Deneme bildirimi gönder").assertIsDisplayed().performClick()
            waitForIdle()
            assertEquals(1, shown.size)
        }
    }
}
