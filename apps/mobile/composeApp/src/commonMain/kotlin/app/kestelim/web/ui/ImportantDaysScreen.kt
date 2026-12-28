package app.kestelim.web.ui

import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.TextButton
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.DayKind
import app.kestelim.web.source.ImportantDay
import app.kestelim.web.source.ImportantDays
import app.kestelim.web.source.Occasion
import app.kestelim.web.source.Occasions
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

private fun DayKind.tone() = when (this) {
    DayKind.HOLIDAY -> Tone.RED
    DayKind.RELIGIOUS -> Tone.GREEN
    DayKind.MEMORIAL -> Tone.BLUE
    DayKind.TAX -> Tone.AMBER
}

@Composable
private fun DayKind.label() = stringResource(
    when (this) {
        DayKind.HOLIDAY -> Res.string.web_day_kind_holiday
        DayKind.RELIGIOUS -> Res.string.web_day_kind_religious
        DayKind.MEMORIAL -> Res.string.web_day_kind_memorial
        DayKind.TAX -> Res.string.web_day_kind_tax
    },
)

/** "Bugün", "Yarın", "9 gün sonra"; for one that is on, how long it lasts. */
@Composable
internal fun whenText(d: ImportantDay, today: LocalDate): String = when {
    d.isOn(today) -> when (val left = today.daysUntil(d.to)) {
        0 -> if (d.kind == DayKind.TAX) stringResource(Res.string.web_day_last) else stringResource(Res.string.web_today)
        else -> if (d.kind == DayKind.TAX) stringResource(Res.string.web_day_left, left.toString()) else stringResource(Res.string.web_day_on)
    }
    today.daysUntil(d.from) == 1 -> stringResource(Res.string.web_tomorrow)
    else -> stringResource(Res.string.web_day_in, today.daysUntil(d.from).toString())
}

/** "4 Ocak Pazartesi" or "9 Mart Salı – 11 Mart Perşembe". */
@Composable
private fun dates(d: ImportantDay): String = if (d.from == d.to) dayName(d.from) else "${dayName(d.from)} – ${dayName(d.to)}"

/** "Önemli Günler" (K-246): what comes next on top, then the rest of the year by month. */
@Composable
fun ImportantDaysScreen(today: LocalDate, modifier: Modifier = Modifier, onPay: () -> Unit = {}, onLook: (Occasion) -> Unit = {}) {
    val coming = ImportantDays.coming(today)
    val months = stringArrayResource(Res.array.web_months)
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_days)) }
        // A tax period runs for months: the next day itself is what people look for.
        val next = coming.firstOrNull { it.kind != DayKind.TAX }
        if (next == null) padded("none") { Text(stringResource(Res.string.web_days_none), style = MaterialTheme.typography.bodyLarge) }
        else padded("next") { NextDay(next, today) }
        coming.groupBy { maxOf(it.from, today).let { d -> d.year * 12 + d.month.ordinal } }.toList().sortedBy { it.first }.forEach { (key, days) ->
            padded("m$key") { SectionTitle("${months.getOrElse(key % 12) { "" }} ${key / 12}") }
            padded("d$key") { RowGroup(days) { DayRow(it, today, onPay, onLook) } }
        }
        padded("note") { Text(stringResource(Res.string.web_days_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
    }
}

@Composable
private fun NextDay(d: ImportantDay, today: LocalDate) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(listOf(Color(0xFF0B6B5C), Color(0xFF1A3F6A)))).padding(Spacing.xl).semantics(mergeDescendants = true) {},
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text(stringResource(Res.string.web_days_next), style = MaterialTheme.typography.titleSmall, color = Color.White)
        Text(stringResource(d.name), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = Color.White)
        Text(dates(d), style = MaterialTheme.typography.bodyLarge, color = Color.White)
        Chip(whenText(d, today), Modifier.padding(top = Spacing.s), container = Color.White, content = Color(0xFF0B6B5C))
    }
}

@Composable
private fun DayRow(d: ImportantDay, today: LocalDate, onPay: () -> Unit, onLook: (Occasion) -> Unit) {
    val tone = d.kind.tone()
    Column(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = Spacing.m), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Row(Modifier.semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            // The leaf of a calendar; the date is read out from the line beside it.
            Column(
                Modifier.widthIn(min = 48.dp).clip(RoundedCornerShape(12.dp)).background(tone.container).padding(vertical = 6.dp, horizontal = 6.dp).clearAndSetSemantics {},
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                CappedFontScale(1.1f) {
                    Text(d.from.day.toString(), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = tone.tint, maxLines = 1)
                    Text(stringArrayResource(Res.array.web_months).getOrElse(d.from.month.ordinal) { "" }.take(3), style = MaterialTheme.typography.labelSmall, color = tone.tint, maxLines = 1)
                }
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(stringResource(d.name), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                Text(dates(d), style = MaterialTheme.typography.bodyMedium)
                Text("${d.kind.label()} · ${whenText(d, today)}", style = MaterialTheme.typography.bodySmall, color = Grey)
                d.note?.let { Text(stringResource(it), style = MaterialTheme.typography.bodySmall, color = Grey) }
            }
        }
        Occasions.of(d)?.let { look ->
            TextButton({ onLook(look) }, Modifier.align(Alignment.End).heightIn(min = 48.dp)) { Text(stringResource(Res.string.web_look_try), color = KestelWebColors.Main) }
        }
        if (d.kind == DayKind.TAX && d.isOn(today)) NavyButton(stringResource(Res.string.web_quick_payment), onClick = onPay, icon = WebIcons.Payment)
    }
}
