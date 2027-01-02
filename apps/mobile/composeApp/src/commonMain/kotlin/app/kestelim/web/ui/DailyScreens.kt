package app.kestelim.web.ui

import app.kestelim.core.time.KestelTime
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.web.source.Pharmacies
import kotlin.time.Duration.Companion.seconds
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Icon
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import app.kestelim.web.source.SportsBranch
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.DutyPharmacy
import app.kestelim.web.source.SportsCentre
import app.kestelim.web.source.SportsPages
import kotlin.time.Clock
import kotlin.time.Instant


// ---------- Nöbetçi eczaneler (K-210) ----------

/** The pharmacies on duty, shown in the app. A duty that has ended is never shown, also from an old copy. */
@Composable
fun PharmaciesScreen(viewModel: WebContentViewModel<DutyList>, ahead: WebContentViewModel<List<DutyPharmacy>>, clock: Clock, modifier: Modifier = Modifier, onAll: () -> Unit = {}) {
    val uri = LocalUriHandler.current
    val browser = LocalInAppBrowser.current
    // The screen may stay open past the start or the end of a duty.
    val now by rememberNow(clock)
    KeepFresh(viewModel)
    val coming by ahead.state.collectAsStateWithLifecycle()
    val where = LocalWhereabouts.current
    LaunchedEffect(where) { where.arrive() }
    FollowMe(20.seconds)
    WebContent(viewModel, ExternalSites.PHARMACIES, modifier, title = stringResource(Res.string.web_item_pharmacy)) { list ->
        val open = list.pharmacies.filter { it.isOnDuty(now) }
        val later = list.pharmacies.filter { !it.isOnDuty(now) && !it.isOver(now) && (it.endMs != null || isRecent(list, now)) }.sortedBy { it.startMs }
        if (where.point == null) padded("where") { WhereLine(where) }
        if (open.isNotEmpty()) padded("now") { SectionTitle(stringResource(Res.string.web_duty_now)) }
        rows(open, key = { "now-${it.name}-${it.startMs}" }) { PharmacyCard(it, onDuty = true) }
        if (open.isEmpty()) padded("none") {
            WebCard(onClick = null) {
                Text(
                    stringResource(if (!list.published) Res.string.web_duty_pending else if (later.isEmpty()) Res.string.web_duty_none else Res.string.web_duty_none_now),
                    style = MaterialTheme.typography.bodyLarge,
                )
            }
        }
        if (later.isNotEmpty()) padded("next") { SectionTitle(stringResource(Res.string.web_duty_later)) }
        rows(later, key = { "later-${it.name}-${it.startMs}" }) { PharmacyCard(it, onDuty = false) }
        val days = coming.content.orEmpty().filter { d -> d.startMs != null && d.startMs > now && later.none { it.startMs == d.startMs && Pharmacies.same(it.name, d.name) } }
        if (days.isNotEmpty()) {
            padded("ahead") { SectionTitle(stringResource(Res.string.web_duty_ahead)) }
            rows(days, key = { "ahead-${it.name}-${it.startMs}" }) { ComingDuty(it) }
            padded("aheadEnd") {
                Text(stringResource(Res.string.web_duty_ahead_end, dayName(KestelTime.date(Instant.fromEpochMilliseconds(days.maxOf { it.startMs!! })))), style = MaterialTheme.typography.bodyMedium, color = Grey)
            }
        }
        padded("advice") {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                Text(stringResource(Res.string.web_duty_advice), style = MaterialTheme.typography.bodyMedium)
                // The state's own list is of use only when this one has nothing to show. Where the data comes from stands on "Uygulama Hakkında".
                if (open.isEmpty() && later.isEmpty()) {
                    NavyButton(stringResource(Res.string.web_duty_all), onClick = onAll, icon = WebIcons.Call)
                    NavyButton(stringResource(Res.string.web_duty_state), onClick = { browser.open(ExternalSites.PHARMACIES_STATE) }, icon = WebIcons.OpenInNew)
                    NavyButton(stringResource(Res.string.web_duty_nearby), onClick = { runCatching { uri.openUri(ExternalLinks.mapSearch("nöbetçi eczane Kestel Bursa")) } }, icon = WebIcons.Place, container = KestelWebColors.Teal)
                }
            }
        }
    }
}

/** Without exact hours only a list read in the last half day says anything about today. */
private fun isRecent(list: DutyList, now: Long) = list.fetchedAtMs != null && now - list.fetchedAtMs < 12 * 3_600_000L

/** A duty of one of the coming days (K-295): the day first, for it is what one looks for. */
@Composable
private fun ComingDuty(p: DutyPharmacy) {
    val uri = LocalUriHandler.current
    WebCard(onClick = null, modifier = Modifier.pageSide()) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Column {
                Text(dayName(KestelTime.date(Instant.fromEpochMilliseconds(p.startMs!!))), style = MaterialTheme.typography.titleSmall, color = Color(0xFFB3261E))
                Text(Pharmacies.nameOf(p.name), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.padding(top = 2.dp))
                if (p.endMs != null) Text(stringResource(Res.string.web_duty_hours, at(p.startMs), at(p.endMs)), style = MaterialTheme.typography.bodyMedium, color = Grey)
                if (p.address.isNotBlank()) Text(p.address, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = Spacing.s))
                LocalWhereabouts.current.metresTo(p.lat, p.lng)?.let { Text(awayText(it), style = MaterialTheme.typography.titleSmall, color = Color(0xFFB3261E)) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                if (p.phone != null) NavyButton(stringResource(Res.string.web_call), onClick = { runCatching { uri.openUri(ExternalLinks.tel(p.phone)) } }, modifier = Modifier.weight(1f), icon = WebIcons.Call, oneLine = true)
                NavyButton(
                    stringResource(Res.string.web_directions),
                    onClick = { runCatching { uri.openUri(if (p.lat != null && p.lng != null) ExternalLinks.directions(p.lat, p.lng, p.name) else ExternalLinks.mapSearch("${p.name}, ${p.address}")) } },
                    modifier = Modifier.weight(1f), icon = WebIcons.Directions, container = Color(0xFF0B6B5C), oneLine = true,
                )
            }
        }
    }
}

@Composable
private fun PharmacyCard(p: DutyPharmacy, onDuty: Boolean) {
    WebCard(onClick = null, modifier = Modifier.pageSide()) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            PharmacyFront(p.name, open = onDuty, Modifier.fillMaxWidth().height(158.dp).clip(RoundedCornerShape(12.dp)))
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                IconBadge(WebIcons.Pharmacy, size = 52.dp, container = if (onDuty) Color(0xFFFBE4E2) else KestelWebColors.Tint, tint = if (onDuty) Color(0xFFB3261E) else KestelWebColors.Main)
                Column(Modifier.weight(1f)) {
                    Text(Pharmacies.nameOf(p.name), style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
                    Text(
                        if (p.startMs != null && p.endMs != null) stringResource(Res.string.web_duty_hours, at(p.startMs), at(p.endMs)) else stringResource(Res.string.web_duty_unknown),
                        style = MaterialTheme.typography.bodyMedium, color = Grey,
                    )
                }
            }
            if (p.address.isNotBlank()) Text(p.address, style = MaterialTheme.typography.bodyMedium)
            LocalWhereabouts.current.metresTo(p.lat, p.lng)?.let { Text(awayText(it), style = MaterialTheme.typography.titleSmall, color = Color(0xFFB3261E)) }
            CallAndGo(p.phone, p.name, p.address, p.lat, p.lng)
        }
    }
}

private fun at(ms: Long) = savedAtText(Instant.fromEpochMilliseconds(ms)).let { it.take(5) + it.drop(10) }

/** Leads to the place on the app's own map. */
@Composable
internal fun MapButton(link: String) {
    val actions = LocalWebActions.current
    NavyButton(stringResource(Res.string.web_show_on_map), onClick = { actions.map(link) }, icon = WebIcons.Map, container = Color(0xFF3A5B7E))
}

/** Call, and directions: to the point when it is known, else by address. */
@Composable
internal fun CallAndGo(phone: String?, name: String, address: String?, lat: Double? = null, lng: Double? = null) {
    val uri = LocalUriHandler.current
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        if (phone != null) NavyButton(stringResource(Res.string.web_call) + ": " + readable(phone), onClick = { runCatching { uri.openUri(ExternalLinks.tel(phone)) } }, icon = WebIcons.Call, oneLine = true)
        if (lat != null && lng != null || !address.isNullOrBlank()) {
            NavyButton(
                stringResource(Res.string.web_directions),
                onClick = { runCatching { uri.openUri(if (lat != null && lng != null) ExternalLinks.directions(lat, lng, name) else ExternalLinks.mapSearch("$name, $address")) } },
                icon = WebIcons.Directions, container = Color(0xFF0B6B5C),
            )
        }
        if (lat != null && lng != null) MapButton(MapLink.point(lat, lng, name))
    }
}

/** "+902243721001" as "0224 372 10 01"; anything else as written. */
internal fun readable(phone: String): String {
    val d = phone.filter(Char::isDigit).takeLast(10)
    return if (d.length == 10) "0${d.take(3)} ${d.substring(3, 6)} ${d.substring(6, 8)} ${d.drop(8)}" else phone
}

/** What is taught at a centre; opens to say what each is good for (K-242). */
@Composable
private fun Branches(branches: List<SportsBranch>) {
    var open by rememberSaveable { mutableStateOf(false) }
    val state = stringResource(if (open) Res.string.web_expanded else Res.string.web_collapsed)
    Column(Modifier.animateContentSize(), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickable(role = Role.Button) { open = !open }.semantics(mergeDescendants = true) { stateDescription = state }.heightIn(min = 48.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("${stringResource(Res.string.web_sports_branches)} (${branches.size})", style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.weight(1f))
            Icon(WebIcons.ExpandMore, null, tint = KestelWebColors.Main, modifier = Modifier.rotate(if (open) 180f else 0f))
        }
        if (open) branches.forEach { b ->
            Column {
                Text(b.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Teal)
                Text(b.about, style = MaterialTheme.typography.bodyMedium)
            }
        } else FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { branches.forEach { Chip(it.name) } }
    }
}

// ---------- Randevu ve rezervasyon (K-211) ----------

/** Everything the municipality takes bookings for, in one place. Its own pages do the booking. */
@Composable
fun BookingsScreen(openHalls: () -> Unit, openSports: () -> Unit, modifier: Modifier = Modifier) {
    val browser = LocalInAppBrowser.current
    val uri = LocalUriHandler.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_bookings)) }
        padded("desk") {
            PromoCard(stringResource(Res.string.web_library_desk), stringResource(Res.string.web_library_desk_sub), WebIcons.Library, onClick = { browser.open(ExternalSites.LIBRARY_BOOKING) })
        }
        padded("hall") {
            PromoCard(stringResource(Res.string.web_quick_hall), stringResource(Res.string.web_bookings_hall_sub), WebIcons.Calendar, onClick = openHalls, colors = listOf(Color(0xFF6B3410), Color(0xFF9A5A1E)), external = false)
        }
        padded("sports") {
            PromoCard(stringResource(Res.string.web_sports), stringResource(Res.string.web_sports_sub), WebIcons.Ticket, onClick = openSports, colors = listOf(Color(0xFF0B6B5C), Color(0xFF1A3F6A)), external = false)
        }
        padded("forms") { SectionTitle(stringResource(Res.string.web_bookings_forms), Modifier.padding(top = Spacing.s)) }
        padded("rows") {
            RowGroup(FORMS) { (title, icon, url) -> MenuRow(stringResource(title), icon, external = true, onClick = { browser.open(url) }) }
        }
        padded("note") { Text(stringResource(Res.string.web_bookings_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
        padded("tennis") {
            WebCard(onClick = null) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    Text(stringResource(Res.string.web_tennis), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                    Text(stringResource(Res.string.web_tennis_note), style = MaterialTheme.typography.bodyMedium)
                    NavyButton(stringResource(Res.string.web_tennis_call), onClick = { runCatching { uri.openUri(ExternalLinks.tel(KestelContact.PHONE)) } }, icon = WebIcons.Call)
                }
            }
        }
    }
}

private val FORMS = listOf(
    Triple(Res.string.web_item_hall, Art.Hall, ExternalSites.HALL),
    Triple(Res.string.web_form_inspector, WebIcons.Checklist, ExternalSites.INSPECTOR_VISIT),
    Triple(Res.string.web_form_completion, WebIcons.Verified, ExternalSites.COMPLETION_VISIT),
    Triple(Res.string.web_form_appraisal, WebIcons.Trend, ExternalSites.APPRAISAL),
    Triple(Res.string.web_form_house_number, WebIcons.Signpost, ExternalSites.HOUSE_NUMBER),
    Triple(Res.string.web_form_business, WebIcons.Work, ExternalSites.BUSINESS_LICENCE),
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SportsScreen(viewModel: WebContentViewModel<List<SportsCentre>>, modifier: Modifier = Modifier) {
    val browser = LocalInAppBrowser.current
    WebContent(viewModel, "${SportsPages.SITE}/", modifier, title = stringResource(Res.string.web_sports)) { centres ->
        padded("register") {
            WebCard(onClick = null) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    NavyButton(stringResource(Res.string.web_sports_register), onClick = { browser.open(SportsPages.REGISTER) }, icon = WebIcons.OpenInNew)
                    NavyButton(stringResource(Res.string.web_sports_buy), onClick = { browser.open(SportsPages.BUY) }, icon = WebIcons.Payment)
                    NavyButton(stringResource(Res.string.web_sports_member), onClick = { browser.open(SportsPages.MEMBER) }, icon = WebIcons.Person)
                    Text(stringResource(Res.string.web_sports_child), style = MaterialTheme.typography.bodySmall, color = Grey)
                }
            }
        }
        rows(centres, key = { it.name }) { c ->
            WebCard(onClick = null, modifier = Modifier.pageSide()) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Text(c.name, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
                    c.hours?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                    c.address?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Grey) }
                    if (c.branches.isNotEmpty()) Branches(c.branches) else if (c.services.isNotEmpty()) FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { c.services.forEach { Chip(it) } }
                    CallAndGo(c.phone, c.name, c.address)
                }
            }
        }
    }
}
