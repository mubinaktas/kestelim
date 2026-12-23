package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class BankAccountsTest {
    private fun page(vararg rows: List<String>, headers: List<String> = emptyList()) =
        SitePage("Banka", emptyList(), emptyList(), emptyList(), emptyList(), emptyList(), listOf(PageTable(headers, rows.toList())), emptyList(), null, "", 0)

    // The example number of the IBAN registry.
    private val iban = "TR33 0006 1005 1978 6457 8413 26"

    @Test
    fun everyColumnIsAnAccount() {
        val accounts = assertNotNull(BankAccounts.of(page(listOf("IBAN $iban", "IBAN $iban"), listOf("BELEDİYE", ""), headers = listOf("A BANK", "B BANK"))))
        assertEquals(listOf(BankAccount("A BANK", iban, "BELEDİYE"), BankAccount("B BANK", iban, null)), accounts)
    }

    @Test
    fun aNumberWithAWrongDigitIsNeverOffered() {
        assertTrue(BankAccounts.isValid(iban))
        assertFalse(BankAccounts.isValid(iban.replace("1978", "1987")))
        assertNull(BankAccounts.of(page(listOf("A BANK"), listOf("IBAN " + iban.replace("1978", "1987")))))
        assertNull(BankAccounts.of(page(listOf("A BANK"), listOf("başka"))))
    }
}
