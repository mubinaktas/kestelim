package app.kestelim.web

import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.TourismMap
import app.kestelim.web.ui.PlacePhotos
import app.kestelim.web.ui.mukhtarOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class PlacePagesTest {
    /** The names as the municipality's list has them (seen 2026-12-23). */
    private val listed = ("Ağlaşan ,Ahmet Vefik Paşa,Aksu,Alaçam,Babasultan,Barakfakih,Burhaniye,Çataltepe,Derekızık,Dudaklı,Erdoğan,Esentepe,Gölbaşı,Gölcük,Gözede,Kale,Kayacık,Kazancı," +
        "Kozluören,Lütfiye,Narlıdere Mahallesi,Nüzhetiye,Orhaniye,Osmaniye,Saitabat,Sayfiye,Serme,Şevketiye,Seymen,Soğuksu,Turanköy,Ümitalan,Vani Mehmet,Yağmurlu,Yeni Mahalle").split(",")
        .map { MukhtarItem("Ad Soyad", it, null, null, it, "", 0) }

    @Test
    fun everyPlaceFindsItsMukhtarAndEveryMukhtarHasAPlace() {
        val found = TourismMap.ALL.associateWith { mukhtarOf(it, listed)?.neighborhood }
        assertEquals(listOf("Kestel Merkez"), found.filterValues { it == null }.keys.map { it.name })
        assertEquals(listed.map { it.neighborhood }.toSet(), found.values.filterNotNull().toSet())
    }

    @Test
    fun aSightIsShownOnlyByItsOwnPhoto() {
        val alacam = TourismMap.PLACES.first { it.name == "Alaçam" }
        assertEquals("Alaçam Şelalesi", PlacePhotos.of(alacam, alacam.sights.first { it.name == "Alaçam Şelalesi" })?.shows)
        assertNull(PlacePhotos.of(alacam, alacam.sights.first { it.name == "Cami" }))
        // As many places with a photo as the table has entries: no name there is misspelt.
        assertEquals(16, TourismMap.ALL.count { PlacePhotos.of(it).isNotEmpty() })
    }
}
