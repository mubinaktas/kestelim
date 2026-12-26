package app.kestelim.web.ui

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.MapPoint
import app.kestelim.web.source.Market
import app.kestelim.web.source.Spot
import app.kestelim.web.source.SpotKind
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** How the city map moves, and the texts other screens open it with (K-254). */
class MapCameraTest {
    private fun camera() = MapCamera(Rect(0f, 0f, 1000f, 1000f), MapPoint(500f, 500f), 1f).apply { fit(Size(400f, 800f), 2f) }
    private fun near(a: Float, b: Float) = assertTrue(abs(a - b) < 0.01f, "$a and $b")

    @Test
    fun whatIsUnderTheFingerStaysThere() {
        val c = camera()
        val finger = Offset(50f, 700f)
        val held = c.map(finger)
        c.zoomAt(finger, 2.5f)
        near(2.5f, c.zoom)
        near(finger.x, c.screen(held).x)
        near(finger.y, c.screen(held).y)
        val before = c.screen(held)
        c.pan(Offset(30f, -20f))
        near(before.x + 30f, c.screen(held).x)
        near(before.y - 20f, c.screen(held).y)
    }

    @Test
    fun theMapCannotGetLost() {
        val c = camera()
        c.pan(Offset(1e6f, -1e6f))
        assertEquals(0f, c.x)
        assertEquals(1000f, c.y)
        c.zoomAt(Offset.Zero, 1e-6f)
        near(0.2f, c.zoom) // all of the 1000 units in the 400 px of width, at 2 px a dp
        c.zoomAt(Offset.Zero, 1e9f)
        assertTrue(c.zoom < 100f)
    }

    @Test
    fun marketsWithoutAPointStandOnTheirStreet() {
        val all = listOf(Market("Salı", 2, "", "", 40.2, 29.21), Market("Çarşamba", 3, "", "", null, null, "[ÖRNEK]"), Market("Cuma", 5, "", "", null, null, "[ÖRNEK]"), Market("Yersiz", 6, "", "", null, null))
        val spots = CityMap.markets(all, List(7) { "gün" }, "yaklaşık")
        assertEquals(listOf("Salı", "Çarşamba", "Cuma"), spots.map { it.name })
        spots.drop(1).forEach { assertEquals("Vani Sokak", CityMap.streetNear(it.at, 10)?.name); assertEquals("Vani Mehmet", it.hood?.name); assertTrue("yaklaşık" in it.note) }
        assertTrue(CityMap.metres(spots[1].at, spots[2].at) > 20)
        assertNull(spots[0].onGoogle)
    }

    @Test
    fun aLinkFindsWhatItNames() {
        val spots = listOf(Spot(SpotKind.MARKET, "[ÖRNEK] Pazar", 40.2, 29.21))
        assertEquals("Kale", assertIs<MapChoice.OfHood>(choiceOf(MapLink.hood("Kale"), spots)).hood.name)
        // A place the map knows brings its own card, any other one its name and point.
        assertIs<MapChoice.OfSpot>(choiceOf(MapLink.point(40.2001, 29.2101, "[ÖRNEK] Pazar"), spots))
        val other = assertIs<MapChoice.OfPoint>(choiceOf(MapLink.point(40.21, 29.22, "Ad, virgüllü"), spots))
        assertEquals("Ad, virgüllü", other.name)
        assertTrue(CityMap.metres(other.at, CityMap.point(40.21, 29.22)) <= 2)
        listOf("", "h:Yok", "p:a,b,c", "p:1", "s:x", "z:1").forEach { assertNull(choiceOf(it, spots), it) }
        assertEquals("29.20001", MapLink.fixed(29.20001))
    }
}
