package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** Every building block of the site's pages, with the site's markup and invented content (K-192). */
class SitePageParserTest {
    private fun page(body: String) =
        """<div class="icerik-sayfa-content"><div class="hero-medium icsayfa-ic-baslik"> Örnek Sayfa </div>
           <div class="inner-page__share d-flex"><a class="btn" onclick="history.back()">geri</a></div>
           <div class="sayfaicerigi">$body</div></div>"""

    private fun parse(html: String) = SitePageParser.parse(html, "https://www.kestel.bel.tr/sayfa/ornek", 1)

    @Test
    fun newsDetailKeepsParagraphsAndLeavesShareButtonsOut() {
        val p = parse(WebFixtures.NEWS_DETAIL)!!
        assertEquals("Örnek haber: Park yenileme çalışması tamamlandı", p.title)
        assertEquals(listOf("https://www.kestel.bel.tr/upload/haberler/ornek.webp"), p.images)
        assertEquals(listOf(false, true, false, false, false), p.blocks.map { it.heading })
        assertEquals("Oyun alanına yeni gruplar eklendi & zemin kauçuk kaplandı.", p.blocks[2].text)
        assertTrue(p.blocks.none { "Paylaş" in it.text || it.text == p.title })
        assertTrue(p.links.isEmpty())
    }

    @Test
    fun announcementDetailListsDocumentsAndStopsBeforeOtherAnnouncements() {
        val p = parse(WebFixtures.ANN_DETAIL)!!
        assertEquals("https://www.kestel.bel.tr/upload/duyurular/ornek-ilan.pdf", p.links.single { it.isDocument }.url)
        assertTrue(p.blocks.none { "Başka bir duyuru" in it.text || "DİĞER" in it.text })
        assertTrue(p.images.isEmpty())
    }

    @Test
    fun peopleHaveNameDetailAndTheRealPhotoAddress() {
        val p = parse(
            page(
                """<a href="#"><div class="mb-2 baskan-yardimcisi"><img data-src="https://www.kestel.bel.tr/upload/x/a.webp" src="/assets/images/yukleniyor.svg">
                   <div class="text-center fs18 bold">Örnek KİŞİ</div><div class="text-center"><div class="text-center fs12">Başkan Yardımcısı</div></div></div></a>""",
            ),
        )!!
        assertEquals(listOf(PagePerson("Örnek KİŞİ", "Başkan Yardımcısı", "https://www.kestel.bel.tr/upload/x/a.webp")), p.people)
        assertTrue(p.blocks.isEmpty())
    }

    @Test
    fun placesTendersAndDocumentCardsBecomeLinks() {
        val p = parse(
            page(
                """<ul><li class="gallery-card col"><a href="https://www.kestel.bel.tr/tarihi-merkez/kale/1"><div class="gallery-cover"><img src="https://www.kestel.bel.tr/upload/k.webp"></div><span class="title">Kale</span></a></li></ul>
                   <div class="duyurugrid"><a href="https://www.kestel.bel.tr/ihale/ornek/1"><div class="ihalebaslik">ÖRNEK İHALE</div><div class="text ihaledurum">Devam Eden İhale - <div class="spin"></div></div></a></div>
                   <a href="https://www.kestel.bel.tr/upload/plan.pdf" class="text-center d-block"><div class="fs16">Örnek Plan</div></a>
                   <a href="../../../sayfa/ikinci" class="mlink">İkinci sayfa</a>""",
            ),
        )!!
        assertEquals("Kale", p.places.single().title)
        assertEquals(
            listOf(
                PageLink("ÖRNEK İHALE", "https://www.kestel.bel.tr/ihale/ornek/1", "Devam Eden İhale"),
                PageLink("Örnek Plan", "https://www.kestel.bel.tr/upload/plan.pdf"),
                PageLink("İkinci sayfa", "https://www.kestel.bel.tr/sayfa/ikinci"),
            ),
            p.links,
        )
        assertEquals(listOf(false, true, false), p.links.map { it.isDocument })
    }

    @Test
    fun tableHeadersAreUsedOnlyWhenEveryRowMatchesThem() {
        val regular = parse(page("<table><tr><td>KARAR NO</td><td>ÖZET</td></tr><tr><td>1</td><td>Örnek karar</td></tr></table>"))!!.tables.single()
        assertEquals(PageTable(listOf("KARAR NO", "ÖZET"), listOf(listOf("1", "Örnek karar"))), regular)
        val merged = parse(page("<table><tr><td>Ada</td><td>Bedel</td></tr><tr><td colspan=\"2\">5.000 TL</td></tr></table>"))!!.tables.single()
        assertEquals(emptyList(), merged.headers, "a price must never be shown under the wrong column name")
        assertEquals(2, merged.rows.size)
    }

    @Test
    fun accordionsKeepTheirOwnTextAndTables() {
        val p = parse(
            page(
                """<select><option>AY Seçiniz</option></select><div class="accordion-item"><h2><button class="x">Aralık toplantısı</button></h2><div class="collapse"><div class="accordion-body">
                   <p>Açıklama</p><table><tr><td>NO</td><td>ÖZET</td></tr><tr><td>7</td><td>Karar</td></tr></table></div></div></div>""",
            ),
        )!!
        assertEquals("Aralık toplantısı", p.folds.single().title)
        assertEquals("Açıklama", p.folds.single().blocks.single().text)
        assertEquals(listOf("7", "Karar"), p.folds.single().tables.single().rows.single())
        assertTrue(p.blocks.isEmpty() && p.tables.isEmpty())
    }

    @Test
    fun linksOutsideTheMunicipalityAreNotOfferedButTheirWordsStay() {
        val p = parse(page("""<p>Otobüs saatleri: <a href="https://www.example.com/x">example.com</a></p><p><a href="javascript:alert(1)">x</a></p>"""))!!
        assertTrue(p.links.isEmpty())
        assertEquals("Otobüs saatleri: example.com", p.blocks.first().text)
    }

    @Test
    fun emptyOrUnknownPageIsNotGuessed() {
        assertNull(parse(page("<iframe src=\"https://x.example\"></iframe>")))
        assertNull(parse(WebFixtures.CHANGED))
    }

    /** As the duty list of the municipal police stands on the site: a title, and nothing under it (K-230). */
    @Test
    fun aPageTheMunicipalityHasNotFilledIsEmptyNotUnreadable() {
        val empty = parse(page("<div class=\"entry-image\"><div class=\"row\"> </div></div>"))
        assertTrue(empty != null && empty.isEmpty)
        assertNull(parse(page("<span>Beklenmeyen</span><form><input name=\"x\"></form>")).takeIf { it?.isEmpty == true })
    }

    @Test
    fun numberedPagesGiveTheNextPageAndNoStrayNumbers() {
        val pager = """<a href="/ihale/a/1" class="mlink">A</a><ul class="pager"><li><span>1</span></li><li><a href="https://www.kestel.bel.tr/ihale-kategorileri?page=2">2</a></li></ul>"""
        val list = "https://www.kestel.bel.tr/ihale-kategorileri"
        val first = SitePageParser.parse(page(pager), list, 1)!!
        assertEquals("$list?page=2", first.nextUrl)
        assertTrue(first.blocks.isEmpty())
        assertEquals(1, first.links.size)
        assertNull(SitePageParser.parse(page(pager), "$list?page=2", 1)!!.nextUrl, "the last page has no next one")
    }

    @Test
    fun carelessMarkupAndTurkishLetterCodesAreRead() {
        val p = parse(page("""<a style="border-radius: 15px"href="/yonetmelik/x/1" class="mlink">&Ouml;rnek Y&ouml;netmelik &uuml;&ccedil;</a>"""))!!
        assertEquals(PageLink("Örnek Yönetmelik üç", "https://www.kestel.bel.tr/yonetmelik/x/1"), p.links.single())
    }

    @Test
    fun otherItemsListedUnderThePageAreLeftOutButOrdinaryWordsAreNot() {
        val p = parse(page("""<p>Başvuru ve diğer ihaleler için arayın.</p><div><i></i> DİĞER YÖNETMELİKLER</div><a href="/yonetmelik/y/2" class="mlink">Başka</a>"""))!!
        assertEquals(listOf("Başvuru ve diğer ihaleler için arayın."), p.blocks.map { it.text })
        assertTrue(p.links.isEmpty())
    }

    @Test
    fun galleryPicturesOfANewsItemAreKeptInOrderAndOtherNewsAreNot() {
        fun photo(n: Int) = """<div class="col-md-2 habergaleria"><a href="https://www.kestel.bel.tr/upload/habergaleri/$n.webp" class="galleryitem fancy" data-fancybox="group"><img data-src="https://www.kestel.bel.tr/upload/habergaleri/$n.webp" src="/assets/images/yukleniyor.svg"></a></div>"""
        val p = parse(page("""<div class="entry-content"><p>Metin</p>${photo(1)}${photo(2)}</div><div>DİĞER HABERLER</div>${photo(9)}"""))!!
        assertEquals(listOf(1, 2).map { "https://www.kestel.bel.tr/upload/habergaleri/$it.webp" }, p.images)
        assertTrue(p.links.isEmpty())
    }
}
