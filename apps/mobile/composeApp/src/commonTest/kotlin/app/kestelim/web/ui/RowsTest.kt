package app.kestelim.web.ui

import kotlin.test.Test
import kotlin.test.assertEquals

class RowsTest {
    /** Two items with one key would close the app. */
    @Test
    fun aRowTheSiteListsTwiceGetsAKeyOfItsOwn() {
        assertEquals(listOf("a", "b", "a#2"), distinctKeys(listOf("a", "b", "a")))
        val keys = distinctKeys(listOf("a#2", "a", "a", "a"))
        assertEquals(keys.size, keys.toSet().size)
    }
}
