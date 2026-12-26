package app.kestelim.web.source

import app.kestelim.resources.*
import app.kestelim.resources.Res
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.LocalDate

class ImportantDaysTest {
    private fun on(name: org.jetbrains.compose.resources.StringResource) = ImportantDays.ALL.first { it.name == name }

    @Test
    fun theWeekdaysAreThoseOfTheOfficialList() {
        assertEquals(DayOfWeek.MONDAY, on(Res.string.web_day_mirac).from.dayOfWeek)
        assertEquals(DayOfWeek.FRIDAY, on(Res.string.web_day_berat).from.dayOfWeek)
        assertEquals(DayOfWeek.MONDAY, on(Res.string.web_day_ramadan).from.dayOfWeek)
        assertEquals(DayOfWeek.TUESDAY, on(Res.string.web_day_eid).from.dayOfWeek)
        assertEquals(DayOfWeek.SUNDAY, on(Res.string.web_day_sacrifice).from.dayOfWeek)
        assertEquals(DayOfWeek.WEDNESDAY, on(Res.string.web_day_sacrifice).to.dayOfWeek)
        assertEquals(DayOfWeek.FRIDAY, on(Res.string.web_day_mevlid).from.dayOfWeek)
        assertEquals(DayOfWeek.THURSDAY, on(Res.string.web_day_regaib).from.dayOfWeek)
    }

    @Test
    fun daysAreInOrderAndNeverEndBeforeTheyBegin() {
        assertEquals(ImportantDays.ALL.sortedBy { it.from }, ImportantDays.ALL)
        assertTrue(ImportantDays.ALL.all { it.to >= it.from })
    }

    @Test
    fun whatIsOverIsLeftOut() {
        assertEquals(on(Res.string.web_day_new_year), ImportantDays.coming(LocalDate(2026, 12, 26)).first())
        assertEquals(on(Res.string.web_day_mirac), ImportantDays.coming(LocalDate(2027, 1, 2)).first())
        assertTrue(ImportantDays.coming(LocalDate(2028, 1, 1)).isEmpty())
    }

    @Test
    fun theHomePageNamesOnlyWhatIsNear() {
        assertEquals(on(Res.string.web_day_new_year), ImportantDays.soon(LocalDate(2026, 12, 26)))
        assertNull(ImportantDays.soon(LocalDate(2027, 1, 10)))
        // The tax months are long: only their last ten days are news.
        assertNull(ImportantDays.soon(LocalDate(2027, 4, 5)))
        assertEquals(on(Res.string.web_day_tax_first), ImportantDays.soon(LocalDate(2027, 5, 25)))
        // The second day of a feast is still the feast.
        assertEquals(on(Res.string.web_day_eid), ImportantDays.soon(LocalDate(2027, 3, 10)))
    }
}
