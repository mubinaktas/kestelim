package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class CityMapTest {
    @Test
    fun villagesLieInsideTheirOwnBorders() {
        val known = mapOf("Seymen" to (40.21912 to 29.39672), "Osmaniye" to (40.14776 to 29.25418), "Ümitalan" to (40.16656 to 29.35905), "Kayacık" to (40.2598 to 29.3113), "Yağmurlu" to (40.1884 to 29.4045))
        known.forEach { (name, at) -> assertEquals(name, CityMap.hoodAt(CityMap.point(at.first, at.second))?.name) }
        assertNull(CityMap.hoodAt(CityMap.point(40.19, 29.06)), "Bursa's centre is not in Kestel")
    }

    /** The official addresses of schools close to a border: a shifted outline puts them next door (K-252). */
    @Test
    fun townSchoolsLieInTheNeighbourhoodOfTheirAddress() {
        fun hoodOf(school: String) = CityMap.spots.first { it.kind == SpotKind.SCHOOL && it.name == school }.hood?.name
        assertEquals("Yeni Mahalle", hoodOf("Hasan Coşkun Anadolu Lisesi"))
        assertEquals("Yeni Mahalle", hoodOf("Hasan Aslanoba Anadolu Lisesi"))
        assertEquals("Vani Mehmet", hoodOf("Yunus Emre İlkokulu"))
        assertEquals("Vani Mehmet", hoodOf("Mustafa Tunalı İmam Hatip Ortaokulu"))
        assertEquals("Ahmet Vefik Paşa", hoodOf("Şehit Mustafa Kurt Ortaokulu"))
        assertEquals("Kale", hoodOf("Nuri Erbak Anaokulu"))
    }

    /** The health houses of the province's list, and falls that lie just over a border (K-270). */
    @Test
    fun healthHousesAndSightsBelongToTheirOwnNeighbourhood() {
        val houses = CityMap.spots.filter { it.kind == SpotKind.HEALTH && it.name.endsWith("Sağlık Evi") }
        assertEquals(9, houses.size)
        houses.forEach { assertEquals(it.name.removeSuffix(" Sağlık Evi"), it.hood?.name); assertTrue(it.near) }
        assertEquals("Saitabat", CityMap.spots.first { it.name == "Saitabat Şelalesi" }.hood?.name)
        assertEquals("Narlıdere", CityMap.spots.first { it.name == "Narlıdere Şelalesi" }.hood?.name)
    }

    /** Every neighbourhood shows its mosque; where the very building is not known the place is marked as near (Gölbaşı, K-305). */
    @Test
    fun everyNeighbourhoodShowsItsMosque() {
        val without = CityMap.hoods.filter { h -> h.place != null && CityMap.spots.none { it.kind == SpotKind.WORSHIP && it.hood == h } }
        assertEquals(emptyList(), without.map { it.name })
        assertTrue(CityMap.spots.single { it.name == "Gölbaşı Camii" }.near)
        assertEquals("Vani Mehmet", CityMap.spots.single { it.name == "Mandıras Camii" }.hood?.name)
    }

    /** Villages whose school was closed still say where the next one is (K-269). */
    @Test
    fun aVillageWithoutASchoolNamesTheNearestOne() {
        fun hood(name: String) = CityMap.hoods.first { it.name == name }
        for (name in listOf("Osmaniye", "Saitabat", "Orhaniye")) {
            val school = CityMap.nearestOfMissing(hood(name), CityMap.spots).first()
            assertEquals(SpotKind.SCHOOL, school.kind, name)
            assertTrue(school.hood?.name != name && CityMap.metres(school.at, CityMap.heartOf(hood(name), CityMap.spots.filter { it.hood == hood(name) })) < 6000, "$name: ${school.name}")
        }
        assertTrue(CityMap.nearestOfMissing(hood("Ümitalan"), CityMap.spots).none { it.kind == SpotKind.SCHOOL })
    }

    @Test
    fun everyHoodHasItsLabelInsideAndOnlyTheIndustrialZonesHaveNoPage() {
        assertEquals(37, CityMap.hoods.size)
        CityMap.hoods.forEach { assertTrue(it.contains(it.label), it.name) }
        assertEquals(listOf("Barakfakih OSB", "Kestel OSB"), CityMap.hoods.filter { it.place == null }.map { it.name }.sorted())
    }

    @Test
    fun everySpotIsInKestelAndTheDrawingIsNotEmpty() {
        assertTrue(CityMap.spots.size > 30)
        CityMap.spots.forEach { assertNotNull(it.hood, it.name) }
    }

    /** Every row that names a sight must find its page and its text (K-263). */
    @Test
    fun outingsTellWhatThereIsToSee() {
        val trips = CityMap.spots.filter { it.kind == SpotKind.TRIP }
        assertTrue(trips.size > 30)
        CityMapData.SPOTS.filter { it.contains('>') }.forEach { row -> assertNotNull(CityMap.spots.first { it.name == row.split('|')[3] && it.kind == SpotKind.TRIP }.guide, row) }
        CityMap.spots.filter { it.near }.forEach { assertNotNull(it.onGoogle, it.name) }
        assertEquals(CityMap.spots.size - CityMap.spots.count { it.name in setOf("Cami") }, CityMap.spots.filter { it.name !in setOf("Cami") }.distinctBy { it.kind to it.name }.size, "a place is written once")
    }

    @Test
    fun findsTheStreetNextToASpot() {
        assertTrue(CityMap.streets.size > 420)
        assertTrue((1..29).count { n -> CityMap.streets.any { it.name == "$n. Cadde" } } >= 27, "the industrial zone's numbered streets (K-305)")
        val s = CityMap.streets.first { it.name == "Manolya Sokağı" }
        assertEquals("Manolya Sokağı", CityMap.streetNear(s.label)?.name)
        assertNull(CityMap.streetNear(CityMap.point(40.10, 29.27)), "the mountain has no streets")
    }

    @Test
    fun pointsGoThereAndBack() {
        val p = CityMap.point(40.2008, 29.2124)
        assertEquals(40.2008, CityMap.lat(p), 0.0001)
        assertEquals(29.2124, CityMap.lng(p), 0.0001)
        assertEquals(1110, CityMap.metres(p, CityMap.point(40.2108, 29.2124)), "a hundredth of a degree")
    }
}
