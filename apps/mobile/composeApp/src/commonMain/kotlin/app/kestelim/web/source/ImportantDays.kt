package app.kestelim.web.source

import app.kestelim.resources.*
import app.kestelim.resources.Res
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil
import org.jetbrains.compose.resources.StringResource

/** Public holidays, religious days and the months property tax is paid in. */
enum class DayKind { HOLIDAY, RELIGIOUS, MEMORIAL, TAX }

class ImportantDay(val name: StringResource, val from: LocalDate, val to: LocalDate, val kind: DayKind, val note: StringResource? = null) {
    fun isOn(today: LocalDate) = today in from..to
}

/**
 * The year's important days (K-246). Religious days and public holidays: the lists of Diyanet for 2027
 * (vakithesaplama.diyanet.gov.tr, icerik=154 and 159). Property tax: March to May and November (law 1319, article 30).
 * A new year is added by hand once Diyanet's list is checked; days that are over are never shown.
 */
object ImportantDays {
    private fun day(name: StringResource, month: Int, day: Int, kind: DayKind, toMonth: Int = month, toDay: Int = day, note: StringResource? = null) =
        ImportantDay(name, LocalDate(2027, month, day), LocalDate(2027, toMonth, toDay), kind, note)

    val ALL: List<ImportantDay> = listOf(
        day(Res.string.web_day_new_year, 1, 1, DayKind.HOLIDAY),
        day(Res.string.web_day_mirac, 1, 4, DayKind.RELIGIOUS),
        day(Res.string.web_day_berat, 1, 22, DayKind.RELIGIOUS),
        day(Res.string.web_day_ramadan, 2, 8, DayKind.RELIGIOUS, note = Res.string.web_day_ramadan_note),
        day(Res.string.web_day_tax_first, 3, 1, DayKind.TAX, 5, 31, Res.string.web_day_tax_note),
        day(Res.string.web_day_kadir, 3, 5, DayKind.RELIGIOUS),
        day(Res.string.web_day_eid_eve, 3, 8, DayKind.HOLIDAY, note = Res.string.web_day_half),
        day(Res.string.web_day_eid, 3, 9, DayKind.HOLIDAY, 3, 11),
        // Inserted in the order of the year; neither is a day off.
        day(Res.string.web_look_canakkale, 3, 18, DayKind.MEMORIAL),
        day(Res.string.web_day_children, 4, 23, DayKind.HOLIDAY),
        day(Res.string.web_day_labour, 5, 1, DayKind.HOLIDAY),
        day(Res.string.web_day_sacrifice_eve, 5, 15, DayKind.HOLIDAY, note = Res.string.web_day_half),
        day(Res.string.web_day_sacrifice, 5, 16, DayKind.HOLIDAY, 5, 19),
        day(Res.string.web_day_youth, 5, 19, DayKind.HOLIDAY),
        day(Res.string.web_day_hijri, 6, 6, DayKind.RELIGIOUS),
        day(Res.string.web_day_ashura, 6, 15, DayKind.RELIGIOUS),
        day(Res.string.web_day_democracy, 7, 15, DayKind.HOLIDAY),
        day(Res.string.web_day_mevlid, 8, 13, DayKind.RELIGIOUS),
        day(Res.string.web_day_victory, 8, 30, DayKind.HOLIDAY),
        day(Res.string.web_day_republic, 10, 28, DayKind.HOLIDAY, 10, 29, Res.string.web_day_republic_note),
        day(Res.string.web_day_tax_second, 11, 1, DayKind.TAX, 11, 30, Res.string.web_day_tax_note),
        day(Res.string.web_look_ataturk, 11, 10, DayKind.MEMORIAL),
        day(Res.string.web_day_three_months, 11, 29, DayKind.RELIGIOUS),
        day(Res.string.web_day_regaib, 12, 2, DayKind.RELIGIOUS),
        day(Res.string.web_day_mirac, 12, 24, DayKind.RELIGIOUS),
    )

    /** What is on or still to come, in order. */
    fun coming(today: LocalDate): List<ImportantDay> = ALL.filter { it.to >= today }

    /** The one worth a line on the home page: a day within a week, or a tax whose last ten days have begun. */
    fun soon(today: LocalDate): ImportantDay? = coming(today).firstOrNull {
        if (it.kind == DayKind.TAX) it.isOn(today) && today.daysUntil(it.to) <= 10 else today.daysUntil(it.from) <= 7
    }
}
