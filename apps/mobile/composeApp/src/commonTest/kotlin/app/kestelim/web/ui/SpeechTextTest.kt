package app.kestelim.web.ui

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SpeechTextTest {
    @Test
    fun titleFirstAndEmptyTextsLeftOut() {
        assertEquals(listOf("Başlık", "Metin."), SpeechText.parts("Başlık", listOf(" ", "Metin. ")))
    }

    @Test
    fun aLongTextIsDividedBetweenSentencesAndNothingIsLost() {
        val text = (1..200).joinToString(" ") { "Bu $it numaralı örnek cümledir ve biraz uzundur." }
        val parts = SpeechText.parts(null, listOf(text))
        assertTrue(parts.size > 1 && parts.all { it.length <= 3000 && it.endsWith(".") })
        assertEquals(text, parts.joinToString(" "))
    }

    @Test
    fun aTextWithoutSentencesIsStillShortEnough() {
        val parts = SpeechText.parts(null, listOf("a".repeat(7000)))
        assertEquals(listOf(3000, 3000, 1000), parts.map { it.length })
    }
}
