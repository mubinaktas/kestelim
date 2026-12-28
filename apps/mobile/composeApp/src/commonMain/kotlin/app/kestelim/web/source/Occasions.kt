package app.kestelim.web.source

import app.kestelim.resources.*
import app.kestelim.resources.Res
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.minus
import org.jetbrains.compose.resources.StringResource

/** What the app looks like on a day: one drawing and one set of colours each. */
enum class Look { FLAG, MEMORIAL, RAMADAN, HOLY_NIGHT, FEAST, NEW_YEAR }

class Occasion(val key: String, val look: Look, val title: StringResource, val line: StringResource)

/**
 * The days the app dresses up for (K-259). National days have the same date every year; the religious ones follow
 * Diyanet's list in [ImportantDays], so they stop, rather than drift, once that list has run out.
 */
object Occasions {
    private val NATIONAL: Map<Pair<Int, Int>, Occasion> = mapOf(
        (3 to 18) to Occasion("canakkale", Look.FLAG, Res.string.web_look_canakkale, Res.string.web_look_canakkale_line),
        (4 to 23) to Occasion("children", Look.FLAG, Res.string.web_day_children, Res.string.web_look_children_line),
        (5 to 19) to Occasion("youth", Look.FLAG, Res.string.web_day_youth, Res.string.web_look_national_line),
        (7 to 15) to Occasion("democracy", Look.FLAG, Res.string.web_day_democracy, Res.string.web_look_martyrs_line),
        (8 to 30) to Occasion("victory", Look.FLAG, Res.string.web_day_victory, Res.string.web_look_national_line),
        (10 to 28) to REPUBLIC,
        (10 to 29) to REPUBLIC,
        (11 to 10) to Occasion("ataturk", Look.MEMORIAL, Res.string.web_look_ataturk, Res.string.web_look_ataturk_line),
        (12 to 31) to NEW_YEAR,
        (1 to 1) to NEW_YEAR,
    )
    private val RAMADAN = Occasion("ramadan", Look.RAMADAN, Res.string.web_look_ramadan, Res.string.web_look_ramadan_line)
    private val FEASTS = listOf(
        Occasion("eid", Look.FEAST, Res.string.web_day_eid, Res.string.web_look_feast_line),
        Occasion("sacrifice", Look.FEAST, Res.string.web_day_sacrifice, Res.string.web_look_feast_line),
    )
    private val NIGHTS = listOf(Res.string.web_day_mirac, Res.string.web_day_berat, Res.string.web_day_kadir, Res.string.web_day_mevlid, Res.string.web_day_regaib)
        .map { Occasion("night", Look.HOLY_NIGHT, it, Res.string.web_look_night_line) }

    /** A national day comes before a feast it falls into, and the Night of Kadir before the Ramadan around it. */
    fun on(date: LocalDate): Occasion? {
        NATIONAL[date.month.ordinal + 1 to date.day]?.let { return it }
        val days = ImportantDays.ALL.filter { it.isOn(date) }.map { it.name }
        return NIGHTS.firstOrNull { it.title in days } ?: FEASTS.firstOrNull { it.title in days } ?: RAMADAN.takeIf { fasting(date) }
    }

    /** From the first fast to the day before the feast. */
    private fun fasting(date: LocalDate): Boolean {
        val first = ImportantDays.ALL.lastOrNull { it.name == Res.string.web_day_ramadan && it.from <= date } ?: return false
        val feast = ImportantDays.ALL.firstOrNull { it.name == Res.string.web_day_eid && it.from > first.from } ?: return false
        return date <= feast.from.minus(1, DateTimeUnit.DAY)
    }

    /** The look a line of "Önemli Günler" can show beforehand; null for a day without one. */
    fun of(day: ImportantDay): Occasion? = if (day.kind == DayKind.TAX) null else on(day.from)?.takeIf { it.title == day.name || it === RAMADAN && day.name == Res.string.web_day_ramadan }
}

// Used twice above, so they must exist before the table is built.
private val REPUBLIC = Occasion("republic", Look.FLAG, Res.string.web_day_republic, Res.string.web_look_republic_line)
private val NEW_YEAR = Occasion("newyear", Look.NEW_YEAR, Res.string.web_day_new_year, Res.string.web_look_new_year_line)
