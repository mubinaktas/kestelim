package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class WebParsersTest {
    private val src = "https://www.kestel.bel.tr/x"
    private val at = 1_000L

    @Test
    fun newsUsesFullTitleFromImageAndKeepsSourceAndDate() {
        val items = WebParsers.news(WebFixtures.NEWS, src, at)
        assertEquals(2, items.size)
        val first = items.first()
        assertEquals("Kestel Belediyesi’nden Hizmet Atağı: Kagem’e Bakan Ziyareti, İlçeye Yeni Sağlık Yatırımı", first.title)
        assertEquals("20 Aralık 2026", first.dateText)
        assertTrue(first.url.startsWith("https://www.kestel.bel.tr/haberler/"))
        assertNotNull(first.imageUrl)
        assertTrue(first.imageUrl!!.contains("crop=370x200&p="), "entities decoded in the image url")
        assertTrue(first.summary.startsWith("Kestel Belediyesi tarafından"))
        assertEquals(src, first.sourceUrl)
        assertEquals(at, first.fetchedAtMs)
    }

    @Test
    fun announcementsAndPlansHaveTitleLinkAndDate() {
        val ann = WebParsers.titledCards(WebFixtures.ANN, src, at)
        assertEquals(2, ann.size)
        assertEquals("Web İlanı (Serme Mah. 128 Ada, 15, 16, 17 ve 18 parseller)", ann[0].title)
        assertEquals("24 Kasım 2026", ann[0].dateText)

        val plans = WebParsers.titledCards(WebFixtures.PLANS, src, at)
        assertEquals("Osmaniye Mahallesi İmar Planı Değişikliği - 11.12.2026", plans[0].title)
        // Plans carry their date inside the title; no separate date is invented.
        assertNull(plans[0].dateText)
    }

    @Test
    fun directoratesAreTitledLinks() {
        val dirs = WebParsers.linkList(WebFixtures.DIR, src, at)
        assertEquals(3, dirs.size)
        assertEquals("Afet İşleri ve Risk Yönetimi Müdürlüğü", dirs[0].title)
        assertEquals("Bilgi İşlem Müdürlüğü", dirs[1].title)
    }

    @Test
    fun mukhtarsKeepPhoneExactlyAsWritten() {
        val list = WebParsers.mukhtars(WebFixtures.MUH, src, at)
        assertEquals(2, list.size)
        with(list[0]) {
            assertEquals("[ÖRNEK] Muhtar Adı 1", name)
            assertEquals("Ağlaşan", neighborhood)
            assertEquals("02240000000", phone)
            assertTrue(photoUrl!!.endsWith("aglasan.webp"))
        }
    }

    @Test
    fun phoneDirectorySplitsMultipleNumbersAndSkipsHeader() {
        val list = WebParsers.phoneDirectory(WebFixtures.TEL, src, at)
        assertTrue(list.none { it.name == "Kurum Adı" })
        val valilik = list.first { it.name == "Bursa Valiliği" }
        assertEquals(listOf("0224 225 19 00", "0224 222 60 00"), valilik.phones)
        assertEquals(listOf("0224 372 46 56"), list.first { it.name == "Kestel Kaymakamlığı" }.phones)
    }

    @Test
    fun faqKeepsQuestionAndReadableAnswer() {
        val list = WebParsers.faq(WebFixtures.FAQ, src, at)
        assertEquals("Nikah İşlemleri İçin Ne Yapmalıyım?", list[0].question)
        assertTrue(list[0].answer.contains("• 4 adet vesikalık fotoğraf"))
        assertTrue(list[0].answer.contains("0224 372 10 01"))
    }

    @Test
    fun assemblyTableIsKeptAsPublished() {
        val t = assertNotNull(WebParsers.table(WebFixtures.AFAD, src, at))
        assertEquals("S.NU", t.headers.first())
        assertEquals(10, t.headers.size)
        assertEquals("ŞEHİTLER PARKI", t.rows.first()[1])
        // Coordinates are shown exactly as the site writes them; no numeric reinterpretation.
        assertEquals("40.193.357", t.rows.first()[4])
    }

    @Test
    fun searchHitsKeepTitleSectionAndLink() {
        val hits = WebParsers.searchHits(WebFixtures.SEARCH, src, at)
        assertEquals(3, hits.size)
        assertEquals("Haberler", hits[0].category)
        assertTrue(hits[0].url.startsWith("https://www.kestel.bel.tr/"))
        // The full title comes from the picture's alt text, not from the shortened heading.
        assertTrue(!hits[0].title.endsWith("..."))
        assertTrue(WebParsers.searchHits("", src, at).isEmpty())
    }

    @Test
    fun newsPageKeepsTitleParagraphsPictureAndOwnGallery() {
        val a = assertNotNull(WebParsers.article(WebFixtures.NEWS_PAGE, src, at))
        assertEquals("[ÖRNEK] Haber başlığı", a.title)
        assertEquals(
            listOf(
                "[ÖRNEK] Birinci paragraf, haber metninin yerine geçer.",
                "[ÖRNEK] ARA BAŞLIK",
                "[ÖRNEK] İkinci paragraf & devamı. Kaynak dosyada satır sonu paragraf bölmez.",
            ),
            a.paragraphs,
        )
        assertEquals("https://www.kestel.bel.tr/upload/haberler/ornek.webp", a.imageUrl)
        // Pictures from other hosts are not loaded.
        assertEquals(listOf("https://www.kestel.bel.tr/upload/habergaleri/bir.webp"), a.gallery)
        assertEquals(src, a.sourceUrl)
    }

    @Test
    fun announcementPageStopsBeforeOtherAnnouncementsAndKeepsAttachments() {
        val a = assertNotNull(WebParsers.article(WebFixtures.ANN_PAGE, src, at))
        assertEquals("[ÖRNEK] Duyuru başlığı", a.title)
        assertEquals(listOf("[ÖRNEK] Duyuru metni. Devam cümlesi."), a.paragraphs)
        assertEquals("https://www.kestel.bel.tr/upload/duyurular/ornek.webp", a.imageUrl)
        assertEquals(listOf(Attachment("[ÖRNEK] Ek belge", "https://www.kestel.bel.tr/upload/duyurular/ornek-ek.pdf")), a.attachments)
        assertTrue(a.gallery.isEmpty())
        assertNull(WebParsers.article(WebFixtures.CHANGED, src, at))
    }

    @Test
    fun onlyExactNewsAndAnnouncementAddressesBecomeArticles() {
        val ref = assertNotNull(ArticleRef.from("https://www.kestel.bel.tr/haberler/ornek-haber-1"))
        assertEquals(ArticleKind.NEWS, ref.kind)
        assertEquals("/haberler/ornek-haber-1", ref.path)
        assertEquals(ArticleKind.ANNOUNCEMENT, ArticleRef.from("https://www.kestel.bel.tr/duyurular/a_b")?.kind)
        listOf(
            "https://www.kestel.bel.tr/haberler",
            "https://www.kestel.bel.tr/haberler?page=2",
            "https://www.kestel.bel.tr/imarplani/x/1",
            "https://www.kestel.bel.tr/haberler/../sss",
            "http://www.kestel.bel.tr/haberler/x",
            "https://evil.example/haberler/x",
            "https://www.kestel.bel.tr.evil.example/haberler/x",
        ).forEach { assertNull(ArticleRef.from(it), it) }
    }

    @Test
    fun changedLayoutYieldsNothingInsteadOfGuessing() {
        assertTrue(WebParsers.news(WebFixtures.CHANGED, src, at).isEmpty())
        assertTrue(WebParsers.titledCards(WebFixtures.CHANGED, src, at).isEmpty())
        assertTrue(WebParsers.linkList(WebFixtures.CHANGED, src, at).isEmpty())
        assertTrue(WebParsers.mukhtars(WebFixtures.CHANGED, src, at).isEmpty())
        assertTrue(WebParsers.phoneDirectory(WebFixtures.CHANGED, src, at).isEmpty())
        assertTrue(WebParsers.faq(WebFixtures.CHANGED, src, at).isEmpty())
        assertNull(WebParsers.table(WebFixtures.CHANGED, src, at))
        assertNull(WebParsers.pageText(WebFixtures.CHANGED, src, at))
    }

    @Test
    fun textHelperDecodesEntitiesAndBreaks() {
        assertEquals("A & B\nC", HtmlScan.text("A &amp; B<br />C"))
        assertEquals("Kestel’in", HtmlScan.line("Kestel&rsquo;in"))
    }
}
