package app.kestelim.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PhoneNumbersTest {

    @Test
    fun `accepts common Turkish mobile formats`() {
        listOf(
            "05321234567",
            "0532 123 45 67",
            "532-123-4567",
            "5321234567",
            "+90 (532) 123 45 67",
            "905321234567",
        ).forEach { input ->
            assertEquals(input, "+905321234567", PhoneNumbers.normalizeTrMobile(input))
        }
    }

    @Test
    fun `rejects landlines, foreign and malformed numbers`() {
        listOf("", "abc", "0224 123 45 67", "+44 7911 123456", "053212345678", "0532123456", "+1 5321234567")
            .forEach { input -> assertNull(input, PhoneNumbers.normalizeTrMobile(input)) }
    }

    @Test
    fun `formats E164 for display`() {
        assertEquals("0532 123 45 67", PhoneNumbers.formatForDisplay("+905321234567"))
    }
}
