package app.kestelim.core

import kotlin.test.Test
import kotlin.test.assertEquals

class ExternalLinksTest {
    @Test
    fun telKeepsDigitsAndLeadingPlus() {
        assertEquals("tel:02240000000", ExternalLinks.tel("0224 000 00 00"))
        assertEquals("tel:+902240000000", ExternalLinks.tel("+90 (224) 000-00-00"))
        assertEquals("tel:112", ExternalLinks.tel("112"))
    }

    @Test
    fun percentEncodeHandlesTurkishLettersAndSpaces() {
        assertEquals("%C3%96RNEK%20ECZANES%C4%B0", ExternalLinks.percentEncode("ÖRNEK ECZANESİ"))
        assertEquals("a-b_c.d~e", ExternalLinks.percentEncode("a-b_c.d~e"))
        assertEquals("%28x%29%26", ExternalLinks.percentEncode("(x)&"))
    }
}
