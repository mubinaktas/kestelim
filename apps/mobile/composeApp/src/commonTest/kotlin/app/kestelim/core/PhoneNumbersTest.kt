package app.kestelim.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class PhoneNumbersTest {

    @Test
    fun acceptsCommonTurkishMobileFormats() {
        listOf(
            "05321234567",
            "0532 123 45 67",
            "532-123-4567",
            "5321234567",
            "+90 (532) 123 45 67",
            "905321234567",
        ).forEach { input ->
            assertEquals("+905321234567", PhoneNumbers.normalizeTrMobile(input), input)
        }
    }

    @Test
    fun rejectsLandlinesForeignAndMalformedNumbers() {
        listOf("", "abc", "0224 123 45 67", "+44 7911 123456", "053212345678", "0532123456", "+1 5321234567")
            .forEach { input -> assertNull(PhoneNumbers.normalizeTrMobile(input), input) }
    }

    @Test
    fun formatsE164ForDisplay() {
        assertEquals("0532 123 45 67", PhoneNumbers.formatForDisplay("+905321234567"))
    }
}
