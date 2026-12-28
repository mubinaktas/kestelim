package app.kestelim.web

import app.kestelim.data.cache.JsonCache
import app.kestelim.resources.Res
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.ui.components.BUNDLED_IMAGES
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.TourismMap
import app.kestelim.web.ui.HIGHLIGHTS
import app.kestelim.web.ui.HIGHLIGHT_NAMES
import app.kestelim.web.ui.PlacePhoto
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
    fun theHomePageShowsOnePhotoOfEachNeighbourhood() {
        assertEquals(HIGHLIGHT_NAMES.map { it.first }, HIGHLIGHTS.map { (place, _, _) -> place.name })
        assertEquals(HIGHLIGHTS.size, HIGHLIGHTS.map { (place, _, _) -> place }.toSet().size)
        assertEquals(HIGHLIGHTS.size, HIGHLIGHTS.map { (_, _, photo) -> photo.url }.toSet().size)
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
            if (photo.url.startsWith(BUNDLED_IMAGES)) assertTrue(runBlocking { Res.readBytes("files/${photo.url}") }.size > 5_000 && (photo.isFromAbove || photo.url in PlacePhoto.COMMONS), place.name)
        }
        val golbasi = TourismMap.PLACES.first { it.name == "Gölbaşı" }
    }

    /** The gallery shows each photo once and none taken by a satellite; every day has a photo, before 1970 too (K-233). */
    @Test
    fun theGalleryHasEveryPhotoOnce() {
        val shown = PlacePhotos.gallery
        assertTrue(shown.size > 40)
        assertEquals(shown.size, shown.map { it.first.url }.toSet().size)
        assertTrue(shown.none { it.first.isFromAbove })
        app.kestelim.web.ui.Album.entries.forEach { a -> assertTrue(shown.any { it.first.album == a }, a.name) }
        assertEquals(shown.size, (-5L until shown.size - 5L).map { PlacePhotos.ofDay(it).first.url }.toSet().size)
        TourismMap.ALL.forEach { p -> assertEquals(PlacePhotos.of(p).size, PlacePhotos.of(p).map { it.url }.toSet().size, p.name) }
    }

    /** Every stop has something to tell, no photo of it is another sight's, and the map gets them all in order (K-234). */
    @Test
    fun theToursAreWhole() = app.kestelim.web.ui.TOURS.forEach { tour ->
        assertTrue(tour.stops.size in 3..5)
        tour.stops.forEach { (place, sight) -> assertTrue(app.kestelim.web.source.MapGuide.of(place, sight) != null, "${place.name}: ${sight.name}") }
        assertTrue("waypoints=&" !in tour.url && "Manzaras" !in tour.url)
        assertTrue(' ' !in tour.url)
    }

    /** Each lake has its photo, its text and its own point for the way there (K-265). */
    @Test
    fun theFourGlacialLakesAreWhole() {
        val alacam = TourismMap.PLACES.first { it.name == "Alaçam" }
        val lakes = alacam.sights.filter { it.name.endsWith(" Göl") }
        assertEquals(4, lakes.size)
        lakes.forEach {
            assertTrue(PlacePhotos.of(alacam, it) != null && app.kestelim.web.source.MapGuide.of(alacam, it) != null, it.name)
            assertTrue(app.kestelim.web.source.CityMap.pointOf(alacam, it)!!.matches(Regex("40\\.\\d+,29\\.\\d+")), it.name)
        }
        assertEquals(4, lakes.map { PlacePhotos.of(alacam, it)!!.url }.toSet().size)
    }

    /** Kept over a restart. */
    @Test
    fun theVisitedPlacesAreKept() {
        val cache = JsonCache(InMemoryKeyValueStore(), kotlin.time.Clock.System)
        val aksu = TourismMap.PLACES.first { it.name == "Aksu" }
        app.kestelim.web.source.Visited(cache).toggle(aksu)
        val again = app.kestelim.web.source.Visited(cache)
        assertEquals(setOf("Aksu"), again.names.value)
        again.toggle(aksu)
        assertTrue(app.kestelim.web.source.Visited(cache).names.value.isEmpty())
        again.toggle(aksu)
        again.clear()
        assertTrue(app.kestelim.web.source.Visited(cache).names.value.isEmpty())
    }

    /** 29 places with a bus; the one village without a known line shows none rather than a guess (K-237). */
    @Test
    fun theBusLinesBelongToRealPlaces() {
        val lines = app.kestelim.web.source.BusLines
        assertEquals(29, lines.PLACES.size)
        assertEquals(listOf("D19"), lines.of(TourismMap.PLACES.first { it.name == "Saitabat" }))
        assertEquals(listOf("Gölbaşı"), TourismMap.PLACES.filter { it.name != "Kestel Merkez" && lines.of(it).isEmpty() }.map { it.name })
        assertTrue(lines.PLACES.all { place -> lines.of(place).isNotEmpty() && lines.of(place).distinct() == lines.of(place) })
        assertTrue("D16B" in lines.WORDS && "Yenişehir" in lines.WORDS)
    }

    /** The search opens these before the home page has reached its photos: each must load first in a fresh app (K-229). */
    @Test
    fun thePhotosLoadInAnyOrder() {
        val path = System.getProperty("java.class.path").split(java.io.File.pathSeparator).map { java.io.File(it).toURI().toURL() }.toTypedArray()
        listOf("PlacePhotos", "PlaceScreenKt", "PlacePhoto", "KestelAlbumKt", "ScreensKt").forEach { first ->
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
        assertTrue(MyPlace.isAbout("Turanköy Mahallesi imar planı", MyPlace.CHOICES.first { it.name == "Turanköy" }))
    }

    /** A photo taken on the ground must not be hidden by the satellite picture of the same place (K-247). */
    @Test
    fun aGroundPhotoComesBeforeTheSatellitePicture() {
        val place = app.kestelim.web.source.TourismMap.ALL.first { it.name == "Nüzhetiye" }
        kotlin.test.assertEquals(listOf(false, true), app.kestelim.web.ui.PlacePhotos.of(place).map { it.isFromAbove })
    }
}
