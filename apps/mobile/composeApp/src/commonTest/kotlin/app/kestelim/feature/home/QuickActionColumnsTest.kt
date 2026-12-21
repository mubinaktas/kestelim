package app.kestelim.feature.home

import kotlin.test.Test
import kotlin.test.assertEquals

class QuickActionColumnsTest {
    @Test
    fun normalFontScaleKeepsThreeColumns() {
        assertEquals(3, quickActionColumns(1.0f))
        assertEquals(3, quickActionColumns(1.3f))
    }

    @Test
    fun largeFontScaleUsesTwoColumnsSoLabelsDoNotBreakInsideWords() {
        assertEquals(2, quickActionColumns(1.5f))
        assertEquals(2, quickActionColumns(2.0f))
    }
}
