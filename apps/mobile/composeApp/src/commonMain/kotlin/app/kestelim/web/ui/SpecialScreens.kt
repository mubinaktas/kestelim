package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import app.kestelim.resources.web_mayor_open
import app.kestelim.resources.web_mayor_role
import androidx.compose.material3.Surface
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.Image
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.web_group_mayor
import app.kestelim.resources.web_hall_day
import app.kestelim.resources.web_hall_next
import app.kestelim.resources.web_hall_none
import app.kestelim.resources.web_hall_note
import app.kestelim.resources.web_hall_previous
import app.kestelim.resources.web_item_hall
import app.kestelim.resources.web_mayor_bio
import app.kestelim.resources.web_mayor_message
import app.kestelim.resources.web_mayor_photos
import app.kestelim.resources.web_mayor_videos
import app.kestelim.resources.web_months
import app.kestelim.resources.web_weekdays_short
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.Hall
import app.kestelim.web.source.HallBooking
import app.kestelim.web.source.HallCalendars
import app.kestelim.web.source.MayorProfile
import app.kestelim.web.source.OrgUnit
import app.kestelim.web.source.Photo
import app.kestelim.web.source.VideoItem
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/* Screens for the pages a script draws on the site (K-198): the mayor's panel, hall calendars, organisation chart, videos. */

// ---------- Başkan ----------

@Composable
fun MayorScreen(viewModel: WebContentViewModel<MayorProfile>, modifier: Modifier = Modifier, photosOnly: Boolean = false) {
    val browser = LocalInAppBrowser.current
    WebContent(viewModel, ExternalSites.SITE, modifier, title = stringResource(if (photosOnly) Res.string.web_mayor_photos else Res.string.web_group_mayor)) { mayor ->
        if (!photosOnly) {
            padded("card") { MayorCard(mayor) }
            padded("message") { NavyButton(stringResource(Res.string.web_mayor_message), onClick = { browser.open(ExternalSites.MAYOR_MESSAGE) }, icon = WebIcons.Mail) }
            padded("bio") {
                WebCard(onClick = null) {
                    SelectionContainer {
                        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                            Text(stringResource(Res.string.web_mayor_bio), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Main, modifier = Modifier.semantics { heading() })
                            mayor.paragraphs.forEach { Text(it, style = MaterialTheme.typography.bodyLarge, color = KestelWebColors.Text) }
                        }
                    }
                }
            }
            if (mayor.photos.isNotEmpty()) padded("photosTitle") { SectionTitle(stringResource(Res.string.web_mayor_photos)) }
        }
        photoGrid(mayor.photos)
        if (!photosOnly && mayor.videos.isNotEmpty()) {
            padded("videosTitle") { SectionTitle(stringResource(Res.string.web_mayor_videos)) }
            videoCards(mayor.videos)
        }
    }
}

/** Top of the Municipality tab: the mayor's photo, name and the two things people come for (K-218). */
@Composable
internal fun MayorBanner(mayor: MayorProfile?, onOpen: () -> Unit, onMessage: () -> Unit, modifier: Modifier = Modifier) {
    var failed by remember(mayor?.photoUrl) { mutableStateOf(false) }
    val shape = RoundedCornerShape(18.dp)
    Box(modifier.fillMaxWidth().softShadow(10.dp, shape).clip(shape).background(Brush.horizontalGradient(listOf(Color(0xFF14325A), Color(0xFF1B5E8C)))).clickable(role = Role.Button, onClick = onOpen)) {
        Row(Modifier.height(IntrinsicSize.Min), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f).heightIn(min = 168.dp).padding(start = Spacing.l, top = Spacing.l, bottom = Spacing.l), verticalArrangement = Arrangement.Center) {
                Text(mayor?.role ?: stringResource(Res.string.web_mayor_role), style = MaterialTheme.typography.labelMedium, color = Color(0xFFFFDDA6))
                if (mayor != null) Text(mayor.name, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = Color.White)
                Text(stringResource(Res.string.web_mayor_open), style = MaterialTheme.typography.bodyMedium, color = Color.White, modifier = Modifier.padding(top = 2.dp, bottom = Spacing.m))
                Surface(onClick = onMessage, shape = RoundedCornerShape(12.dp), color = Color.White, contentColor = KestelWebColors.Main) {
                    Row(Modifier.heightIn(min = 48.dp).padding(horizontal = Spacing.m), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        ArtIcon(WebIcons.Mail, 24.dp, KestelWebColors.Main)
                        CappedFontScale(1.2f) { Text(stringResource(Res.string.web_mayor_message), style = MaterialTheme.typography.labelLarge) }
                    }
                }
            }
            Box(Modifier.width(if (LocalDensity.current.fontScale > 1.3f) 104.dp else 142.dp).fillMaxHeight(), contentAlignment = Alignment.Center) {
                val photo = mayor?.photoUrl
                if (photo == null || failed) Image(Art.Person, null, Modifier.padding(Spacing.m).size(108.dp))
                else {
                    RemoteImage(photo, null, Modifier.matchParentSize(), contentScale = ContentScale.Crop, alignment = Alignment.TopCenter, onError = { failed = true })
                    // The photo melts into the card.
                    Box(Modifier.matchParentSize().background(Brush.horizontalGradient(0f to Color(0xFF194F7A), 0.32f to Color(0x00194F7A))))
                }
            }
        }
    }
}

@Composable
private fun MayorCard(mayor: MayorProfile) {
    var failed by remember(mayor.photoUrl) { mutableStateOf(false) }
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(15.dp))
            .background(Brush.linearGradient(listOf(KestelWebColors.Main, Color(0xFF0B6B5C)))).padding(Spacing.xl)
            .semantics(mergeDescendants = true) {},
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        Box(Modifier.size(168.dp).border(4.dp, Color.White, CircleShape).padding(4.dp).clip(CircleShape).background(KestelWebColors.Tint), contentAlignment = Alignment.Center) {
            Icon(WebIcons.Person, null, tint = Color(0xFF8AA3BD), modifier = Modifier.size(84.dp))
            if (mayor.photoUrl != null && !failed) {
                RemoteImage(
                    mayor.photoUrl, description = null, contentScale = ContentScale.Crop, alignment = Alignment.TopCenter,
                    onError = { failed = true }, modifier = Modifier.matchParentSize().background(Color(0xFFDCE8F1)),
                )
            }
        }
        Spacer(Modifier.height(Spacing.s))
        Text(mayor.name, style = MaterialTheme.typography.headlineSmall, color = Color.White, textAlign = TextAlign.Center)
        Text(mayor.role, style = MaterialTheme.typography.bodyLarge, color = Color.White, textAlign = TextAlign.Center)
    }
}

private const val PHOTO_COLUMNS = 3

/** Small versions in the grid; the full picture is read only when opened. */
private fun LazyListScope.photoGrid(photos: List<Photo>) {
    val full = photos.map { it.fullUrl }
    photos.indices.chunked(PHOTO_COLUMNS).forEachIndexed { r, row ->
        padded("photos$r") {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                row.forEach { i ->
                    EnlargeableImage(full, i, Modifier.weight(1f).aspectRatio(1f).clip(RoundedCornerShape(12.dp))) {
                        NewsPhoto(photos[i].thumbUrl, Modifier.fillMaxSize())
                    }
                }
                repeat(PHOTO_COLUMNS - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

// ---------- Videolar ----------

@Composable
fun VideosScreen(viewModel: WebContentViewModel<List<VideoItem>>, sourceUrl: String, title: String, modifier: Modifier = Modifier) =
    WebContent(viewModel, sourceUrl, modifier, title = title) { videoCards(it) }

// ---------- Organizasyon şeması ----------

@Composable
fun OrgChartScreen(viewModel: WebContentViewModel<OrgUnit>, title: String, modifier: Modifier = Modifier) =
    WebContent(viewModel, ExternalSites.ORG_CHART, modifier, title = title) { top ->
        padded("top") {
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(15.dp)).background(KestelWebColors.Main).padding(Spacing.l).semantics(mergeDescendants = true) {},
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(top.name, style = MaterialTheme.typography.titleLarge, color = Color.White, textAlign = TextAlign.Center)
                if (top.title.isNotBlank()) Text(top.title, style = MaterialTheme.typography.bodyMedium, color = Color.White, textAlign = TextAlign.Center)
            }
        }
        // First the units directly under the mayor, then every branch with units of its own.
        val (direct, branches) = top.children.partition { it.children.isEmpty() }
        if (direct.isNotEmpty()) padded("direct") { RowGroup(direct, inset = Spacing.l) { OrgRow(it) } }
        branches.forEachIndexed { b, branch ->
            padded("branch$b") { SectionTitle(branch.name) }
            branch.children.forEachIndexed { i, unit ->
                padded("branch$b-$i") {
                    if (unit.children.isEmpty()) WebCard(onClick = null, padding = PaddingValues(0.dp)) { OrgRow(unit) }
                    else FoldCard(listOf(unit.name, unit.title).filter { it.isNotBlank() }.joinToString("\n")) { OrgBranch(unit.children) }
                }
            }
        }
    }

@Composable
private fun OrgBranch(units: List<OrgUnit>, depth: Int = 0) {
    Column(Modifier.padding(start = Spacing.m * depth)) {
        units.forEach {
            OrgRow(it)
            if (it.children.isNotEmpty()) OrgBranch(it.children, depth + 1)
        }
    }
}

@Composable
private fun OrgRow(unit: OrgUnit) {
    Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}.padding(horizontal = Spacing.l, vertical = Spacing.m)) {
        Text(unit.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
        if (unit.title.isNotBlank()) Text(unit.title, style = MaterialTheme.typography.bodyMedium, color = Color(0xFF4A5560))
    }
}

// ---------- Salon rezervasyon takvimi ----------

/** How many months ahead the calendar can be turned, even when nothing is entered there yet. */
private const val MONTHS_AHEAD = 12

/**
 * The site's hall calendars. The app only says what is entered: a day without an entry is "no entry", never "free",
 * because the municipality may have promised it already.
 */
@Composable
fun HallCalendarScreen(viewModel: WebContentViewModel<HallCalendars>, today: LocalDate, title: String, modifier: Modifier = Modifier) {
    val browser = LocalInAppBrowser.current
    var hallIndex by rememberSaveable { mutableIntStateOf(0) }
    var month by rememberSaveable { mutableIntStateOf(0) }
    var day by rememberSaveable { mutableIntStateOf(0) }
    WebContent(viewModel, ExternalSites.HALL_BOOKING, modifier, title = title) { calendars ->
        val hall = calendars.halls.getOrElse(hallIndex) { calendars.halls.first() }
        val first = LocalDate(today.year, today.month, 1).plus(month, DateTimeUnit.MONTH)
        val inMonth = hall.bookings.filter { it.date.year == first.year && it.date.month == first.month }
        // Without a chosen day, what is still to come: a wedding of last week helps nobody.
        val shown = inMonth.filter { if (day == 0) it.date >= today else it.date.day == day }

        padded("halls") {
            HallPicker(calendars.halls, hall) { hallIndex = it; day = 0 }
        }
        padded("month") {
            MonthCard(
                first, today, inMonth, selected = day,
                onDay = { day = if (day == it) 0 else it },
                onPrevious = if (month > 0) ({ month--; day = 0 }) else null,
                onNext = if (month < MONTHS_AHEAD) ({ month++; day = 0 }) else null,
            )
        }
        padded("entries") {
            val names = stringArrayResource(Res.array.web_months)
            if (shown.isEmpty()) {
                WebCard(onClick = null) { Text(stringResource(Res.string.web_hall_none), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }) }
            } else {
                RowGroup(shown, inset = 82.dp) { BookingRow(it, names.getOrElse(it.date.month.ordinal) { "" }) }
            }
        }
        padded("note") { Text(stringResource(Res.string.web_hall_note), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560)) }
        padded("apply") { NavyButton(stringResource(Res.string.web_item_hall), onClick = { browser.open(ExternalSites.HALL) }, icon = WebIcons.OpenInNew) }
        val contacts = calendars.contacts.filter { it.phone != null }
        if (contacts.isNotEmpty()) padded("contacts") {
            RowGroup(contacts, inset = Spacing.l) { c ->
                Row(Modifier.fillMaxWidth().padding(Spacing.l), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Column(Modifier.weight(1f)) {
                        Text(c.title, style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560))
                        c.name?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                        FitLine(readable(c.phone.orEmpty()), MaterialTheme.typography.titleMedium, KestelWebColors.Navy)
                    }
                    CallButton(c.phone.orEmpty())
                }
            }
        }
    }
}

@Composable
private fun HallPicker(halls: List<Hall>, selected: Hall, onSelect: (Int) -> Unit) {
    Row(
        Modifier.fillMaxWidth().background(KestelWebColors.Tint, RoundedCornerShape(15.dp)).padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        halls.forEachIndexed { i, hall ->
            val on = hall == selected
            Box(
                Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).background(if (on) KestelWebColors.Main else Color.Transparent)
                    .clickable(role = Role.Tab) { onSelect(i) }.semantics { this.selected = on }.heightIn(min = 48.dp).padding(Spacing.s),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    hall.name.removeSuffix(" Takvimi"),
                    style = MaterialTheme.typography.labelLarge, color = if (on) Color.White else KestelWebColors.Main, textAlign = TextAlign.Center,
                )
            }
        }
    }
}

@Composable
private fun MonthCard(
    first: LocalDate,
    today: LocalDate,
    bookings: List<HallBooking>,
    selected: Int,
    onDay: (Int) -> Unit,
    onPrevious: (() -> Unit)?,
    onNext: (() -> Unit)?,
) {
    val months = stringArrayResource(Res.array.web_months)
    val weekdays = stringArrayResource(Res.array.web_weekdays_short)
    val monthName = months.getOrElse(first.month.ordinal) { "" }
    val perDay = bookings.groupingBy { it.date.day }.eachCount()
    val days = first.plus(1, DateTimeUnit.MONTH).minus(1, DateTimeUnit.DAY).day
    val lead = first.dayOfWeek.isoDayNumber - 1
    WebCard(onClick = null, padding = PaddingValues(horizontal = 4.dp, vertical = Spacing.s)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            MonthArrow(stringResource(Res.string.web_hall_previous), 180f, onPrevious)
            Text(
                "$monthName ${first.year}",
                style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Main, textAlign = TextAlign.Center,
                modifier = Modifier.weight(1f).semantics { heading(); liveRegion = LiveRegionMode.Polite },
            )
            MonthArrow(stringResource(Res.string.web_hall_next), 0f, onNext)
        }
        // A seventh of a phone's width holds two digits, not two digits at double size.
        CappedFontScale(1.3f) {
            Row(Modifier.clearAndSetSemantics {}) {
                weekdays.forEach { Text(it, style = MaterialTheme.typography.labelMedium, color = Color(0xFF56616C), textAlign = TextAlign.Center, modifier = Modifier.weight(1f).padding(vertical = Spacing.xs)) }
            }
            (0 until lead + days).chunked(7).forEach { week ->
                Row(Modifier.fillMaxWidth()) {
                    week.forEach { cell ->
                        val number = cell - lead + 1
                        if (number < 1) Spacer(Modifier.weight(1f))
                        else DayCell(number, monthName, perDay[number] ?: 0, isToday = first.plus(number - 1, DateTimeUnit.DAY) == today, isSelected = number == selected, onDay, Modifier.weight(1f))
                    }
                    if (week.size < 7) Spacer(Modifier.weight((7 - week.size).toFloat()))
                }
            }
        }
    }
}

@Composable
private fun MonthArrow(label: String, turn: Float, onClick: (() -> Unit)?) {
    IconButton(onClick = { onClick?.invoke() }, enabled = onClick != null, modifier = Modifier.size(48.dp)) {
        Icon(WebIcons.Chevron, label, tint = if (onClick != null) KestelWebColors.Main else Color(0xFFB4C0CC), modifier = Modifier.rotate(turn))
    }
}

/** Only days with an entry can be pressed; their count is told by dots and, to a screen reader, in words. */
@Composable
private fun DayCell(number: Int, monthName: String, count: Int, isToday: Boolean, isSelected: Boolean, onDay: (Int) -> Unit, modifier: Modifier) {
    val spoken = if (count > 0) stringResource(Res.string.web_hall_day, "$number $monthName", "$count") else "$number $monthName"
    val container = when {
        isSelected -> KestelWebColors.Main
        count > 0 -> Color(0xFFD5E4F1)
        else -> Color.Transparent
    }
    val content = if (isSelected) Color.White else if (count > 0) KestelWebColors.Navy else KestelWebColors.Text
    Box(
        modifier.height(48.dp)
            .then(if (count > 0) Modifier.clickable(role = Role.Button) { onDay(number) } else Modifier)
            .semantics(mergeDescendants = true) { contentDescription = spoken; if (count > 0) selected = isSelected },
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier.size(42.dp).background(container, CircleShape).then(if (isToday) Modifier.border(2.dp, KestelWebColors.Main, CircleShape) else Modifier).clearAndSetSemantics {},
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
        ) {
            Text("$number", style = MaterialTheme.typography.bodyMedium, fontWeight = if (count > 0) FontWeight.Bold else null, color = content)
            if (count > 0) Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                repeat(count.coerceAtMost(3)) { Box(Modifier.size(5.dp).background(content, CircleShape)) }
            }
        }
    }
}

@Composable
private fun BookingRow(booking: HallBooking, monthName: String) {
    Row(
        Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}.padding(horizontal = Spacing.l, vertical = Spacing.m),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        IconBadge(WebIcons.Calendar, size = 50.dp)
        Column(Modifier.weight(1f)) {
            Text("${booking.date.day} $monthName ${booking.date.year}", style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            Text("${booking.kind} · ${booking.from}\u00A0–\u00A0${booking.to}", style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Text)
        }
    }
}
