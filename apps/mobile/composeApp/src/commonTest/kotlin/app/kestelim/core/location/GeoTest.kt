package app.kestelim.core.location

import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class GeoTest {
    @Test
    fun distanceOfOneHundredthDegreeLatitudeIsAboutOneKilometre() {
        val d = Geo.distanceMeters(GeoPoint(40.20, 29.21), GeoPoint(40.21, 29.21))
        assertTrue(abs(d - 1112) < 5, "got $d")
    }

    @Test
    fun samePointIsZero() = assertEquals(0.0, Geo.distanceMeters(GeoPoint(40.2, 29.2), GeoPoint(40.2, 29.2)))

    @Test
    fun formatsMetresAndKilometresWithTurkishDecimalComma() {
        assertEquals("10 m", Geo.formatDistance(2.0))
        assertEquals("350 m", Geo.formatDistance(347.0))
        assertEquals("1,0 km", Geo.formatDistance(996.0))
        assertEquals("1,2 km", Geo.formatDistance(1_234.0))
        assertEquals("12,5 km", Geo.formatDistance(12_480.0))
    }
}
