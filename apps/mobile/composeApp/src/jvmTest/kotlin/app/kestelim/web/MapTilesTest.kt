package app.kestelim.web.ui

import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.toComposeImageBitmap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.web.source.BaseMap
import app.kestelim.web.source.CityMap
import org.jetbrains.skia.Image
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The ground of the city map as it is drawn into its pictures (K-254). */
@OptIn(ExperimentalTestApi::class)
class MapTilesTest {
    private val folder = File("src/commonMain/composeResources/files/city")
    private val base = BaseMap.parse(File(folder, "base.txt").readText())
    private val tiles = MapTiles(base, Image.makeFromEncoded(File(folder, "relief.jpg").readBytes()).toComposeImageBitmap(), density = 2f, wide = app.kestelim.web.source.WideMap.parse(File(folder, "wide.txt").readText()))

    @Test
    fun theGroundHoldsHousesRoadsWoodsAndWaters() {
        assertTrue(base.chunks(BaseMap.HOUSES).sumOf { it.shapes.size } > 12_000)
        "MRNfwDT".forEach { assertTrue(base.chunks(it).isNotEmpty(), "kind $it") }
        // The library's building stands where its street is: the ground and the names use the same units.
        val town = CityMap.point(40.2003, 29.2125)
        assertTrue(base.within(BaseMap.HOUSES, town.x - 100, town.y - 100, town.x + 100, town.y + 100).isNotEmpty())
        assertTrue(base.within(BaseMap.HOUSES, -5000f, -5000f, -4000f, -4000f).isEmpty())
        // The ring road beside Barakfakih is missing in the open road data of December 2026 and was kept from the older one (K-305).
        for ((lat, lng) in listOf(40.2299 to 29.2723, 40.2361 to 29.2653, 40.2207 to 29.2891)) {
            val p = CityMap.point(lat, lng)
            assertTrue(base.within('M', p.x - 40, p.y - 40, p.x + 40, p.y + 40).isNotEmpty(), "$lat, $lng")
        }
    }

    @Test
    fun readsAnEncodedLine() {
        // Google's own example of the format, as plain steps: 1, 2 then 3, -4 in quarters of a unit.
        assertEquals(listOf(0.25f, 0.5f, 1f, -0.5f), BaseMap.ring("ACEF").toList())
    }

    @Test
    fun aPictureOfTheTownHasManyColoursAndOneFarAwayHasOne() = runComposeUiTest {
        val town = CityMap.point(40.2003, 29.2125)
        listOf(-9, -6, -3, 0, 2).forEach { level ->
            val k = tiles.keys(level, Rect(Offset(town.x, town.y), 1f)).first()
            val map = tiles.draw(k).toPixelMap()
            val colours = (0 until map.width step 4).flatMap { x -> (0 until map.height step 4).map { y -> map[x, y].value } }.toSet()
            assertTrue(colours.size > 20, "level $level has ${colours.size}")
        }
        val far = tiles.draw(TileKey(0, -40, -40)).toPixelMap()
        assertEquals(far[3, 3].value, far[400, 300].value)
    }

    @Test
    fun levelsFollowTheZoom() {
        assertEquals(0, tiles.level(1f))
        assertEquals(1, tiles.level(1.6f))
        assertEquals(MapTiles.COARSE, tiles.level(0.0001f))
        assertEquals(MapTiles.FINE, tiles.level(90f))
    }

    @Test
    fun aroundKestelLieItsNeighboursAndTheCountry() {
        val wide = app.kestelim.web.source.WideMap.parse(File(folder, "wide.txt").readText())
        listOf("Bursa", "İnegöl", "Gürsu", "Yenişehir", "İznik", "Ankara", "İzmir", "Van").forEach { n -> assertTrue(wide.names.any { it.text == n }, n) }
        // The place of a name is where the map has it.
        val ankara = CityMap.point(39.93, 32.86)
        assertTrue(CityMap.metres(wide.names.first { it.text == "Ankara" }.at, ankara) < 25_000)
        "nlwdMRh".forEach { assertTrue(wide.within(it, -1e6f, -1e6f, 1e6f, 1e6f).isNotEmpty(), "kind $it") }
        assertTrue(MAP_BOUNDS.contains(ankara.let { Offset(it.x, it.y) }))
    }
}
