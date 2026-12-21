package app.kestelim.ui.components

import kotlin.test.Test
import kotlin.test.assertEquals

class GridColumnsTest {
    @Test
    fun normalFontKeepsColumns() {
        assertEquals(3, gridColumns(3, 1.0f))
        assertEquals(2, gridColumns(2, 1.3f))
    }

    @Test
    fun largeFontDropsOneColumnButNeverBelowOne() {
        assertEquals(2, gridColumns(3, 2.0f))
        assertEquals(1, gridColumns(2, 1.5f))
        assertEquals(1, gridColumns(1, 2.0f))
    }
}
