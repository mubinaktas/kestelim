package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals

class PageLinkTest {
    private fun label(title: String, url: String = "https://www.kestel.bel.tr/upload/x.pdf") = PageLink(title, url).label

    @Test
    fun aFileNameIsShownAsWords() {
        assertEquals("2025-2029 stratejik plani", label("2025-2029-strateji\u0307k-plani.pdf"))
        assertEquals("Misyonumuz vizyonumuz", label("misyonumuz--vizyonumuz.pdf"))
        assertEquals("İç kontrol", label("iç_kontrol.docx"))
    }

    @Test
    fun aRealTitleStaysAsTheSiteWroteIt() {
        assertEquals("2020-2024 STRATEJİK PLANI", label("2020-2024 STRATEJİK PLANI"))
        assertEquals("Belge-1.pdf", label("Belge-1.pdf", "https://www.kestel.bel.tr/sayfa/belge"))
    }
}
