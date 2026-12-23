package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class ServicePagesTest {
    private fun page(html: String, url: String) = SitePageParser.parse(html, url, 1)

    @Test
    fun eventsKeepTheirDayAndPoster() {
        val e = ServicePages.events(WebFixtures.EVENTS)
        assertEquals(3, e.size)
        assertEquals(EventItem("Örnek Söyleşi'nin 1. Buluşması", "21", "Ara", "Bu metin yalnızca test için yazılmış bir etkinlik örneğidir...", "https://kesteledeger.com/tr/etkinlik/ornek-1", "https://kesteledeger.com/storage/images/events/ornek1.jpg"), e.first())
    }

    @Test
    fun anEventsPageIsReadWithoutTheOtherEvents() {
        val p = page(WebFixtures.EVENT_PAGE, "https://kesteledeger.com/tr/etkinlik/ornek-1")!!
        assertEquals("Örnek Söyleşi", p.title)
        assertEquals(listOf("Birinci bölüm.", "İkinci bölüm."), p.blocks.map { it.text })
        assertEquals(listOf("https://kesteledeger.com/storage/images/events/ornek1.jpg"), p.images)
    }

    @Test
    fun anAnimalsFactsStandOnLinesOfTheirOwn() {
        assertEquals(listOf("Örnek Dost 1", "Örnek Dost 2", "Örnek Dost 3"), ServicePages.animals(WebFixtures.ANIMALS).map { it.name })
        val p = page(WebFixtures.ANIMAL_PAGE, "https://sahiplen.kestel.bel.tr/tr/urun-detay/ornek-1")!!
        assertEquals("Örnek Dost 1", p.title)
        assertEquals(listOf("Ortalama 2 Yaşında", "Kısırlaştırılmış", "Dişi"), p.blocks.map { it.text })
        assertEquals(1, p.images.size)
    }

    @Test
    fun booksAndTheirCopies() {
        val site = "https://kutuphane.kestel.bel.tr/cgi-bin/koha/opac-detail.pl?biblionumber="
        assertEquals(
            listOf(BookItem("Örnek Roman bir deneme", "Yazar, Örnek", "İstanbul Örnek Yayınları 2022", site + 1), BookItem("Yazarsız & Örnek", null, "Ankara Örnek 2019", site + 2)),
            ServicePages.books(WebFixtures.BOOKS),
        )
        assertEquals(emptyList(), ServicePages.books("<rss><channel></channel></rss>"))
        assertNull(ServicePages.books("<html>Bakım</html>"))
        assertEquals(listOf(BookCopy("800 - Raf 5", "813 ORN 2022", "Kullanılabilir", true), BookCopy(null, "813 ORN 2022 k.2", "Ödünç verildi", false)), ServicePages.copies(WebFixtures.BOOK_PAGE))
        assertNull(ServicePages.copies("<html>Bakım</html>"))
    }

    @Test
    fun otherPagesOfThoseSitesAreNotGuessedAt() = assertNull(page(WebFixtures.EVENT_PAGE, "https://kesteledeger.com/tr/iletisim"))
}
