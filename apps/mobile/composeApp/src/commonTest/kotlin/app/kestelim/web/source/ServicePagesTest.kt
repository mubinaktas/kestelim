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
    fun projectsAndTheirPages() {
        val list = ServicePages.projects(WebFixtures.PROJECTS)
        assertEquals(listOf("Örnek Park Projesi 1", "Örnek Park Projesi 2", "Örnek Park Projesi 3"), list.map { it.title })
        assertEquals("https://kesteledeger.com/storage//images/projects/ornek1.jpg", list.first().imageUrl)
        // A project's page is built like an event's.
        assertEquals(listOf("Birinci bölüm.", "İkinci bölüm."), page(WebFixtures.EVENT_PAGE, list.first().url)!!.blocks.map { it.text })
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
    fun careArticles() {
        val list = ServicePages.care(WebFixtures.CARE)
        assertEquals(listOf("Örnek Bakım Yazısı 1", "Örnek Bakım Yazısı 2", "Örnek Bakım Yazısı 3"), list.map { it.title })
        assertEquals("Örnek dostumuzun bakımı için kısa bir yazı...", list.first().summary)
        assertEquals("https://sahiplen.kestel.bel.tr/storage/images/blog/ornek1.webp", list.first().imageUrl)
        val p = page(WebFixtures.CARE_PAGE, list.first().url)!!
        assertEquals("Örnek Bakım Yazısı 1", p.title)
        assertEquals(1, p.images.size)
        assertEquals(listOf("Örnek giriş.", "1. Beslenme"), p.blocks.map { it.text }.take(2))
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

    @Test
    fun aSummaryDoesNotRepeatTheTitle() {
        fun summary(text: String) = ServicePages.events("""<a href="https://kesteledeger.com/tr/etkinlik/x" class="event-list-item"><h3 class="event-list-title">Şiir Gecesi</h3><p class="event-list-desc">$text</p></a>""").single().summary
        assertEquals("Şiire bir ömür veren...", summary("Şiir GecesiŞiire bir ömür veren..."))
        assertEquals("Şiir Gecesi", summary("Şiir Gecesi"))
        assertEquals("Başka bir metin", summary("Başka bir metin"))
    }

    @Test
    fun aSmallCopyNamesItsFullPhoto() {
        val small = "https://kestel.bel.tr/storage/thumbnails/default/a/b/c.webp?crop=370x200&p=%2Fupload%2Fhaberler%2Fornek-haber.webp&s=p"
        assertEquals("https://kestel.bel.tr/upload/haberler/ornek-haber.webp", SitePhotos.original(small))
        assertEquals(null, SitePhotos.original("https://kestel.bel.tr/upload/haberler/ornek-haber.webp"))
        assertEquals(null, SitePhotos.original("https://kestel.bel.tr/storage/thumbnails/a.webp?p=%2Fupload%2F..%2Fx"))
    }

    @Test
    fun theLibrarySaysHowFullItIs() {
        assertEquals(73, ServicePages.libraryUse("""<div class="barrate" style="width: 72.55%;">"""))
        assertEquals(0, ServicePages.libraryUse("""<div class="barrate" style="width: 0%;">"""))
        assertEquals(null, ServicePages.libraryUse("""<div class="barrate" style="width: 140%;">"""))
        assertEquals(null, ServicePages.libraryUse("<html></html>"))
    }
}
