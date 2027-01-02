package app.kestelim.web.source

import app.kestelim.web.ui.pharmacySpots
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/** All pharmacies of the district, villages included (K-306). */
class PharmaciesTest {
    private val spots = pharmacySpots(emptyList(), "Nöbetçi")

    @Test
    fun everyPharmacyHasItsAddressPhoneAndNeighbourhood() {
        assertEquals(23, Pharmacies.ALL.size)
        assertEquals(23, Pharmacies.ALL.distinctBy { it.name }.size)
        Pharmacies.ALL.forEach { assertTrue(it.address.contains("No: ") && it.phone.matches(Regex("\\+90\\d{10}")), it.name) }
        spots.forEach { assertNotNull(it.hood, it.name) }
    }

    @Test
    fun theVillagePharmacyIsThereAndMarkedAsNear() {
        val village = spots.single { it.hood?.name == "Barakfakih" }
        assertEquals("Barakfakih Eczanesi", village.name)
        assertTrue(village.near && "Odaaltı" in assertNotNull(village.onGoogle))
        assertEquals("Kale", spots.single { it.name == "Kale Eczanesi" }.hood?.name)
    }

    /** People in a village learn from the map which pharmacy is closest to them. */
    @Test
    fun aVillageWithoutOneNamesTheNearest() {
        fun nearest(name: String) = CityMap.nearestOfMissing(CityMap.hoods.first { it.name == name }, CityMap.spots + spots).single { it.kind == SpotKind.PHARMACY }.name
        for (v in listOf("Narlıdere", "Dudaklı", "Serme")) assertEquals("Barakfakih Eczanesi", nearest(v), v)
    }
}
