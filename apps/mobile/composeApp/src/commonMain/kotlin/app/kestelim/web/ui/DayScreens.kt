package app.kestelim.web.ui

import app.kestelim.resources.web_mosque_aglasan
import app.kestelim.resources.web_mosque_baba_sultan
import app.kestelim.resources.web_mosque_vani
import app.kestelim.resources.web_mosques
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.foundation.clickable
import androidx.compose.material3.Icon
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.PrayerDay
import app.kestelim.web.source.PrayerPage
import app.kestelim.web.source.PrayerTimes
import app.kestelim.web.source.Quake
import app.kestelim.web.source.QuakeSource
import kotlin.math.roundToInt
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.daysUntil
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/* Prayer times and earthquakes (K-217). */

@Composable
internal fun prayerName(i: Int, fasting: Boolean = false): String =
    if (fasting && i == PrayerTimes.SUNSET) stringResource(Res.string.web_iftar) else stringArrayResource(Res.array.web_prayer_names).getOrElse(i) { "" }

/** "2 sa 10 dk"; a started minute counts, so the last one is never "0". */
@Composable
internal fun span(ms: Long): String {
    val minutes = ((ms + 59_999) / 60_000).coerceAtLeast(1)
    return if (minutes < 60) stringResource(Res.string.web_span_min, minutes.toString()) else stringResource(Res.string.web_span_hour, (minutes / 60).toString(), (minutes % 60).toString())
}

@Composable
internal fun ago(ms: Long): String = stringResource(Res.string.web_ago, span(ms))

internal fun magnitude(m: Double): String = (m * 10).roundToInt().let { "${it / 10},${it % 10}" }

@Composable
fun PrayerScreen(viewModel: WebContentViewModel<PrayerTimes>, clock: Clock, modifier: Modifier = Modifier) {
    val now by rememberNow(clock)
    val uri = LocalUriHandler.current
    var fasting by rememberSaveable { mutableStateOf<Boolean?>(null) }
    var opened by rememberSaveable { mutableStateOf<String?>(null) }
    CompositionLocalProvider(LocalSiteBanner provides Banner(ExternalSites.VANI_MOSQUE_PHOTO, tall = true)) {
        WebContent(viewModel, PrayerPage.URL, modifier, title = stringResource(Res.string.web_prayers)) { table ->
            val date = KestelTime.date(Instant.fromEpochMilliseconds(now))
            val today = table.on(date)
            val next = table.next(now)
            val ramadan = table.ramadan(date)
            // In Ramadan the timetable is what people come for; before it, the coming days are.
            val imsakiye = ramadan.isNotEmpty() && (fasting ?: (today?.fasting == true))
            if (today != null) {
                if (next != null) padded("next") {
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(listOf(Color(0xFF0B6B5C), Color(0xFF1A3F6A)))).padding(Spacing.xl).semantics(mergeDescendants = true) {},
                        verticalArrangement = Arrangement.spacedBy(2.dp),
                    ) {
                        Text(dayName(date), style = MaterialTheme.typography.titleSmall, color = Color.White)
                        Text(today.hijri, style = MaterialTheme.typography.bodyMedium, color = Color.White)
                        Text("${prayerName(next.first, today.fasting)} ${KestelTime.hhmm(Instant.fromEpochMilliseconds(next.second))}", style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Bold, color = Color.White, modifier = Modifier.padding(top = Spacing.m))
                        Text(stringResource(Res.string.web_prayer_left, span(next.second - now)), style = MaterialTheme.typography.titleMedium, color = Color.White)
                        // While the next time is Akşam itself, the line above already counts to it.
                        table.iftar(now)?.takeIf { next.first != PrayerTimes.SUNSET }?.let {
                            Text(stringResource(Res.string.web_iftar_left, today.times[PrayerTimes.SUNSET], span(it - now)), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.White, modifier = Modifier.padding(top = Spacing.s))
                        }
                    }
                }
                padded("today") {
                    WebCard(onClick = null, padding = PaddingValues(Spacing.s)) {
                        // After Yatsı the next time is tomorrow's: none of today's is marked.
                        val marked = next?.takeIf { KestelTime.date(Instant.fromEpochMilliseconds(it.second)) == date }?.first
                        today.times.forEachIndexed { i, t ->
                            val on = i == marked
                            Row(
                                Modifier.fillMaxWidth().background(if (on) Color(0xFFDDF1EC) else Color.Transparent, RoundedCornerShape(10.dp)).padding(horizontal = 14.dp, vertical = Spacing.m).semantics(mergeDescendants = true) {},
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(prayerName(i), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                                Text(t, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy)
                            }
                        }
                    }
                }
            }
            padded("mosques") { SectionTitle(stringResource(Res.string.web_mosques)) }
            item(key = "mosquePhotos") { Mosques() }
            val later = table.days.filter { it.date > date }.take(30)
            if (ramadan.isNotEmpty()) padded("which") {
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    FilterChip(modifier = Modifier.heightIn(min = 48.dp), selected = !imsakiye, onClick = { fasting = false }, label = { Text(stringResource(Res.string.web_weather_days)) })
                    FilterChip(modifier = Modifier.heightIn(min = 48.dp), selected = imsakiye, onClick = { fasting = true }, label = { Text(stringResource(Res.string.web_imsakiye)) })
                }
            } else if (later.isNotEmpty()) padded("laterTitle") { SectionTitle(stringResource(Res.string.web_weather_days)) }
            if (imsakiye) padded("imsakiye") {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    val left = date.daysUntil(ramadan.first().date)
                    Text(
                        if (left > 0) stringResource(Res.string.web_imsakiye_until, left.toString()) else stringResource(Res.string.web_imsakiye_about),
                        style = MaterialTheme.typography.bodyMedium, color = Grey,
                    )
                    WebCard(onClick = null, padding = PaddingValues(vertical = Spacing.xs)) {
                        ramadan.forEachIndexed { i, d ->
                            if (i > 0) HorizontalDivider(color = Color(0xFFE6EBF0))
                            val key = d.date.toString()
                            FastingRow(d, d.date == date, opened == key) { opened = if (opened == key) null else key }
                        }
                    }
                }
            }
            else rows(later, key = { it.date.toString() }) { d ->
                WebCard(onClick = null, modifier = Modifier.pageSide(), padding = PaddingValues(horizontal = 14.dp, vertical = Spacing.m)) {
                    Column(Modifier.semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        Text(dayName(d.date), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                        TileGrid(d.times.indices.toList()) { i, m ->
                            Column(m) {
                                Text(prayerName(i), style = MaterialTheme.typography.bodySmall, color = Grey)
                                Text(d.times[i], style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                            }
                        }
                    }
                }
            }
        }
    }
}

/** One day of the Ramadan timetable: İmsak and iftar; a tap shows all six times. */
@Composable
private fun FastingRow(d: PrayerDay, isToday: Boolean, open: Boolean, onClick: () -> Unit) {
    Column(
        Modifier.fillMaxWidth().background(if (isToday) Color(0xFFDDF1EC) else Color.Transparent)
            .clickable(onClickLabel = stringResource(if (open) Res.string.web_imsakiye_less else Res.string.web_imsakiye_more), onClick = onClick)
            .semantics(mergeDescendants = true) {}.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Column(Modifier.weight(1f)) {
                Text(dayName(d.date), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                Text(d.hijri, style = MaterialTheme.typography.bodySmall, color = Grey)
            }
            if (!open) listOf(0, PrayerTimes.SUNSET).forEach { i ->
                Column(Modifier.widthIn(min = 56.dp)) {
                    Text(prayerName(i, true), style = MaterialTheme.typography.bodySmall, color = Grey)
                    Text(d.times[i], style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy)
                }
            }
            Icon(WebIcons.ExpandMore, null, tint = Grey, modifier = Modifier.rotate(if (open) 180f else 0f))
        }
        if (open) TileGrid(d.times.indices.toList()) { i, m ->
            Column(m) {
                Text(prayerName(i, true), style = MaterialTheme.typography.bodySmall, color = Grey)
                Text(d.times[i], style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            }
        }
    }
}

/** Photos of Kestel's mosques; each opens the municipality's page about it (K-219). */
@Composable
private fun Mosques() {
    val actions = LocalWebActions.current
    val all = listOf(
        Triple(stringResource(Res.string.web_mosque_vani), ExternalSites.VANI_MOSQUE_PHOTO, ExternalSites.VANI_MOSQUE),
        Triple(stringResource(Res.string.web_mosque_baba_sultan), ExternalSites.BABA_SULTAN_MOSQUE_PHOTO, ExternalSites.BABA_SULTAN_MOSQUE),
        Triple(stringResource(Res.string.web_mosque_aglasan), ExternalSites.AGLASAN_MOSQUE_PHOTO, ExternalSites.AGLASAN_MOSQUE),
    )
    LazyRow(Modifier.sideScroll(), contentPadding = PaddingValues(horizontal = Spacing.l, vertical = Spacing.xs), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        items(all) { (name, photo, url) ->
            WebCard(onClick = { actions.open(url, name, null) }, modifier = Modifier.width(232.dp), padding = PaddingValues(Spacing.s)) {
                // The minarets stand at the top of the photos.
                NewsPhoto(photo, Modifier.fillMaxWidth().aspectRatio(1.5f).clip(RoundedCornerShape(11.dp)), Alignment.TopCenter)
                Text(name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, modifier = Modifier.padding(horizontal = Spacing.xs, vertical = Spacing.s))
            }
        }
    }
}

internal const val AFAD_PAGE = "https://deprem.afad.gov.tr/last-earthquakes.html"

@Composable
fun QuakesScreen(viewModel: WebContentViewModel<List<Quake>>, clock: Clock, openAssembly: () -> Unit, modifier: Modifier = Modifier) {
    val now by rememberNow(clock)
    val uri = LocalUriHandler.current
    var strong by rememberSaveable { mutableStateOf(false) }
    WebContent(viewModel, AFAD_PAGE, modifier, title = stringResource(Res.string.web_quakes)) { all ->
        // An old copy must not pass for the last days.
        val recent = all.filter { now - it.ms < (QuakeSource.DAYS + 1) * 24 * 3_600_000L }
        val shown = if (strong) recent.filter { it.magnitude >= 3 } else recent
        padded("about") { Text(stringResource(Res.string.web_quakes_about, QuakeSource.RADIUS_KM.toString(), QuakeSource.DAYS.toString()), style = MaterialTheme.typography.bodyMedium, color = Grey) }
        padded("filter") {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                FilterChip(modifier = Modifier.heightIn(min = 48.dp), selected = !strong, onClick = { strong = false }, label = { Text(stringResource(Res.string.web_quakes_all)) })
                FilterChip(modifier = Modifier.heightIn(min = 48.dp), selected = strong, onClick = { strong = true }, label = { Text(stringResource(Res.string.web_quakes_strong)) })
            }
        }
        if (shown.isEmpty()) padded("none") { WebCard(onClick = null) { Text(stringResource(Res.string.web_quakes_none), style = MaterialTheme.typography.bodyLarge) } }
        else padded("list") {
            WebCard(onClick = null, padding = PaddingValues(horizontal = 14.dp, vertical = Spacing.xs)) {
                shown.take(MAX).forEachIndexed { i, q ->
                    if (i > 0) HorizontalDivider(color = Color(0xFFE6EBF0))
                    QuakeRow(q, now)
                }
            }
        }
        padded("assembly") { NavyButton(stringResource(Res.string.web_item_afad), onClick = openAssembly, icon = WebIcons.Assembly) }
    }
}

private const val MAX = 60

@Composable
private fun QuakeRow(q: Quake, now: Long) {
    val color = when {
        q.magnitude >= 4 -> Color(0xFFB3261E)
        q.magnitude >= 3 -> Color(0xFF9A4B00)
        else -> Color(0xFF1B6090)
    }
    Row(Modifier.fillMaxWidth().padding(vertical = 10.dp).semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Box(Modifier.widthIn(min = 52.dp).clip(RoundedCornerShape(10.dp)).background(color).padding(horizontal = 6.dp, vertical = Spacing.s), contentAlignment = Alignment.Center) {
            Text(magnitude(q.magnitude), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.White)
        }
        Column(Modifier.weight(1f)) {
            Text(q.place, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            val at = Instant.fromEpochMilliseconds(q.ms)
            val time = if (now - q.ms in 0..24 * 3_600_000L) ago(now - q.ms) else KestelTime.ddmmyyyy(KestelTime.date(at)).take(5) + " " + KestelTime.hhmm(at)
            Text(stringResource(Res.string.web_quake_line, time, q.distanceKm.toString(), q.depthKm.roundToInt().toString()), style = MaterialTheme.typography.bodySmall, color = Grey)
        }
    }
}
