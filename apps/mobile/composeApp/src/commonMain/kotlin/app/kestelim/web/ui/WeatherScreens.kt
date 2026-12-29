package app.kestelim.web.ui

import kotlin.time.Duration.Companion.seconds
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.foundation.shape.CircleShape
import app.kestelim.web.source.CityMap
import androidx.compose.runtime.remember
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.DutyPharmacy
import app.kestelim.web.source.Pharmacies
import app.kestelim.web.source.EventDates
import app.kestelim.web.source.EventItem
import app.kestelim.web.source.ImportantDays
import app.kestelim.web.source.Market
import app.kestelim.web.source.PrayerTimes
import app.kestelim.web.source.Quake
import app.kestelim.web.source.Sky
import app.kestelim.web.source.Weather
import app.kestelim.web.source.WeatherHour
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.delay
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil
import kotlinx.datetime.isoDayNumber
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/* What matters today, on the home page; the weather; the emergency numbers (K-216). */

internal val Grey = Color(0xFF4A5560)
private val DaySky = listOf(Color(0xFF1F6FB2), Color(0xFF1A4F86))
private val NightSky = listOf(Color(0xFF27406E), Color(0xFF101E3A))

/** The time, moving on while the screen stays open. */
@Composable
internal fun rememberNow(clock: Clock): State<Long> = produceState(clock.now().toEpochMilliseconds(), clock) {
    while (true) {
        delay(30_000)
        value = clock.now().toEpochMilliseconds()
    }
}

private fun degrees(t: Double) = "${t.roundToInt()}°"

internal fun Sky.label(): StringResource = when (this) {
    Sky.SUN -> Res.string.web_sky_sun
    Sky.PART -> Res.string.web_sky_part
    Sky.CLOUD -> Res.string.web_sky_cloud
    Sky.FOG -> Res.string.web_sky_fog
    Sky.RAIN -> Res.string.web_sky_rain
    Sky.SLEET -> Res.string.web_sky_sleet
    Sky.SNOW -> Res.string.web_sky_snow
    Sky.STORM -> Res.string.web_sky_storm
}

// ---------- Ana sayfa: bugün ----------

/** The pharmacy on duty with the way to it (K-283), then the prayer time and the next event. The weather stands in the page's head (K-285). What could not be read is left out, never shown empty. */
@Composable
internal fun TodayStrip(
    weather: WebContentViewModel<Weather>, duty: WebContentViewModel<DutyList>, events: WebContentViewModel<List<EventItem>>,
    prayers: WebContentViewModel<PrayerTimes>, quakes: WebContentViewModel<List<Quake>>, clock: Clock, open: (String) -> Unit, modifier: Modifier = Modifier,
    /** Above the boxes only what is urgent: who is on duty, and an earthquake. The rest stands further down. */
    urgent: Boolean = true,
) {
    RetryOnReturn(weather)
    RetryOnReturn(duty)
    RetryOnReturn(events)
    RetryOnReturn(prayers)
    RetryOnReturn(quakes)
    if (urgent) {
        KeepFresh(duty, weather, prayers, quakes)
        val where = LocalWhereabouts.current
        LaunchedEffect(where) { where.arriveQuietly() }
        FollowMe(60.seconds)
    }
    val now by rememberNow(clock)
    val today = KestelTime.date(Instant.fromEpochMilliseconds(now))
    val dutyState = duty.state.collectAsStateWithLifecycle().value
    val onDuty = dutyToShow(dutyState.content?.pharmacies.orEmpty(), now)
    // The day's list comes out late in some mornings: the way to the pharmacies stays where it always is.
    val waiting = onDuty.isEmpty() && !dutyState.isLoading
    val event = events.state.collectAsStateWithLifecycle().value.content?.let { EventDates.coming(it, today).firstOrNull() }?.takeIf { today.daysUntil(it.second) <= 7 }
    val table = prayers.state.collectAsStateWithLifecycle().value.content
    // On a day of Ramadan the wait for iftar matters more than the time in between.
    val iftar = table?.iftar(now)
    val prayer = iftar?.let { PrayerTimes.SUNSET to it } ?: table?.next(now)
    // Only one that people around here will have felt.
    val quake = quakes.state.collectAsStateWithLifecycle().value.content?.firstOrNull { it.magnitude >= 4 && now - it.ms in 0..24 * 3_600_000L }
    if (if (urgent) onDuty.isEmpty() && !waiting && quake == null else event == null && prayer == null) return
    Column(modifier, verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        if (urgent && waiting) MenuCard(stringResource(Res.string.web_item_pharmacy), stringResource(Res.string.web_today_no_duty), WebIcons.Pharmacy, Tone.RED, { open(Routes.PHARMACIES) })
        if (urgent) onDuty.firstOrNull()?.let { p -> DutyCard(p, onDuty.size - 1, now) { open(Routes.PHARMACIES) } }
        val prayerLine = prayer?.let { (i, at) -> stringResource(Res.string.web_prayer_next, prayerName(i, iftar != null), KestelTime.hhmm(Instant.fromEpochMilliseconds(at)), span(at - now)) }
        val lines = listOfNotNull<@Composable () -> Unit>(
            quake?.takeIf { urgent }?.let { q -> { TodayLine(WebIcons.Quake, Tone.RED, stringResource(Res.string.web_today_quake, ago(now - q.ms), q.distanceKm.toString()), "${magnitude(q.magnitude)} · ${q.place}") { open(Routes.QUAKES) } } },
            prayerLine?.takeIf { !urgent }?.let { text -> { TodayLine(WebIcons.Mosque, Tone.GREEN, stringResource(Res.string.web_prayers), text) { open(Routes.PRAYERS) } } },
            event?.takeIf { !urgent }?.let { (e, date) -> { EventLine(e, date, today) } },
        )
        if (lines.isNotEmpty()) RowGroup(lines) { it() }
    }
}

/**
 * In one card (K-268): the street market, on its day and the day before (K-230), and an important day less than a week away
 * (K-246). Under the quick boxes: above them they pushed them off a small phone's screen.
 */
@Composable
internal fun ComingDays(markets: WebContentViewModel<List<Market>>, clock: Clock, onMarkets: () -> Unit, onDays: () -> Unit) {
    RetryOnReturn(markets)
    val now by rememberNow(clock)
    val today = KestelTime.date(Instant.fromEpochMilliseconds(now))
    val weekday = today.dayOfWeek.isoDayNumber
    val next = nextMarkets(markets.state.collectAsStateWithLifecycle().value.content.orEmpty(), weekday).takeIf { l -> l.isNotEmpty() && l.first().daysFrom(weekday) <= 1 }
    val lines = listOfNotNull<@Composable () -> Unit>(
        next?.let { l -> { TodayLine(WebIcons.Market, Tone.GREEN, stringResource(Res.string.web_market_line, marketDay(l.first(), weekday)), l.joinToString(" · ") { it.name }, onMarkets) } },
        ImportantDays.soon(today)?.let { d -> { TodayLine(WebIcons.Calendar, Tone.AMBER, whenText(d, today), stringResource(d.name), onDays) } },
    )
    if (lines.isNotEmpty()) RowGroup(lines) { it() }
}

/** Who is on duty, until when, in which neighbourhood; the arrow leads there without another page in between (K-283). */
@Composable
private fun DutyCard(p: DutyPharmacy, others: Int, now: Long, onClick: () -> Unit) {
    val uri = LocalUriHandler.current
    fun hour(ms: Long) = KestelTime.hhmm(Instant.fromEpochMilliseconds(ms))
    val open = p.isOnDuty(now)
    val way = stringResource(Res.string.web_today_directions, p.name)
    val hood = remember(p) { if (p.lat != null && p.lng != null) CityMap.hoodAt(CityMap.point(p.lat, p.lng))?.name else null }
    WebCard(onClick = onClick, padding = PaddingValues(start = 14.dp, end = Spacing.m, top = 13.dp, bottom = 13.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Box(Modifier.size(36.dp)) {
                ArtIcon(WebIcons.Pharmacy, 42.dp, Color(0xFFB3261E))
                if (open) Box(Modifier.align(Alignment.TopEnd).offset(3.dp, (-2).dp).size(13.dp).background(Color.White, CircleShape).padding(2.dp).background(Color(0xFF1E9E5A), CircleShape))
            }
            Column(Modifier.weight(1f)) {
                Text(Pharmacies.nameOf(p.name), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy, maxLines = 2, overflow = TextOverflow.Ellipsis)
                val time = if (open) p.endMs?.let { stringResource(Res.string.web_today_until, hour(it)) } else p.startMs?.let { stringResource(Res.string.web_today_from, hour(it)) }
                val place = listOfNotNull(hood, LocalWhereabouts.current.metresTo(p.lat, p.lng)?.let { far(it) }).joinToString(" · ").ifEmpty { null }
                val more = listOfNotNull(place, others.takeIf { it > 0 }?.let { stringResource(Res.string.web_today_more, it.toString()) })
                Text(
                    buildAnnotatedString {
                        if (time != null) withStyle(SpanStyle(fontWeight = FontWeight.SemiBold, color = if (open) Color(0xFF0B6B3A) else Color(0xFFB3261E))) { append(time) }
                        if (time != null && more.isNotEmpty()) append(" · ")
                        append(more.joinToString(" "))
                    },
                    style = MaterialTheme.typography.bodySmall, color = Grey, modifier = Modifier.padding(top = 3.dp),
                )
            }
            if (p.lat != null && p.lng != null || p.address.isNotBlank()) Surface(
                shape = RoundedCornerShape(15.dp), color = Color.White, contentColor = KestelWebColors.Main, border = BorderStroke(1.dp, Color(0xFFDCE3EB)), modifier = Modifier.size(48.dp),
                onClick = { runCatching { uri.openUri(if (p.lat != null && p.lng != null) ExternalLinks.directions(p.lat, p.lng, p.name) else ExternalLinks.mapSearch("${p.name}, ${p.address}")) } },
            ) { Box(contentAlignment = Alignment.Center) { ArtIcon(Art.Navigate, 36.dp, KestelWebColors.Main, Modifier.semantics { contentDescription = way }) } }
        }
    }
}

/** Those on duty now; by day, when none is, those of the coming night. */
internal fun dutyToShow(all: List<DutyPharmacy>, nowMs: Long): List<DutyPharmacy> {
    val open = all.filter { it.isOnDuty(nowMs) }
    if (open.isNotEmpty()) return open
    val next = all.filter { it.startMs != null && it.startMs > nowMs && it.startMs - nowMs < 24 * 3_600_000L }
    return next.filter { p -> p.startMs == next.minOf { it.startMs!! } }
}

@Composable
private fun EventLine(event: EventItem, date: LocalDate, today: LocalDate) {
    val actions = LocalWebActions.current
    val day = when (today.daysUntil(date)) {
        0 -> stringResource(Res.string.web_today)
        1 -> stringResource(Res.string.web_tomorrow)
        else -> dayName(date)
    }
    TodayLine(WebIcons.Event, Tone.AMBER, stringResource(Res.string.web_today_event, day), event.title) { actions.open(event.url, event.title, "${event.day} ${event.month}".trim()) }
}

@Composable
private fun TodayLine(icon: ImageVector, tone: Tone, label: String, text: String, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).heightIn(min = 62.dp).padding(horizontal = 14.dp, vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        IconBadge(icon, container = tone.container, tint = tone.tint)
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.labelMedium, color = Grey)
            Text(text, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
        Icon(WebIcons.Chevron, null, tint = Color(0xFF8796A6))
    }
}

/** "24 Aralık Perşembe" */
@Composable
internal fun dayName(date: LocalDate): String =
    "${date.day} ${stringArrayResource(Res.array.web_months).getOrElse(date.month.ordinal) { "" }} ${stringArrayResource(Res.array.web_weekdays).getOrElse(date.dayOfWeek.isoDayNumber - 1) { "" }}"

// ---------- Hava durumu ----------

@Composable
fun WeatherScreen(viewModel: WebContentViewModel<Weather>, clock: Clock, modifier: Modifier = Modifier) {
    val now by rememberNow(clock)
    val uri = LocalUriHandler.current
    CompositionLocalProvider(LocalSiteBanner provides Banner("$HISTORY/SIdf2eBe5sjnhen.webp")) {
        WebContent(viewModel, WEATHER_PAGE, modifier, title = stringResource(Res.string.web_weather)) { weather ->
            val current = weather.at(now)
            if (current == null) padded("old") { WebCard(onClick = null) { Text(stringResource(Res.string.web_weather_old), style = MaterialTheme.typography.bodyLarge) } }
            else {
                padded("now") { NowCard(current) }
                padded("hoursTitle") { SectionTitle(stringResource(Res.string.web_weather_hours)) }
                item(key = "hours") {
                    LazyRow(Modifier.sideScroll(), contentPadding = PaddingValues(horizontal = PageSide), horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        items(weather.next(now, 24), key = { it.ms }) { HourCard(it) }
                    }
                }
                padded("daysTitle") { SectionTitle(stringResource(Res.string.web_weather_days)) }
                padded("days") {
                    WebCard(onClick = null, padding = PaddingValues(horizontal = Spacing.l, vertical = Spacing.xs)) {
                        val days = weather.days(now)
                        days.forEachIndexed { i, d ->
                            Row(Modifier.fillMaxWidth().padding(vertical = 10.dp).semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                                d.sky?.let { SkyGlyph(it, night = false, Modifier.size(36.dp)) }
                                Column(Modifier.weight(1f)) {
                                    CappedFontScale(1.3f) { Text(dayName(d.date), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy) }
                                    d.sky?.let { Text(stringResource(it.label()), style = MaterialTheme.typography.bodySmall, color = Grey) }
                                }
                                Text(degrees(d.max), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                                Text(degrees(d.min), style = MaterialTheme.typography.bodyLarge, color = Grey, textAlign = TextAlign.End, modifier = Modifier.widthIn(min = 32.dp))
                            }
                            if (i < days.lastIndex) HorizontalDivider(color = Color(0xFFE6EBF0))
                        }
                    }
                }
            }
        }
    }
}

internal const val WEATHER_PAGE = "https://www.met.no/en"

@Composable
private fun NowCard(now: WeatherHour) {
    val sky = now.sky ?: return
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(if (now.night) NightSky else DaySky)).padding(Spacing.xl).semantics(mergeDescendants = true) {},
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(stringResource(Res.string.web_weather_place), style = MaterialTheme.typography.titleMedium, color = Color.White)
            Text(degrees(now.temp), style = MaterialTheme.typography.displayMedium, fontWeight = FontWeight.Bold, color = Color.White)
            Text(stringResource(sky.label()), style = MaterialTheme.typography.titleMedium, color = Color.White)
            Text(stringResource(Res.string.web_weather_wind, (now.windMs * 3.6).roundToInt().toString()), style = MaterialTheme.typography.bodyMedium, color = Color.White, modifier = Modifier.padding(top = Spacing.xs))
        }
        SkyGlyph(sky, now.night, Modifier.size(112.dp))
    }
}

@Composable
private fun HourCard(h: WeatherHour) {
    Column(
        Modifier.widthIn(min = 66.dp).clip(RoundedCornerShape(14.dp)).background(Color.White).padding(vertical = Spacing.m, horizontal = 6.dp).semantics(mergeDescendants = true) {},
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text(KestelTime.hhmm(Instant.fromEpochMilliseconds(h.ms)), style = MaterialTheme.typography.labelMedium, color = Grey)
        h.sky?.let { SkyGlyph(it, h.night, Modifier.size(34.dp)) }
        Text(degrees(h.temp), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
    }
}

/** The sky, drawn: sharp at every size and there without a network. */
@Composable
internal fun SkyGlyph(sky: Sky, night: Boolean, modifier: Modifier = Modifier) = Canvas(modifier) {
    when (sky) {
        Sky.SUN -> light(night, Offset(0.5f, 0.5f), 0.24f)
        Sky.PART -> { light(night, Offset(0.64f, 0.36f), 0.18f); cloud(0.06f) }
        Sky.CLOUD -> { cloud(-0.12f, Color(0xFF9FB3C8), 0.2f); cloud(0.06f) }
        Sky.FOG -> { cloud(-0.12f); listOf(0.74f, 0.86f).forEachIndexed { i, y -> line(0.18f + i * 0.08f, y, 0.82f - i * 0.08f, y, Color(0xFFAFC0D0)) } }
        Sky.RAIN -> { cloud(-0.12f); listOf(0.34f, 0.52f, 0.7f).forEach { line(it, 0.74f, it - 0.07f, 0.92f, Color(0xFF58B7F0)) } }
        Sky.SLEET -> { cloud(-0.12f); line(0.36f, 0.74f, 0.29f, 0.92f, Color(0xFF58B7F0)); flake(0.6f, 0.83f) }
        Sky.SNOW -> { cloud(-0.12f); flake(0.32f, 0.8f); flake(0.52f, 0.88f); flake(0.72f, 0.8f) }
        Sky.STORM -> {
            cloud(-0.12f, Color(0xFFB4C3D3))
            val w = size.minDimension
            drawPath(Path().apply { moveTo(0.54f * w, 0.58f * w); lineTo(0.38f * w, 0.8f * w); lineTo(0.5f * w, 0.8f * w); lineTo(0.44f * w, 0.98f * w); lineTo(0.64f * w, 0.73f * w); lineTo(0.52f * w, 0.73f * w); lineTo(0.6f * w, 0.58f * w); close() }, Color(0xFFFFC533))
        }
    }
}

private fun DrawScope.light(night: Boolean, at: Offset, radius: Float) {
    val w = size.minDimension
    val c = Offset(at.x * w, at.y * w)
    if (night) {
        val r = radius * 1.35f * w
        val moon = Path().apply { op(Path().apply { addOval(Rect(c, r)) }, Path().apply { addOval(Rect(c + Offset(r * 0.5f, -r * 0.3f), r * 0.85f)) }, PathOperation.Difference) }
        drawPath(moon, Color(0xFFFFE08A))
        return
    }
    val gold = Color(0xFFFFC533)
    drawCircle(gold, radius * w, c)
    for (i in 0 until 8) {
        val a = i * PI / 4
        val d = Offset(cos(a).toFloat(), sin(a).toFloat())
        drawLine(gold, c + d * (radius * 1.35f * w), c + d * (radius * 1.75f * w), strokeWidth = 0.055f * w, cap = StrokeCap.Round)
    }
}

/** [down] moves the cloud: up when something falls from it. */
private fun DrawScope.cloud(down: Float, color: Color = Color(0xFFDCE6F0), right: Float = 0f) {
    val w = size.minDimension
    val shift = Offset(right * w, 0f)
    val y = 0.64f + down
    drawCircle(color, 0.14f * w, Offset(0.26f * w, y * w) + shift)
    drawCircle(color, 0.2f * w, Offset(0.46f * w, (y - 0.09f) * w) + shift)
    drawCircle(color, 0.15f * w, Offset(0.66f * w, (y - 0.01f) * w) + shift)
    drawRect(color, Offset(0.26f * w, y * w) + shift, Size(0.4f * w, 0.14f * w))
}

private fun DrawScope.line(x1: Float, y1: Float, x2: Float, y2: Float, color: Color) {
    val w = size.minDimension
    drawLine(color, Offset(x1 * w, y1 * w), Offset(x2 * w, y2 * w), strokeWidth = 0.06f * w, cap = StrokeCap.Round)
}

private fun DrawScope.flake(x: Float, y: Float) = repeat(3) { i ->
    val a = i * PI / 3
    val dx = (cos(a) * 0.07).toFloat()
    val dy = (sin(a) * 0.07).toFloat()
    val w = size.minDimension
    drawLine(Color(0xFF8FD0F5), Offset((x - dx) * w, (y - dy) * w), Offset((x + dx) * w, (y + dy) * w), strokeWidth = 0.035f * w, cap = StrokeCap.Round)
}

// ---------- Acil ve arıza hatları ----------

private class Line(val number: String, val name: StringResource, val note: StringResource, val color: Color)

private val LINES = listOf(
    Line("112", Res.string.web_line_112, Res.string.web_line_112_note, Color(0xFFB3261E)),
    Line("186", Res.string.web_line_186, Res.string.web_line_186_note, Color(0xFF9A4B00)),
    Line("185", Res.string.web_line_185, Res.string.web_line_185_note, Color(0xFF1B6090)),
    Line("187", Res.string.web_line_187, Res.string.web_line_187_note, Color(0xFF9A4B00)),
    Line("182", Res.string.web_line_182, Res.string.web_line_182_note, Color(0xFF0B6B5C)),
    Line("183", Res.string.web_line_183, Res.string.web_line_183_note, Color(0xFF0B6B5C)),
)

/** The country's short numbers, one touch away, also without a network. */
@Composable
fun EmergencyScreen(modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    val browser = LocalInAppBrowser.current
    fun call(number: String) = runCatching { uri.openUri(ExternalLinks.tel(number)) }
    LazyColumn(modifier.fillMaxWidth(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_emergency)) }
        LINES.forEach { l ->
            padded(l.number) {
                val name = stringResource(l.name)
                WebCard(onClick = { call(l.number) }, padding = PaddingValues(14.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Box(Modifier.widthIn(min = 76.dp).clip(RoundedCornerShape(12.dp)).background(l.color).padding(vertical = 10.dp, horizontal = 8.dp), contentAlignment = Alignment.Center) {
                            Text(l.number, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = Color.White)
                        }
                        Column(Modifier.weight(1f)) {
                            Text(name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                            Text(stringResource(l.note), style = MaterialTheme.typography.bodyMedium, color = Grey)
                        }
                        Icon(WebIcons.Call, stringResource(Res.string.web_call), tint = l.color)
                    }
                }
            }
        }
        padded("hall") { NavyButton(stringResource(Res.string.web_line_hall, KestelContact.PHONE), onClick = { call(KestelContact.PHONE) }, icon = WebIcons.Support, oneLine = true) }
        padded("funeral") {
            val actions = LocalWebActions.current
            val title = stringResource(Res.string.web_funeral)
            RowGroup(listOf(ExternalSites.FUNERAL)) { url -> MenuRow(title, WebIcons.Document, external = false, onClick = { actions.open(url, title, null) }) }
        }
        padded("cutsTitle") { SectionTitle(stringResource(Res.string.web_cuts)) }
        padded("cuts") {
            RowGroup(listOf(Triple(Res.string.web_cuts_water, WebIcons.Water, ExternalSites.WATER), Triple(Res.string.web_cuts_power, WebIcons.Bolt, ExternalSites.POWER))) { (title, icon, url) ->
                MenuRow(stringResource(title), icon, external = true, onClick = { browser.open(url) })
            }
        }
    }
}
