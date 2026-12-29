package app.kestelim.web

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.toAwtImage
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.runDesktopComposeUiTest
import androidx.navigation.NavHostController
import androidx.navigation.compose.rememberNavController
import app.kestelim.a11y.A11yHost
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.ui.InAppBrowser
import app.kestelim.web.ui.LifeGuide
import app.kestelim.web.ui.LocalInAppBrowser
import app.kestelim.web.ui.Routes
import app.kestelim.web.ui.WebApp
import app.kestelim.web.ui.WebTab
import java.io.File
import javax.imageio.ImageIO
import javax.swing.SwingUtilities
import kotlin.test.Test
import kotlin.time.Duration.Companion.minutes
import kotlin.test.assertEquals
import kotlinx.serialization.json.Json

/**
 * Every screen of the app opened one after the other in the whole app (K-272): on a small phone with the largest text, and with
 * a site that answers nothing. None may bring the app down.
 *
 * With KESTELIM_SHOTS=<dir> the screens are also drawn there, from the saved pages in KESTELIM_SITE (a private copy, not in the
 * repository); KESTELIM_ONLY names the routes, KESTELIM_TALL the height.
 */
@OptIn(ExperimentalTestApi::class)
class EveryScreenTest {
    private val routes = with(Routes) {
        WebTab.entries.map { it.route } + listOf(
            REQUEST, PHONES, FAQ, AFAD, DIRECTORATES, MUKHTARS, MAYOR, MAYOR_PHOTOS, ORG_CHART, PUBLIC_SPOTS, HALLS, LIBRARY, EVENTS, PROJECTS, ANIMALS, PHARMACIES,
            BOOKINGS, SPORTS, COURSES, JOBS, SUPPORT, LIFE, ASK, TOURISM_MAP, CITY_MAP, TOURS, TRANSPORT, VISITED, SENT, MY_PLACE, MARTYRS, WEATHER, PRAYERS, QUAKES,
            QUICK_EDIT, EMERGENCY, MARKETS, DAYS, GALLERY, SAVED, ABOUT, ALERTS, SEARCH,
        ) + LifeGuide.ALL.map { it.route } + app.kestelim.web.ui.NEAR_KINDS.map { near(it.kind) } + (0..34).map { "w/place/$it" }
    }.filter { r -> System.getenv("KESTELIM_ONLY")?.split(',')?.contains(r) ?: true }

    private val tall = System.getenv("KESTELIM_TALL")?.toInt() ?: 2600
    private val shots = System.getenv("KESTELIM_SHOTS")?.let(::File)
    private val pages: Map<String, String> by lazy {
        val site = System.getenv("KESTELIM_SITE") ?: return@lazy emptyMap()
        File(site).listFiles { f -> f.name.startsWith("page") }!!.sorted().map { Json.decodeFromString<Map<String, String>>(it.readText()) }.fold(emptyMap()) { a, b -> a + b }
    }

    private fun openAll(tag: String, width: Int, height: Int, scale: Float, fetcher: WebPageFetcher) {
        val clock = FakeClock(instant("2026-12-28T09:00:00Z"))
        val content = KestelWebContent(fetcher, JsonCache(InMemoryKeyValueStore(), clock), clock)
        lateinit var nav: NavHostController
        val failed = mutableListOf<String>()
        runDesktopComposeUiTest(width, height, testTimeout = if (shots != null) 15.minutes else 2.minutes) {
            setContent {
                A11yHost(scale) {
                    CompositionLocalProvider(LocalInAppBrowser provides InAppBrowser { true }) {
                        nav = rememberNavController()
                        WebApp(content, clock, navController = nav, showSplash = false)
                    }
                }
            }
            waitForIdle()
            for (r in routes) try {
                SwingUtilities.invokeAndWait { nav.navigate(r) { launchSingleTop = true } }
                waitForIdle()
                if (shots != null) {
                    Thread.sleep(250)
                    waitForIdle()
                    File(shots, tag).mkdirs()
                    ImageIO.write(onRoot().captureToImage().toAwtImage(), "png", File(shots, "$tag/${r.replace(Regex("\\W+"), "_")}.png"))
                }
                SwingUtilities.invokeAndWait { nav.popBackStack(WebTab.HOME.route, inclusive = false) }
                waitForIdle()
            } catch (e: Throwable) {
                failed += "$r: ${e.toString().take(200)}"
            }
        }
        assertEquals(emptyList(), failed)
    }

    private val saved = object : WebPageFetcher {
        override suspend fun get(url: String): String = pages[url] ?: error("not saved")
        override suspend fun dutyOn(day: kotlinx.datetime.LocalDate): String = pages["https://www.beo.org.tr/nobetci-eczaneler#$day"] ?: error("not saved")
    }

    @Test
    fun smallPhoneLargestText() = openAll("buyuk", 320, if (shots != null) tall else 640, 2f, saved)

    @Test
    fun ordinaryPhone() = openAll("normal", 390, if (shots != null) tall else 844, 1f, saved)
}
