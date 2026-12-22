package app.kestelim.web.ui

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRowDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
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
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.web_collapsed
import app.kestelim.resources.web_documents
import app.kestelim.resources.web_empty
import app.kestelim.resources.web_expanded
import app.kestelim.resources.web_faq_hint
import app.kestelim.resources.web_filter_mukhtars
import app.kestelim.resources.web_filter_phones
import app.kestelim.resources.web_load_more
import app.kestelim.resources.web_mukhtar_hood
import app.kestelim.resources.web_search_none
import app.kestelim.resources.web_show_on_map
import app.kestelim.resources.web_tab_announcements
import app.kestelim.resources.web_tab_news
import app.kestelim.resources.web_tab_plans
import app.kestelim.resources.web_tab_tenders
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.Article
import app.kestelim.web.source.FaqItem
import app.kestelim.web.source.LinkItem
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.TableContent
import org.jetbrains.compose.resources.stringResource

object WebSources {
    const val SITE = "https://www.kestel.bel.tr"

    /** The news list has at least this many pages (docs/KESTEL-WEB-ANALIZ.md §2). */
    const val NEWS_PAGES = 16
}

// ---------- Haberler, duyurular, ihaleler, imar planları ----------

/** Order of the tabs on the news screen; also the argument of its route. */
enum class NewsTab { NEWS, ANNOUNCEMENTS, TENDERS, PLANS }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NewsAndAnnouncementsScreen(
    news: WebContentViewModel<List<NewsItem>>,
    announcements: WebContentViewModel<List<LinkItem>>,
    tenders: WebContentViewModel<List<LinkItem>>,
    plans: WebContentViewModel<List<LinkItem>>,
    modifier: Modifier = Modifier,
    initial: NewsTab = NewsTab.NEWS,
    moreNews: (@Composable (page: Int) -> WebContentViewModel<List<NewsItem>>)? = null,
) {
    var tab by rememberSaveable { mutableIntStateOf(initial.ordinal) }
    val titles = listOf(
        stringResource(Res.string.web_tab_news),
        stringResource(Res.string.web_tab_announcements),
        stringResource(Res.string.web_tab_tenders),
        stringResource(Res.string.web_tab_plans),
    )
    Column(modifier.fillMaxSize()) {
        PrimaryScrollableTabRow(
            selectedTabIndex = tab,
            edgePadding = Spacing.s,
            containerColor = KestelWebColors.Main,
            contentColor = Color.White,
            indicator = {
                TabRowDefaults.PrimaryIndicator(
                    Modifier.tabIndicatorOffset(tab, matchContentSize = true),
                    width = Dp.Unspecified,
                    height = 4.dp,
                    color = Color.White,
                )
            },
            divider = {},
        ) {
            titles.forEachIndexed { i, t ->
                Tab(
                    selected = tab == i,
                    onClick = { tab = i },
                    unselectedContentColor = Color.White.copy(alpha = 0.82f),
                    text = { Text(t, maxLines = 1, softWrap = false, style = MaterialTheme.typography.labelLarge) },
                )
            }
        }
        when (NewsTab.entries[tab]) {
            NewsTab.NEWS -> NewsList(news, more = moreNews)
            NewsTab.ANNOUNCEMENTS -> LinkList(announcements, "${WebSources.SITE}/duyurular", style = LinkStyle.ANNOUNCEMENT)
            NewsTab.TENDERS -> LinkList(tenders, "${WebSources.SITE}/ihale-kategorileri")
            NewsTab.PLANS -> LinkList(plans, "${WebSources.SITE}/imarplanlari", style = LinkStyle.PLAN)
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
    WebContent(viewModel, "${WebSources.SITE}/haberler", { it.firstOrNull()?.fetchedAtMs }, modifier) { first ->
        // A new item moves the others to the next page, so the same item can be on two pages.
        val shown = (first + extra.flatMap { it.content.orEmpty() }).distinctBy { it.url }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_empty)) }
        items(shown, key = { it.url }) { n ->
            NewsCard(
                n.title, n.summary, n.dateText, n.imageUrl,
                onClick = { actions.article(n.url, n.dateText) },
                modifier = Modifier.padding(horizontal = Spacing.l),
            )
        }
        if (more != null && pages < WebSources.NEWS_PAGES) {
            padded("more") { NavyButton(stringResource(Res.string.web_load_more), onClick = { pages++ }, icon = WebIcons.ExpandMore, busy = loading) }
        }
    }
}

enum class LinkStyle { ROW, ANNOUNCEMENT, PLAN }

/** Announcements and zoning plans open inside the app; tender categories and directorates open the site's page. */
@Composable
fun LinkList(
    viewModel: WebContentViewModel<List<LinkItem>>,
    sourceUrl: String,
    modifier: Modifier = Modifier,
    title: String? = null,
    style: LinkStyle = LinkStyle.ROW,
) {
    val open = LocalInAppBrowser.current
    val actions = LocalWebActions.current
    WebContent(viewModel, sourceUrl, { it.firstOrNull()?.fetchedAtMs }, modifier, title = title) { items ->
        if (items.isEmpty()) item { EmptyState(stringResource(Res.string.web_empty)) }
        items(items, key = { it.url }) { l ->
            val side = Modifier.padding(horizontal = Spacing.l)
            if (style == LinkStyle.ROW) {
                WebCard(onClick = { open.open(l.url) }, modifier = side, padding = PaddingValues(horizontal = Spacing.l, vertical = 18.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        Icon(WebIcons.SubArrow, null, tint = KestelWebColors.Main, modifier = Modifier.size(22.dp))
                        Text(l.title, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        Icon(WebIcons.OpenInNew, null, tint = Color(0xFF8796A6), modifier = Modifier.size(18.dp))
                    }
                }
            } else {
                AnnouncementCard(
                    l.title, l.dateText,
                    onClick = { actions.article(l.url, l.dateText) },
                    modifier = side,
                    icon = if (style == LinkStyle.PLAN) WebIcons.Map else WebIcons.Campaign,
                )
            }
        }
    }
}

// ---------- Haber / duyuru ayrıntısı ----------

/** A news item or announcement read inside the app, with the site's own text (K-190). */
@Composable
fun ArticleScreen(viewModel: WebContentViewModel<Article>, url: String, pageTitle: String, dateText: String?, modifier: Modifier = Modifier) {
    val browser = LocalInAppBrowser.current
    WebContent(viewModel, url, { it.fetchedAtMs }, modifier, title = pageTitle) { a ->
        if (a.imageUrl != null) {
            padded("image") {
                // Announcement pictures are often posters with text: shown whole, never cropped.
                RemoteImage(
                    a.imageUrl,
                    description = null,
                    contentScale = ContentScale.FillWidth,
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(15.dp)),
                )
            }
        }
        padded("text") {
            WebCard(onClick = null) {
                SelectionContainer {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        if (!dateText.isNullOrBlank()) Chip(dateText, icon = WebIcons.Calendar)
                        Text(a.title, style = MaterialTheme.typography.headlineSmall, color = KestelWebColors.Main, modifier = Modifier.semantics { heading() })
                        a.blocks.forEach { b ->
                            Text(
                                b.text,
                                style = if (b.heading) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyLarge,
                                color = if (b.heading) KestelWebColors.Main else KestelWebColors.Text,
                                modifier = if (b.heading) Modifier.semantics { heading() } else Modifier,
                            )
                        }
                    }
                }
            }
        }
        if (a.documents.isNotEmpty()) {
            padded("documents") {
                SectionTitle(stringResource(Res.string.web_documents), Modifier.padding(bottom = Spacing.s))
                RowGroup(a.documents) { d -> MenuRow(d.title, WebIcons.Document, external = true, onClick = { browser.open(d.url) }) }
            }
        }
    }
}

// ---------- Muhtarlıklar, telefon rehberi, SSS, AFAD ----------

@Composable
fun MukhtarsScreen(viewModel: WebContentViewModel<List<MukhtarItem>>, title: String, modifier: Modifier = Modifier) {
    var query by rememberSaveable { mutableStateOf("") }
    WebContent(viewModel, "${WebSources.SITE}/muhtarliklar", { it.firstOrNull()?.fetchedAtMs }, modifier, title = title) { all ->
        val shown = if (query.isBlank()) all else all.filter { SearchText.matches("${it.name} ${it.neighborhood}", query) }
        padded("filter") { SearchField(query, { query = it }, stringResource(Res.string.web_filter_mukhtars)) }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_search_none)) }
        items(shown, key = { it.url }) { m ->
            WebCard(onClick = null, modifier = Modifier.padding(horizontal = Spacing.l), padding = PaddingValues(14.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    Portrait(m.name, m.photoUrl)
                    Column(Modifier.weight(1f)) {
                        Text(m.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        Text(stringResource(Res.string.web_mukhtar_hood, m.neighborhood), style = MaterialTheme.typography.bodyMedium)
                        m.phone?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Color(0xFF56616C)) }
                    }
                    m.phone?.let { CallButton(it) }
                }
            }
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
    WebContent(viewModel, "${WebSources.SITE}/sayfa/telefon-rehberi", { it.firstOrNull()?.fetchedAtMs }, modifier, title = title) { all ->
        val shown = if (query.isBlank()) all else all.filter { SearchText.matches(it.name, query) }
        padded("filter") { SearchField(query, { query = it }, stringResource(Res.string.web_filter_phones)) }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_search_none)) }
        items(shown, key = { it.name }) { e ->
            WebCard(onClick = null, modifier = Modifier.padding(horizontal = Spacing.l), padding = PaddingValues(start = 14.dp, end = 14.dp, top = 14.dp, bottom = Spacing.s)) {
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
                        Text(p, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Main, modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
fun FaqScreen(viewModel: WebContentViewModel<List<FaqItem>>, title: String, modifier: Modifier = Modifier) {
    WebContent(viewModel, "${WebSources.SITE}/sss", { it.firstOrNull()?.fetchedAtMs }, modifier, title = title) { items ->
        padded("hint") { Text(stringResource(Res.string.web_faq_hint), style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Teal) }
        items(items, key = { it.question }) { f ->
            var open by rememberSaveable(f.question) { mutableStateOf(false) }
            val turn by animateFloatAsState(if (open) 180f else 0f)
            val state = stringResource(if (open) Res.string.web_expanded else Res.string.web_collapsed)
            WebCard(onClick = null, modifier = Modifier.padding(horizontal = Spacing.l), padding = PaddingValues(0.dp)) {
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
                    Text(f.question, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Main, modifier = Modifier.weight(1f))
                    Icon(WebIcons.ExpandMore, null, tint = KestelWebColors.Main, modifier = Modifier.rotate(turn))
                }
                AnimatedVisibility(open) {
                    Column {
                        HorizontalDivider(color = Color(0xFFE6EBF0))
                        SelectionContainer { Text(f.answer, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(Spacing.l)) }
                    }
                }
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
fun AssemblyAreasScreen(viewModel: WebContentViewModel<TableContent>, title: String, modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    WebContent(viewModel, "${WebSources.SITE}/sayfa/afad", { it.fetchedAtMs }, modifier, title = title) { table ->
        items(table.rows, key = { it.joinToString("|") }) { row ->
            val area = AssemblyPoint.of(table.headers, row)
            WebCard(onClick = null, modifier = Modifier.padding(horizontal = Spacing.l), padding = PaddingValues(14.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconBadge(WebIcons.Assembly, size = 48.dp, container = Color(0xFFE2F2EE), tint = KestelWebColors.Teal)
                    Column(Modifier.weight(1f)) {
                        Text(area.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        if (area.place.isNotBlank()) Text(area.place, style = MaterialTheme.typography.bodyMedium)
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

        /** The table writes 40.193357 as "40.193.357". Null unless the value lies around Kestel. */
        fun coordinate(text: String?, around: ClosedFloatingPointRange<Double>): Double? {
            val m = Regex("""^(\d{2})[.,](\d{3})[.,]?(\d{1,4})$""").find(text?.trim() ?: return null) ?: return null
            return "${m.groupValues[1]}.${m.groupValues[2]}${m.groupValues[3]}".toDoubleOrNull()?.takeIf { it in around }
        }
    }
}
