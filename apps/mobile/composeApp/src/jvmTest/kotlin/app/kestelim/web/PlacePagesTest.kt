package app.kestelim.web

import app.kestelim.data.cache.JsonCache
import app.kestelim.resources.Res
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.ui.components.BUNDLED_IMAGES
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.TourismMap
import app.kestelim.web.ui.PlacePhotos
import app.kestelim.web.ui.mukhtarOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking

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
        // Every village and neighbourhood has a picture of its own; the bundled ones are really there (K-229).
        TourismMap.ALL.forEach { place ->
            val photo = PlacePhotos.of(place).firstOrNull()
            assertTrue(photo != null, place.name)
            if (photo.url.startsWith(BUNDLED_IMAGES)) assertTrue(runBlocking { Res.readBytes("files/${photo.url}") }.size > 5_000 && photo.credit != null, place.name)
        }
        val golbasi = TourismMap.PLACES.first { it.name == "Gölbaşı" }
        assertEquals("Fotoğraf: Bursa Büyükşehir Belediyesi", PlacePhotos.of(golbasi).first().credit)
    }

    /** The search opens these before the home page has reached its photos: each must load first in a fresh app (K-229). */
    @Test
    fun thePhotosLoadInAnyOrder() {
        val path = System.getProperty("java.class.path").split(java.io.File.pathSeparator).map { java.io.File(it).toURI().toURL() }.toTypedArray()
        listOf("PlacePhotos", "PlaceScreenKt", "PlacePhoto").forEach { first ->
            java.net.URLClassLoader(path, ClassLoader.getPlatformClassLoader()).use { Class.forName("app.kestelim.web.ui.$first", true, it) }
        }
    }

    /** Kept over a restart; a name that is no longer known counts as none (K-226). */
    @Test
    fun myPlaceIsKept() {
        val cache = JsonCache(InMemoryKeyValueStore(), kotlin.time.Clock.System)
        val serme = MyPlace.CHOICES.first { it.name == "Serme" }
        MyPlace(cache).set(serme)
        assertEquals(serme, MyPlace(cache).place.value)
        MyPlace(cache).set(null)
        assertNull(MyPlace(cache).place.value)
        assertTrue(MyPlace.isAbout("Web İlanı (Serme Mah. 128 Ada, 15 parsel)", serme))
        val kale = MyPlace.CHOICES.first { it.name == "Kale" }
        assertFalse(MyPlace.isAbout("Kestel Kalesi restorasyonu", kale))
        assertTrue(MyPlace.isAbout("KALE MAHALLESİ'nde yol çalışması", kale))
        assertTrue(MyPlace.isAbout("Turanköy Mahallesi imar planı", MyPlace.CHOICES.first { it.name == "Turan" }))
    }
}
