package app.kestelim.web.ui

import kotlin.test.Test
import kotlin.test.assertEquals

class ContactLinksTest {
    private fun links(text: String) = ContactLinks.find(text).map { it.second }

    @Test
    fun phonesAreFoundHoweverTheyAreWritten() {
        assertEquals(
            listOf("tel:02240000001", "tel:02240000002", "tel:05000000003"),
            links("Saat 08.00-17.00 arası 0224 000 00 01, 0(224) 000 00 02 ya da 05000000003."),
        )
    }

    @Test
    fun otherNumbersStayText() {
        assertEquals(emptyList(), links("TR00 0001 0200 2908 9000 0070 03, 30.09.2026 tarih ve 2026/1215 sayılı, 4.050.000,00 TL, 029260521173129"))
    }

    @Test
    fun mailAddressesDoNotTakeTheFullStop() {
        assertEquals(listOf("mailto:ornek@kestel.bel.tr"), links("Yazın: ornek@kestel.bel.tr."))
    }
}
