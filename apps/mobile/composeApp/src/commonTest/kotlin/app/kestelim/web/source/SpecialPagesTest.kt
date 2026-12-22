package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.datetime.LocalDate

/** Pages whose content stands in a script or in the menu panel (K-198). */
class SpecialPagesTest {
    private val today = LocalDate(2026, 12, 22)

    @Test
    fun mayorPanelGivesTextPhotosAndNoVideosWhenTheSiteHasNone() {
        val m = SpecialPages.mayor(WebFixtures.MAYOR)!!
        assertEquals("Örnek Başkan", m.name)
        assertEquals("Kestel Belediye Başkanı", m.role)
        assertEquals("https://www.kestel.bel.tr/upload/baskan/ornek.webp", m.photoUrl)
        assertEquals(listOf("Örnek özgeçmişin ilk paragrafı. Bu metin uydurmadır & yalnız deneme içindir.", "İkinci paragraf."), m.paragraphs)
        assertEquals(Photo("https://kestel.bel.tr/storage/a.webp?crop=370x200&s=p", "https://www.kestel.bel.tr/upload/baskangaleri/a.webp"), m.photos.first())
        assertEquals(2, m.photos.size)
        assertTrue(m.videos.isEmpty())
    }

    @Test
    fun onlyYoutubeVideosAreTaken() {
        assertEquals(
            listOf(VideoItem("Örnek kamu spotu", "AAAAAAAAAA1"), VideoItem("Su tasarrufu 'örnek'", "AAAA-AAAA_2")),
            SpecialPages.videos(WebFixtures.VIDEOS),
        )
    }

    @Test
    fun orgChartIsReadFromTheScript() {
        val top = SpecialPages.orgChart(WebFixtures.ORG_CHART)!!
        assertEquals("Örnek BAŞKAN" to "Belediye Başkanı", top.name to top.title)
        assertEquals("Mali Hizmetler Müdürlüğü" to "Örnek [MÜDÜR]", top.children[0].name to top.children[0].title)
        assertEquals(listOf("Fen İşleri Müdürlüğü"), top.children[2].children[0].children.map { it.name })
    }

    @Test
    fun hallsKeepThisMonthOnwardsAndLeaveCommentedEntriesOut() {
        val c = SpecialPages.halls(WebFixtures.HALLS, today)!!
        // A hall without data is left out: an empty calendar would read as "free every day".
        assertEquals(listOf("Merkez Salon Takvimi", "Konutlar Salon Takvimi"), c.halls.map { it.name })
        assertEquals(
            listOf(
                HallBooking(LocalDate(2026, 12, 5), "19:00", "23:00", "Düğün"),
                HallBooking(LocalDate(2026, 12, 26), "11:00", "16:00", "Sünnet"),
                HallBooking(LocalDate(2026, 12, 26), "19:00", "23:00", "Kına"),
                HallBooking(LocalDate(2027, 4, 10), "19:00", "23:00", "Düğün"),
            ),
            c.halls[0].bookings,
        )
        assertEquals(HallContact("Düğün Salonu Rezervasyonu İletişim Bilgileri", "Örnek Görevli", "0500 000 00 00"), c.contacts[1])
        assertNull(c.contacts[0].name)
    }

    @Test
    fun aChangedPageGivesNothing() {
        assertNull(SpecialPages.mayor(WebFixtures.CHANGED))
        assertNull(SpecialPages.orgChart(WebFixtures.CHANGED))
        assertNull(SpecialPages.orgChart("var parentData = {'name': 'A', 'children': [{\"name\": }] }"))
        assertNull(SpecialPages.halls(WebFixtures.CHANGED, today))
        assertTrue(SpecialPages.videos(WebFixtures.CHANGED).isEmpty())
    }
}
