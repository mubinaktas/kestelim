package app.kestelim.web.source

import app.kestelim.resources.*
import app.kestelim.resources.Res
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlinx.datetime.LocalDate

class OccasionsTest {
    private fun look(y: Int, m: Int, d: Int) = Occasions.on(LocalDate(y, m, d))?.look

    @Test
    fun nationalDaysComeBackEveryYear() {
        for (year in 2026..2040) {
            assertEquals(Look.FLAG, look(year, 10, 29))
            assertEquals(Look.MEMORIAL, look(year, 11, 10))
            assertEquals(Look.NEW_YEAR, look(year, 12, 31))
        }
        assertNull(look(2026, 12, 28))
    }

    @Test
    fun ramadanLastsUntilTheFeast() {
        assertNull(look(2027, 2, 7))
        assertEquals(Look.RAMADAN, look(2027, 2, 8))
        assertEquals(Look.HOLY_NIGHT, look(2027, 3, 5))
        assertEquals(Look.RAMADAN, look(2027, 3, 8))
        assertEquals(Look.FEAST, look(2027, 3, 11))
        assertNull(look(2027, 3, 12))
        // The list ends with 2027: no guess afterwards.
        assertNull(look(2028, 2, 10))
    }

    @Test
    fun aNationalDayInsideAFeastKeepsTheFlag() {
        assertEquals(Look.FEAST, look(2027, 5, 18))
        assertEquals(Look.FLAG, look(2027, 5, 19))
    }

    @Test
    fun theListOffersTheLookOfItsOwnDayOnly() {
        fun of(name: org.jetbrains.compose.resources.StringResource) = Occasions.of(ImportantDays.ALL.first { it.name == name })?.look
        assertEquals(Look.RAMADAN, of(Res.string.web_day_ramadan))
        assertEquals(Look.FLAG, of(Res.string.web_day_republic))
        assertEquals(Look.MEMORIAL, of(Res.string.web_look_ataturk))
        assertNull(of(Res.string.web_day_eid_eve))
        assertNull(of(Res.string.web_day_tax_first))
        assertNull(of(Res.string.web_day_three_months))
    }
}
