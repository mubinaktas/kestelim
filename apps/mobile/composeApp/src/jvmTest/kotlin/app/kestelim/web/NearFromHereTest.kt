package app.kestelim.web

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.toAwtImage
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.runDesktopComposeUiTest
import androidx.navigation.NavHostController
import androidx.navigation.compose.rememberNavController
import app.kestelim.a11y.A11yHost
import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.DutyChamber
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.CityMap
import app.kestelim.web.ui.FieldPhotos
import androidx.compose.ui.test.performScrollTo
import app.kestelim.web.source.SpotKind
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
import kotlin.test.assertEquals
import kotlin.time.Duration.Companion.minutes
import kotlinx.serialization.json.Json

/** The list of pharmacies measured from where the user stands (K-290). With KESTELIM_SHOTS set to a directory, keeps pictures there. */
@OptIn(ExperimentalTestApi::class)
class NearFromHereTest {
    private val shots = System.getenv("KESTELIM_SHOTS")?.let(::File)
    private val fetcher = object : WebPageFetcher {
        override suspend fun get(url: String): String = if (url == DutyChamber.URL) DUTY else error("offline")
    }

    private fun near(answer: LocationResult, route: String = Routes.near(SpotKind.PHARMACY), check: androidx.compose.ui.test.DesktopComposeUiTest.(shot: (String) -> Unit) -> Unit) {
        val clock = FakeClock(instant("2026-12-29T19:00:00Z"))
        val content = KestelWebContent(fetcher, JsonCache(InMemoryKeyValueStore(), clock), clock)
        lateinit var nav: NavHostController
        runDesktopComposeUiTest(390, 844) {
            setContent {
                A11yHost(1f) {
                    CompositionLocalProvider(LocalInAppBrowser provides InAppBrowser { true }) {
                        nav = rememberNavController()
                        WebApp(content, clock, navController = nav, showSplash = false, location = LocationProvider { answer })
                    }
                }
            }
            waitForIdle()
            SwingUtilities.invokeAndWait { nav.navigate(route) }
            waitForIdle()
            check { name ->
                if (shots != null) {
                    Thread.sleep(900); waitForIdle(); mainClock.advanceTimeBy(800); waitForIdle()
                    shots.mkdirs()
                    // The sheet is a layer of its own: the whole window is drawn.
                    ImageIO.write(captureToImage().toAwtImage(), "png", File(shots, "$name.png"))
                }
            }
        }
    }

    @Test
    fun theNearestComesFirstAndTellsHowFarItIs() = near(LocationResult.Found(GeoPoint(40.1999, 29.2142))) { shot ->
        onNodeWithText("Konumunuz:", substring = true).assertIsDisplayed()
        onNodeWithText("EN YAKIN").assertIsDisplayed()
        shot("liste")
        onAllNodesWithText("İlker Eczanesi").onFirst().performClick()
        waitForIdle()
        onNodeWithText("uzaklıkta · yürüyerek yaklaşık", substring = true).assertIsDisplayed()
        onNodeWithText("Yol tarifi").assertIsDisplayed()
        shot("ayrinti")
        onNodeWithContentDescription("Kapat").performClick()
        waitForIdle()
        onNodeWithContentDescription("Haritada göster").performClick()
        waitForIdle()
        shot("harita")
        onNodeWithContentDescription("Listeyi göster").performClick()
        waitForIdle()
        onNodeWithContentDescription("Konumumu kapat").performClick()
        waitForIdle()
        onNodeWithText("Yakınlığı görmek için", substring = true).assertIsDisplayed()
        onNodeWithText("EN YAKIN").assertDoesNotExist()
    }

    /** From İzmir a pharmacy is some 200 km away, never the 400 metres it has to the town centre (K-298). */
    @Test
    fun fromAnotherTownTheRealDistanceIsTold() = near(LocationResult.Found(GeoPoint(38.4237, 27.1428))) { shot ->
        onNodeWithText("Kestel dışındasınız", substring = true).assertIsDisplayed()
        val away = onAllNodesWithText(" km", substring = true).fetchSemanticsNodes().flatMap { it.config.getOrElse(androidx.compose.ui.semantics.SemanticsProperties.Text) { emptyList() } }.map { it.text }.filter { Regex("[0-9]+,[0-9] km").matches(it) }
        assertEquals(true, away.isNotEmpty() && away.all { it.substringBefore(',').toInt() in 240..300 }, away.toString())
        shot("izmir")
    }

    /** The map asks too, and shows both the user and Kestel when they are far apart. */
    @Test
    fun theMapTellsWhereTheUserIs() = near(LocationResult.Found(GeoPoint(38.4237, 27.1428)), Routes.CITY_MAP) { shot ->
        onNodeWithText("Kestel dışındasınız", substring = true).assertIsDisplayed()
        onNodeWithContentDescription("Konumumu göster").performClick()
        mainClock.advanceTimeBy(3000); waitForIdle()
        shot("izmir-harita")
    }

    /** Every field has a name of its own, and those with a photo are on the map (K-301). */
    @Test
    fun theFieldsCanBeToldApart() = near(LocationResult.Denied, Routes.near(SpotKind.SPORT)) { shot ->
        val fields = CityMap.spots.filter { it.kind == SpotKind.SPORT }
        assertEquals(fields.size, fields.distinctBy { it.name }.size)
        FieldPhotos.names.forEach { name -> assertEquals(1, fields.count { it.name == name }, name) }
        shot("sahalar")
        onNodeWithText("Kestel İlçe Stadyumu").performScrollTo().performClick()
        waitForIdle()
        shot("saha-kart")
    }

    @Test
    fun withoutPermissionTheListStillStands() = near(LocationResult.Denied) { shot ->
        onNodeWithText("Konum izni verilmedi", substring = true).assertIsDisplayed()
        onNodeWithText("Ayarları aç").assertIsDisplayed()
        // No distance that could be taken for the user's own.
        onNodeWithText("EN YAKIN").assertDoesNotExist()
        onAllNodesWithText(" km", substring = true).assertCountEquals(0)
        shot("izinsiz")
    }

    private companion object {
        const val DUTY = """<div class="col-md-12 nobetci"><h4 class="red"><strong>KESTEL METRO ECZANESİ</strong> - KESTEL</h4>
            <p><i class='fa fa-home main-color'></i> [ÖRNEK] MAH. DENEME CAD. NO:1<br><i class='fa fa-phone main-color'></i> <a href="tel:0224 000 00 00">x</a>
            <a href="https://www.google.com/maps?q=40.20231,29.20797">Harita</a> <i class='fa fa-clock-o main-color'></i> <span class="red">29.12.2026 18:00 / 30.12.2026 08:30</span></p></div>"""
    }
}
