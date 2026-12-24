package app.kestelim.web.source

import app.kestelim.web.ui.AssemblyPoint
import app.kestelim.web.ui.daysFrom
import app.kestelim.web.ui.nextMarkets
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class BursaOpenDataTest {
    private val markets = assertNotNull(BursaOpenData.markets(WebFixtures.MARKETS))

    @Test
    fun onlyTheMarketsOfKestelInTheOrderOfTheWeek() {
        assertEquals(listOf(2, 3, 7), markets.map { it.day })
        assertEquals(listOf("Salı Pazarı", "Çarşamba Pazarı", "Yeni Mahalle Kapalı Pazar Alanı"), markets.map { it.name })
        assertEquals(listOf("Ahmet Vefik Paşa Mah. Fevzi Çakmak Cad.", "Vani Mehmet Mah. Katlı Otopark ve Pazar Alanı", "Yeni Mahalle"), markets.map { it.address })
        assertNull(markets[1].lat)
    }

    /** Both markets of the old street are in the car park now; an address the source changes itself is kept (K-236). */
    @Test
    fun theMarketsOfTheOldStreetHaveMoved() {
        fun friday(street: String) = BursaOpenData.markets("""[{"adi":"CUMA PAZARI","ilce":"KESTEL","adres":"VANİMEHMET MH. $street","gunu":"CUMA","turu":"SEBZE","geometryWkt":"POINT (433164.0 4451679.0)"}]""")!!.single()
        assertEquals("Vani Mehmet Mah. Katlı Otopark ve Pazar Alanı" to null, friday("EĞİTİM CD.").run { address to lat })
        assertEquals("Vani Mehmet Mah. Bursa Cad.", friday("BURSA CD.").address)
        assertNotNull(friday("BURSA CD.").lat)
    }

    @Test
    fun theGridBecomesTheCoordinatesOfAPhonesMap() {
        // Checked with the EPSG definitions of 2320 and 4326: within three metres.
        val (lat, lng) = assertNotNull(BursaOpenData.wgs84(434_287.0, 4_452_354.0))
        assertTrue(abs(lat - 40.201313) < 0.00003 && abs(lng - 29.227797) < 0.00003, "$lat $lng")
        assertNull(BursaOpenData.wgs84(423_669.0, 4_482_347.0))
    }

    @Test
    fun theNextMarketGoesRoundTheEndOfTheWeek() {
        assertEquals(listOf("Salı Pazarı"), nextMarkets(markets, 1).map { it.name })
        assertEquals(0, nextMarkets(markets, 7).first().daysFrom(7))
        assertEquals(5, markets.first().daysFrom(4))
        assertTrue(nextMarkets(emptyList(), 1).isEmpty())
    }

    @Test
    fun anAnswerOfAnotherShapeIsNotAnEmptyList() {
        assertNull(BursaOpenData.markets("<html>"))
        assertNull(BursaOpenData.assembly("{}"))
    }

    @Test
    fun areasTheTownsOwnTableHasAreNotRepeated() {
        val areas = assertNotNull(BursaOpenData.assembly(WebFixtures.OPEN_AREAS))
        assertEquals(listOf("Kardelen Yemek Parkı", "Yeni Mah. Çocuk Parkı"), areas.map { it.name })
        val table = TableContent(listOf("ADI", "MAHALLE", "ENLEM", "BOYLAM"), listOf(listOf("KARDELEN", "KALE", "40.201.300", "29.216.500")), "", 0)
        assertEquals(listOf("Yeni Mah. Çocuk Parkı"), AssemblyPoint.others(areas, table).map { it.name })
    }
}
