package app.kestelim.feature.neighborhood

import kotlin.test.Test
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class NeighborhoodSearchTest {
    private val n = Neighborhood("1", "[ÖRNEK] Şeker Mahallesi", "[ÖRNEK] İsmail Öztürk", null, null)

    @Test
    fun matchesIgnoringCaseAndTurkishLetters() {
        assertTrue(NeighborhoodSearch.matches(n, "seker"))
        assertTrue(NeighborhoodSearch.matches(n, "ŞEKER"))
        assertTrue(NeighborhoodSearch.matches(n, "ismail"), "muhtar name is searchable")
        assertTrue(NeighborhoodSearch.matches(n, "ozturk"))
        assertTrue(NeighborhoodSearch.matches(n, "  "), "blank query shows everything")
        assertFalse(NeighborhoodSearch.matches(n, "kale"))
    }

    @Test
    fun missingMuhtarInfoIsDetected() {
        assertFalse(Neighborhood("2", "X", null, null, null).hasMuhtarInfo)
        assertTrue(Neighborhood("3", "X", null, "0224 000 00 00", null).hasMuhtarInfo)
    }
}
