package app.kestelim.web.source

import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.HttpStatusException
import app.kestelim.data.remote.apiCall
import app.kestelim.web.ui.Routes
import app.kestelim.web.ui.readable
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Instant
import kotlinx.coroutines.test.runTest
import kotlinx.datetime.toLocalDateTime

class DailyPagesTest {
    private fun ms(t: String) = Instant.parse(t).toEpochMilliseconds()

    @Test
    fun aPharmacyIsOnDutyOnlyBetweenItsHours() {
        val p = DutyPharmacies.parse(WebFixtures.DUTY)!!.pharmacies.single()
        assertEquals("+902240000000", p.phone)
        assertFalse(p.isOnDuty(ms("2026-12-21T15:29:00Z")))
        assertTrue(p.isOnDuty(ms("2026-12-21T22:00:00Z")))
        assertFalse(p.isOnDuty(ms("2026-12-22T05:30:00Z")))
        assertTrue(p.isOver(ms("2026-12-22T05:30:00Z")))
    }

    @Test
    fun lastNightsPharmacyStaysUntilItsDutyEnds() {
        val old = DutyPharmacies.parse(WebFixtures.DUTY)!!
        val new = DutyPharmacies.parse(WebFixtures.DUTY.replace("ÖRNEK\"", "YENİ\"").replace("2026-12-22T", "2026-12-23T").replace("2026-12-21T15", "2026-12-22T15"))!!
        assertEquals(listOf("ÖRNEK", "YENİ"), DutyPharmacies.merge(new, old, ms("2026-12-22T01:00:00Z")).pharmacies.map { it.name })
        assertEquals(listOf("YENİ"), DutyPharmacies.merge(new, old, ms("2026-12-22T06:00:00Z")).pharmacies.map { it.name })
        assertEquals(1, DutyPharmacies.merge(old, old, ms("2026-12-21T20:00:00Z")).pharmacies.size)
    }

    @Test
    fun aListNotPublishedYetIsNotAnEmptyOne() {
        assertFalse(DutyPharmacies.parse("""{"status":"pending","published":false,"pharmacies":[]}""")!!.published)
        assertTrue(DutyPharmacies.parse("""{"status":"official_empty","published":true,"pharmacies":[]}""")!!.published)
        assertNull(DutyPharmacies.parse("<html>bakım</html>"))
        assertNull(DutyPharmacies.parse("{}"))
    }

    @Test
    fun hoursThatAreNotExactAreNotShownAsHours() {
        val p = DutyPharmacies.parse(WebFixtures.DUTY.replace("\"exact\"", "\"day\""))!!.pharmacies.single()
        assertNull(p.startMs)
        assertNull(p.endMs)
    }

    @Test
    fun sportsCentresAreRead() {
        val c = SportsPages.centres(WebFixtures.SPORTS).single()
        assertEquals("Örnek Spor Tesisi", c.name)
        assertEquals("Hafta içi: 08.00 - 22.00\nHafta sonu: 09.00 - 20.00", c.hours)
        assertEquals("0224 000 00 00", c.phone)
        assertEquals(listOf("Fitness", "Yüzme"), c.services)
        assertEquals(listOf(SportsBranch("Fitness", "Örnek açıklama."), SportsBranch("Türk Okçuluğu (Işık)", "İkinci açıklama.")), c.branches)
        assertEquals("0224 372 10 01", readable("+902243721001"))
    }

    /** A browser knows no time zones. */
    @Test
    fun turkishTimeIsKnownWithoutAListOfTimeZones() {
        val t = Instant.parse("2026-07-01T21:30:00Z")
        val zone = app.kestelim.core.time.KestelTime.zoneOr("No/Where")
        assertEquals("2026-07-02T00:30", t.toLocalDateTime(zone).toString())
    }

    /** An answer with an error is not "no internet connection". */
    @Test
    fun anErrorPageIsNotAConnectionProblem() = runTest {
        val error = (apiCall<String> { throw HttpStatusException(404) } as ApiResult.Failure).error
        assertEquals(ApiError.Kind.SERVER, error.kind)
        assertEquals("HTTP_404", error.code)
    }

    @Test
    fun everythingOnTheMapLiesOnItAndEveryLinkOpensInTheApp() {
        val all = TourismMap.PLACES.map { it.x to it.y } + TourismMap.ROADS.flatten() + TourismMap.MAIN_ROADS.flatten() + TourismMap.LAKES.flatten() + TourismMap.TOWN
        assertTrue(all.all { (x, y) -> x in TourismMap.LEFT..TourismMap.LEFT + TourismMap.WIDTH && y in TourismMap.TOP..TourismMap.TOP + TourismMap.HEIGHT })
        assertEquals(TourismMap.PLACES.size, TourismMap.PLACES.map { it.name }.toSet().size)
        TourismMap.PLACES.flatMap { it.links }.forEach { assertTrue(Routes.forUrl(it.url)!!.startsWith("w/page?"), it.url) }
    }

    @Test
    fun everyPlaceOnTheMapHasItsGuideAndEveryGuideItsPlace() {
        assertEquals(TourismMap.PLACES.map { it.name }.toSet(), MapGuide.PLACES.keys)
        val sights = TourismMap.ALL.flatMap { p -> p.sights.map { p.name to it.name } }
        assertEquals(emptySet(), MapGuide.SIGHTS.keys - sights.toSet())
        assertTrue(MapGuide.PLACES.values.all { it.about.isNotBlank() && it.way.isNotBlank() })
        assertTrue(TourismMap.HOODS.all { MapGuide.of(it) != null })
        // Nature and history, not what is being built (K-228).
        val told = (MapGuide.PLACES.values.map { it.about } + MapGuide.SIGHTS.values.map { it.about }).joinToString(" ").lowercase()
        listOf("eski adı", "belediye", "proje", "inşaat", "restor").forEach { assertTrue(it !in told, it) }
        assertEquals(TourismMap.ALL.size, TourismMap.ALL.map { it.name }.toSet().size)
    }

    /** The site's cut-outs are too small for a phone's width. */
    @Test
    fun aCutOutLeadsToItsWholePicture() {
        val thumb = "https://kestel.bel.tr/storage/thumbnails/default/dv/mp/x.webp?crop=370x200&p=%2Fupload%2Ffotograflar%2FlkP_a-1.webp&s=p"
        assertEquals("https://www.kestel.bel.tr/upload/fotograflar/lkP_a-1.webp", SitePageParser.uncropped(thumb))
        assertEquals("https://www.kestel.bel.tr/upload/a.webp", SitePageParser.uncropped("https://www.kestel.bel.tr/upload/a.webp"))
    }

    @Test
    fun aDateOfWhichOnlyTheYearIsKnownShowsOnlyTheYear() {
        assertEquals("1974", app.kestelim.web.ui.publishedDate("1974-01-01"))
        assertEquals("02.11.2017", app.kestelim.web.ui.publishedDate("2017-11-02"))
        assertEquals("Kasım 2017", app.kestelim.web.ui.publishedDate("Kasım 2017"))
    }

    @Test
    fun everyVideoOfTheGalleryMayBeOpened() {
        KestelVideos.ALL.forEach { assertEquals(true, app.kestelim.web.ui.ExternalSites.isAllowed(it.watchUrl), it.title) }
    }
}
