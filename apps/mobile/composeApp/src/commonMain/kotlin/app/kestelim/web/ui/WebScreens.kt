package app.kestelim.web.ui

import androidx.compose.ui.platform.LocalDensity
import kotlin.math.hypot
import kotlin.math.abs
import app.kestelim.web.source.OpenArea
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRowDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import app.kestelim.resources.web_item_events
import kotlinx.datetime.LocalDate
import app.kestelim.web.source.EventItem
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.web_assembly_more
import app.kestelim.resources.web_assembly_more_sub
import app.kestelim.resources.web_collapsed
import app.kestelim.resources.web_empty
import app.kestelim.resources.web_expanded
import app.kestelim.resources.web_faq_hint
import app.kestelim.resources.web_filter_assembly
import app.kestelim.resources.web_filter_mukhtars
import app.kestelim.resources.web_filter_phones
import app.kestelim.resources.web_load_more
import app.kestelim.resources.web_mukhtar_hood
import app.kestelim.resources.web_next_page
import app.kestelim.resources.web_search_none
import app.kestelim.resources.web_show_on_map
import app.kestelim.resources.web_tab_announcements
import app.kestelim.resources.web_tab_news
import app.kestelim.resources.web_tab_plans
import app.kestelim.resources.web_tab_tenders
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.FaqItem
import app.kestelim.web.source.LinkItem
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.SitePage
import app.kestelim.web.source.TableContent
import org.jetbrains.compose.resources.stringResource

object WebSources {
    const val SITE = "https://www.kestel.bel.tr"

    const val TENDERS = "$SITE/ihale-kategorileri"

    /** The news list has at least this many pages (docs/KESTEL-WEB-ANALIZ.md §2). */
    const val NEWS_PAGES = 16
}

// ---------- Haberler, duyurular, ihaleler, imar planları ----------

/** Order of the tabs on the news screen; also the argument of its route. */
enum class NewsTab { NEWS, EVENTS, ANNOUNCEMENTS, TENDERS, PLANS }

@Composable
fun NewsAndAnnouncementsScreen(
    news: WebContentViewModel<List<NewsItem>>,
    announcements: WebContentViewModel<List<LinkItem>>,
    tenders: WebContentViewModel<SitePage>,
    plans: WebContentViewModel<List<LinkItem>>,
    modifier: Modifier = Modifier,
    events: WebContentViewModel<List<EventItem>>,
    today: LocalDate,
    initial: NewsTab = NewsTab.NEWS,
    moreNews: (@Composable (page: Int) -> WebContentViewModel<List<NewsItem>>)? = null,
) {
    var tab by rememberSaveable { mutableIntStateOf(initial.ordinal) }
    val titles = listOf(
        stringResource(Res.string.web_tab_news),
        stringResource(Res.string.web_item_events),
        stringResource(Res.string.web_tab_announcements),
        stringResource(Res.string.web_tab_tenders),
        stringResource(Res.string.web_tab_plans),
    )
    Column(modifier.fillMaxSize()) {
        WebTabs(titles, tab, onSelect = { tab = it })
        when (NewsTab.entries[tab]) {
            NewsTab.NEWS -> NewsList(news, more = moreNews)
            NewsTab.EVENTS -> EventsScreen(events, today, tab = true)
            NewsTab.ANNOUNCEMENTS -> LinkList(announcements, "${WebSources.SITE}/duyurular", style = LinkStyle.ANNOUNCEMENT)
            NewsTab.TENDERS -> WebContent(tenders, WebSources.TENDERS) { sitePageBody(it) }
            NewsTab.PLANS -> LinkList(plans, "${WebSources.SITE}/imarplanlari", style = LinkStyle.PLAN, nextUrl = "${WebSources.SITE}/imarplanlari?page=2")
        }
    }
}

/** Tabs in the header's navy, right under it. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun WebTabs(titles: List<String>, selected: Int, onSelect: (Int) -> Unit) {
    PrimaryScrollableTabRow(
        selectedTabIndex = selected,
        modifier = Modifier.background(KestelWebColors.Main).sideInsets(),
        edgePadding = Spacing.s,
        containerColor = KestelWebColors.Main,
        contentColor = Color.White,
        indicator = {
            TabRowDefaults.PrimaryIndicator(
                Modifier.tabIndicatorOffset(selected, matchContentSize = true),
                width = Dp.Unspecified,
                height = 4.dp,
                color = Color.White,
            )
        },
        divider = {},
    ) {
        titles.forEachIndexed { i, t ->
            Tab(
                selected = selected == i,
                onClick = { onSelect(i) },
                unselectedContentColor = Color.White.copy(alpha = 0.82f),
                text = { Text(t, maxLines = 1, softWrap = false, style = MaterialTheme.typography.labelLarge) },
            )
        }
    }
}

/** News list; [more] supplies the site's further pages, each read only when the user asks for it. */
@Composable
fun NewsList(
    viewModel: WebContentViewModel<List<NewsItem>>,
    modifier: Modifier = Modifier,
    more: (@Composable (page: Int) -> WebContentViewModel<List<NewsItem>>)? = null,
) {
    val actions = LocalWebActions.current
    var pages by rememberSaveable { mutableIntStateOf(1) }
    val extra = if (more == null) emptyList() else (2..pages).map { more(it).state.collectAsStateWithLifecycle().value }
    val loading = extra.any { it.isLoading }
    WebContent(viewModel, "${WebSources.SITE}/haberler", modifier) { first ->
        // A new item moves the others to the next page, so the same item can be on two pages.
        val shown = (first + extra.flatMap { it.content.orEmpty() }).distinctBy { it.url }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_empty)) }
        rows(shown, key = { it.url }) { n ->
            NewsCard(
                n.title, n.summary, n.dateText, n.imageUrl,
                onClick = { actions.open(n.url, n.title, n.dateText) },
                modifier = Modifier.pageSide(),
                isNew = isNewItem(n.url),
            )
        }
        if (more != null && pages < WebSources.NEWS_PAGES) {
            padded("more") { NavyButton(stringResource(Res.string.web_load_more), onClick = { pages++ }, icon = WebIcons.ExpandMore, busy = loading) }
        }
    }
}

enum class LinkStyle { ROW, ANNOUNCEMENT, PLAN }

/** What a directorate does, as a picture; the plain building when its name says nothing we know. */
internal fun directorateIcon(title: String): ImageVector = DIRECTORATE_ICONS.firstOrNull { (words, _) -> words.any { SearchText.matches(title, it) } }?.second ?: WebIcons.Building

private val DIRECTORATE_ICONS = listOf(
    listOf("afet") to WebIcons.Emergency, listOf("bilgi işlem") to WebIcons.Apps, listOf("destek") to WebIcons.Handshake,
    listOf("emlak", "gecekondu", "kentsel") to WebIcons.City, listOf("fen işleri", "yapı kontrol") to WebIcons.Construction, listOf("gelirler", "mali", "strateji") to WebIcons.Payment,
    listOf("hukuk") to WebIcons.Gavel, listOf("imar", "plan") to WebIcons.Map, listOf("insan kaynak") to WebIcons.Badge, listOf("kültür", "sosyal") to WebIcons.Event,
    listOf("park", "iklim", "çevre", "kırsal", "tarım") to WebIcons.Landscape, listOf("ruhsat") to WebIcons.Verified, listOf("temizlik") to WebIcons.Water,
    listOf("veteriner") to WebIcons.Pets, listOf("yazı") to WebIcons.Document, listOf("zabıta") to WebIcons.Police, listOf("ulaşım") to WebIcons.Bus,
    listOf("özel kalem") to WebIcons.Person, listOf("basın", "halkla") to WebIcons.Newspaper, listOf("teftiş", "denetim") to WebIcons.Checklist, listOf("spor", "gençlik") to WebIcons.Ticket,
    listOf("kadın", "aile") to WebIcons.Groups, listOf("muhtar") to WebIcons.Place, listOf("kütüphane") to WebIcons.Library,
)

/** Announcements, zoning plans and directorates; each entry opens its own page inside the app. */
@Composable
fun LinkList(
    viewModel: WebContentViewModel<List<LinkItem>>,
    sourceUrl: String,
    modifier: Modifier = Modifier,
    title: String? = null,
    style: LinkStyle = LinkStyle.ROW,
    /** The list's second page, for a list the site splits into pages. */
    nextUrl: String? = null,
) {
    val actions = LocalWebActions.current
    WebContent(viewModel, sourceUrl, modifier, title = title) { items ->
        if (items.isEmpty()) item { EmptyState(stringResource(Res.string.web_empty)) }
        else if (style == LinkStyle.ROW) padded("list") {
            RowGroup(items) { l -> MenuRow(l.title, directorateIcon(l.title), external = false, onClick = { actions.open(l.url, l.title, null) }) }
        } else rows(items, key = { it.url }) { l ->
            val side = Modifier.pageSide()
            run {
                val cover = if (style == LinkStyle.ANNOUNCEMENT) rememberCover(l.url) else ""
                val open = { actions.open(l.url, l.title, l.dateText) }
                if (cover != "") {
                    NewsCard(l.title, summary = "", dateText = l.dateText.orEmpty(), imageUrl = cover, onClick = open, modifier = side, isNew = isNewItem(l.url))
                } else {
                    AnnouncementCard(l.title, l.dateText, onClick = open, modifier = side, icon = if (style == LinkStyle.PLAN) WebIcons.Map else WebIcons.Campaign, isNew = isNewItem(l.url))
                }
            }
        }
        if (nextUrl != null && items.isNotEmpty()) {
            padded("next") { NavyButton(stringResource(Res.string.web_next_page), onClick = { actions.open(nextUrl, "", null) }, icon = WebIcons.Chevron) }
        }
    }
}

// ---------- Muhtarlıklar, telefon rehberi, SSS, AFAD ----------

@Composable
fun MukhtarsScreen(viewModel: WebContentViewModel<List<MukhtarItem>>, title: String, modifier: Modifier = Modifier) {
    var query by rememberSaveable { mutableStateOf("") }
    WebContent(viewModel, "${WebSources.SITE}/muhtarliklar", modifier, title = title) { all ->
        val shown = if (query.isBlank()) all else all.filter { SearchText.matches("${it.name} ${it.neighborhood}", query) }
        padded("filter") { SearchField(query, { query = it }, stringResource(Res.string.web_filter_mukhtars)) }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_search_none)) }
        rows(shown, key = { it.url }) { m ->
            MukhtarCard(m, Modifier.pageSide())
        }
    }
}

@Composable
internal fun MukhtarCard(m: MukhtarItem, modifier: Modifier = Modifier) {
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(14.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Portrait(m.name, m.photoUrl)
            Column(Modifier.weight(1f)) {
                Text(m.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                Text(stringResource(Res.string.web_mukhtar_hood, m.neighborhood), style = MaterialTheme.typography.bodyMedium)
                m.phone?.let { FitLine(readable(it), MaterialTheme.typography.bodyMedium, Color(0xFF56616C)) }
            }
            m.phone?.let { CallButton(it) }
        }
    }
}

/** Round portrait from the site; initials while it loads or when there is none. */
@Composable
private fun Portrait(name: String, photoUrl: String?) {
    var failed by remember(photoUrl) { mutableStateOf(false) }
    Box(Modifier.size(68.dp).clip(CircleShape).background(KestelWebColors.Tint), contentAlignment = Alignment.Center) {
        Icon(WebIcons.Person, null, tint = Color(0xFF8AA3BD), modifier = Modifier.size(40.dp))
        if (photoUrl != null && !failed) {
            RemoteImage(photoUrl, description = null, onError = { failed = true }, modifier = Modifier.matchParentSize().background(Color.White))
        }
    }
}

@Composable
fun PhoneDirectoryScreen(viewModel: WebContentViewModel<List<PhoneEntry>>, title: String, modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    var query by rememberSaveable { mutableStateOf("") }
    WebContent(viewModel, "${WebSources.SITE}/sayfa/telefon-rehberi", modifier, title = title) { all ->
        val shown = if (query.isBlank()) all else all.filter { SearchText.matches(it.name, query) }
        padded("filter") { SearchField(query, { query = it }, stringResource(Res.string.web_filter_phones)) }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_search_none)) }
        rows(shown, key = { it.name }) { e ->
            WebCard(onClick = null, modifier = Modifier.pageSide(), padding = PaddingValues(start = 14.dp, end = 14.dp, top = 14.dp, bottom = Spacing.s)) {
                Text(e.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                Spacer(Modifier.height(Spacing.xs))
                e.phones.forEachIndexed { i, p ->
                    if (i > 0) HorizontalDivider(color = Color(0xFFE6EBF0))
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .clickable(role = Role.Button) { runCatching { uri.openUri(ExternalLinks.tel(p)) } }
                            .heightIn(min = 50.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                    ) {
                        IconBadge(WebIcons.Call, size = 34.dp)
                        FitLine(p, MaterialTheme.typography.titleMedium, KestelWebColors.Main, Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
fun FaqScreen(viewModel: WebContentViewModel<List<FaqItem>>, title: String, modifier: Modifier = Modifier) {
    WebContent(viewModel, "${WebSources.SITE}/sss", modifier, title = title) { items ->
        padded("hint") { Text(stringResource(Res.string.web_faq_hint), style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Teal) }
        rows(items, key = { it.question }) { f ->
            FoldCard(f.question, Modifier.pageSide()) {
                SelectionContainer { LinkedText(f.answer, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(Spacing.l)) }
            }
        }
    }
}

/** A card that opens and closes, like the site's accordions. [content] is only built while open. */
@Composable
internal fun FoldCard(title: String, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    var open by rememberSaveable(title) { mutableStateOf(false) }
    val turn by animateFloatAsState(if (open) 180f else 0f)
    val state = stringResource(if (open) Res.string.web_expanded else Res.string.web_collapsed)
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(0.dp)) {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable(role = Role.Button) { open = !open }
                .semantics { stateDescription = state }
                .heightIn(min = 60.dp)
                .padding(horizontal = Spacing.l, vertical = Spacing.m),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            Text(title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Main, modifier = Modifier.weight(1f))
            Icon(WebIcons.ExpandMore, null, tint = KestelWebColors.Main, modifier = Modifier.rotate(turn))
        }
        AnimatedVisibility(open) {
            Column {
                HorizontalDivider(color = Color(0xFFE6EBF0))
                content()
            }
        }
    }
}

/**
 * AFAD assembly areas as published: name, neighbourhood and one chip per remaining column ("ELEKTRİK: VAR").
 * The map button appears only when the row's coordinates can be read without doubt ([AssemblyPoint]).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AssemblyAreasScreen(viewModel: WebContentViewModel<TableContent>, title: String, modifier: Modifier = Modifier, more: WebContentViewModel<List<OpenArea>>? = null) {
    val listed = more?.state?.collectAsStateWithLifecycle()?.value?.content.orEmpty()
    val uri = LocalUriHandler.current
    var query by rememberSaveable { mutableStateOf("") }
    WebContent(viewModel, "${WebSources.SITE}/sayfa/afad", modifier, title = title) { table ->
        val rows = if (query.isBlank()) table.rows else table.rows.filter { row -> AssemblyPoint.of(table.headers, row).let { SearchText.matches("${it.name} ${it.place}", query) } }
        padded("filter") { SearchField(query, { query = it }, stringResource(Res.string.web_filter_assembly)) }
        val others = AssemblyPoint.others(listed, table).filter { query.isBlank() || SearchText.matches("${it.name} ${it.district}", query) }
        if (rows.isEmpty() && others.isEmpty()) item { EmptyState(stringResource(Res.string.web_search_none)) }
        rows(rows, key = { it.joinToString("|") }) { row ->
            val area = AssemblyPoint.of(table.headers, row)
            WebCard(onClick = null, modifier = Modifier.pageSide(), padding = PaddingValues(14.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconBadge(WebIcons.Assembly, size = 48.dp, container = Color(0xFFE2F2EE), tint = KestelWebColors.Teal)
                    Column(Modifier.weight(1f)) {
                        Text(area.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        if (area.place.isNotBlank()) AreaPlace(area.place)
                    }
                    if (area.lat != null && area.lng != null) {
                        RoundAction(
                            WebIcons.Directions,
                            stringResource(Res.string.web_show_on_map) + ": " + area.name,
                            onClick = { runCatching { uri.openUri(ExternalLinks.directions(area.lat, area.lng, area.name)) } },
                        )
                    }
                }
                if (area.details.isNotEmpty()) {
                    Spacer(Modifier.height(Spacing.m))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        area.details.forEach { (head, value) -> Chip("$head: $value") }
                    }
                }
            }
        }
        if (others.isNotEmpty()) {
            padded("othersTitle") { SectionTitle(stringResource(Res.string.web_assembly_more), Modifier.padding(top = Spacing.s)) }
            padded("othersAbout") { Text(stringResource(Res.string.web_assembly_more_sub), style = MaterialTheme.typography.bodyMedium, color = Grey) }
        }
        rows(others, key = { "other-${it.name}-${it.lat}" }) { a ->
            WebCard(onClick = null, modifier = Modifier.pageSide(), padding = PaddingValues(14.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconBadge(WebIcons.Assembly, size = 48.dp, container = Color(0xFFE2F2EE), tint = KestelWebColors.Teal)
                    Column(Modifier.weight(1f)) {
                        Text(a.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        if (a.district.isNotBlank()) Text(a.district, style = MaterialTheme.typography.bodyMedium)
                    }
                    RoundAction(WebIcons.Directions, stringResource(Res.string.web_show_on_map) + ": " + a.name, onClick = { runCatching { uri.openUri(ExternalLinks.directions(a.lat, a.lng, a.name)) } })
                }
            }
        }
    }
}

/** One row of the AFAD table, split for display. Nothing is guessed: an unreadable coordinate stays a plain detail. */
internal data class AssemblyPoint(val name: String, val place: String, val lat: Double?, val lng: Double?, val details: List<Pair<String, String>>) {
    companion object {
        fun of(headers: List<String>, row: List<String>): AssemblyPoint {
            val cells = headers.zip(row).filter { (_, v) -> v.isNotBlank() }
            fun cell(vararg names: String) = cells.firstOrNull { (h, _) -> names.any { SearchText.fold(h) == it } }?.second
            val lat = coordinate(cell("enlem"), 39.5..40.8)
            val lng = coordinate(cell("boylam"), 28.5..30.0)
            val located = lat != null && lng != null
            val used = setOf("s.nu", "adi", "ilce", "mahalle") + if (located) setOf("enlem", "boylam") else emptySet()
            return AssemblyPoint(
                name = cell("adi") ?: row.firstOrNull { it.any(Char::isLetter) }.orEmpty(),
                place = listOfNotNull(cell("mahalle"), cell("ilce")).joinToString(" · "),
                lat = lat.takeIf { located },
                lng = lng.takeIf { located },
                details = cells.filter { (h, _) -> SearchText.fold(h) !in used }
                    // The site's narrow column breaks this heading in the middle of the word.
                    .map { (h, v) -> (if (SearchText.fold(h) == "wc kanaliza syon") "WC / KANALİZASYON" else h) to v },
            )
        }

        /** Those of the metropolitan list that the town's table does not have: the two write names differently, so the place decides. */
        fun others(listed: List<OpenArea>, table: TableContent): List<OpenArea> {
            val known = table.rows.map { of(table.headers, it) }
            return listed.filter { a -> known.none { k -> k.lat != null && k.lng != null && abs(k.lat - a.lat) * 111_000 < NEAR && hypot((k.lat - a.lat) * 111_000, (k.lng - a.lng) * 85_000) < NEAR } }
        }

        /** Metres. The two lists put the same park up to 110 m apart. */
        private const val NEAR = 120.0

        /** The table writes 40.193357 as "40.193.357". Null unless the value lies around Kestel. */
        fun coordinate(text: String?, around: ClosedFloatingPointRange<Double>): Double? {
            val m = Regex("""^(\d{2})[.,](\d{3})[.,]?(\d{1,4})$""").find(text?.trim() ?: return null) ?: return null
            return "${m.groupValues[1]}.${m.groupValues[2]}${m.groupValues[3]}".toDoubleOrNull()?.takeIf { it in around }
        }
    }
}

/** "AHMETVEFİKPAŞA · KESTEL": the long names do not fit beside the buttons in large type, so each part takes a line of its own there. */
@Composable
private fun AreaPlace(place: String) {
    val style = MaterialTheme.typography.bodyMedium
    if (LocalDensity.current.fontScale > 1.15f) place.split(" · ").forEach { FitLine(it, style, KestelWebColors.Text) } else Text(place, style = style)
}
