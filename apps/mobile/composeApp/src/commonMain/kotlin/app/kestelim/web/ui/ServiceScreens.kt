package app.kestelim.web.ui

import app.kestelim.resources.web_library_percent
import app.kestelim.resources.web_library_use
import kotlinx.coroutines.launch
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.data.remote.ApiResult
import app.kestelim.ui.components.EmptyState
import app.kestelim.resources.Res
import app.kestelim.resources.web_animals_care
import app.kestelim.resources.web_search_none
import app.kestelim.resources.web_filter_projects
import app.kestelim.resources.web_home_projects
import app.kestelim.resources.web_animals_cats
import app.kestelim.resources.web_animals_contact
import app.kestelim.resources.web_animals_dogs
import app.kestelim.resources.web_collapsed
import app.kestelim.resources.web_expanded
import app.kestelim.resources.web_item_adopt
import app.kestelim.resources.web_item_events
import app.kestelim.resources.web_item_library
import app.kestelim.resources.web_library_account
import app.kestelim.resources.web_library_call
import app.kestelim.resources.web_library_copies
import app.kestelim.resources.web_events_coming
import app.kestelim.resources.web_events_none
import app.kestelim.resources.web_events_past
import app.kestelim.resources.web_library_desk
import app.kestelim.resources.web_library_desk_sub
import app.kestelim.resources.web_library_first
import app.kestelim.resources.web_library_no_copies
import app.kestelim.resources.web_library_none
import app.kestelim.resources.web_library_reserve
import app.kestelim.resources.web_library_rules
import app.kestelim.resources.web_library_search_hint
import app.kestelim.resources.web_library_search_title
import app.kestelim.resources.web_library_shelf
import app.kestelim.resources.web_library_start
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.AnimalItem
import app.kestelim.web.source.BookCopy
import app.kestelim.web.source.BookItem
import app.kestelim.web.source.CareItem
import app.kestelim.web.source.EventDates
import app.kestelim.web.source.EventItem
import kotlinx.datetime.LocalDate
import app.kestelim.web.source.ProjectItem
import app.kestelim.web.source.ServicePages
import org.jetbrains.compose.resources.stringResource

/* The municipality's services that live on sites of their own (K-207): library, events, animals for adoption. */

private val Muted = Color(0xFF56616C)

// ---------- Kütüphane ----------

/** Desk booking and membership open the municipality's page; the catalogue is searched here. */
@Composable
fun LibraryScreen(search: WebSearchViewModel<BookItem>, copies: suspend (BookItem) -> ApiResult<List<BookCopy>>, modifier: Modifier = Modifier, use: suspend () -> Int? = { null }) {
    val state by search.state.collectAsStateWithLifecycle()
    val browser = LocalInAppBrowser.current
    val actions = LocalWebActions.current
    val rules = stringResource(Res.string.web_library_rules)
    var full by remember { mutableStateOf<Int?>(null) }
    // Read again at every return to the screen: people come and go.
    LifecycleResumeEffect(Unit) {
        val reading = lifecycleScope.launch { full = use() }
        onPauseOrDispose { reading.cancel() }
    }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { CompositionLocalProvider(LocalSiteBanner provides Banner(ExternalSites.LIBRARY_BANNER, tall = true)) { PageHeader(stringResource(Res.string.web_item_library)) } }
        padded("desk") {
            PromoCard(
                stringResource(Res.string.web_library_desk), stringResource(Res.string.web_library_desk_sub), WebIcons.Calendar,
                onClick = { browser.open(ExternalSites.LIBRARY_BOOKING) },
            )
        }
        full?.let { padded("use") { LibraryUse(it) } }
        item(key = "photos") {
            LazyRow(contentPadding = PaddingValues(horizontal = Spacing.l), horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                items(ExternalSites.LIBRARY_PHOTOS.size) { i ->
                    EnlargeableImage(ExternalSites.LIBRARY_PHOTOS, i, Modifier.width(186.dp).aspectRatio(650f / 440f).clip(RoundedCornerShape(12.dp))) { NewsPhoto(ExternalSites.LIBRARY_PHOTOS[i], Modifier.fillMaxSize()) }
                }
            }
        }
        padded("more") {
            RowGroup(listOf(true, false)) { account ->
                if (account) MenuRow(stringResource(Res.string.web_library_account), WebIcons.Person, external = true, onClick = { browser.open(ExternalSites.LIBRARY_ACCOUNT) })
                else MenuRow(rules, WebIcons.Checklist, external = false, onClick = { actions.open(ExternalSites.LIBRARY_RULES, rules, null) })
            }
        }
        padded("title") { SectionTitle(stringResource(Res.string.web_library_search_title), Modifier.padding(top = Spacing.s)) }
        padded("field") { SearchField(state.query, search::type, stringResource(Res.string.web_library_search_hint)) }
        val books = state.hits
        val error = state.error
        when {
            state.loading -> items(3) { SkeletonCard(Modifier.pageSide(), 96.dp) }
            error != null -> item { ErrorState(message = apiErrorMessage(error), onRetry = search::retry) }
            books == null -> padded("start") { Text(stringResource(Res.string.web_library_start), style = MaterialTheme.typography.bodyMedium, color = Muted) }
            books.isEmpty() -> padded("none") {
                Text(stringResource(Res.string.web_library_none), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            }
            else -> {
                rows(books, key = { it.url }) { BookCard(it, copies, Modifier.pageSide()) }
                if (books.size >= ServicePages.MAX_BOOKS) padded("first") {
                    Text(stringResource(Res.string.web_library_first, books.size), style = MaterialTheme.typography.bodyMedium, color = Muted)
                }
            }
        }
    }
}

/** How full the library is at this moment. */
@Composable
private fun LibraryUse(percent: Int) {
    val color = when { percent >= 90 -> Color(0xFFB3261E); percent >= 70 -> Color(0xFFB45F06); else -> Color(0xFF0B6B5C) }
    WebCard(onClick = null) {
        Column(Modifier.semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(Res.string.web_library_use), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, modifier = Modifier.weight(1f))
                Text(stringResource(Res.string.web_library_percent, percent.toString()), style = MaterialTheme.typography.titleLarge, color = color)
            }
            Box(Modifier.fillMaxWidth().height(10.dp).clip(RoundedCornerShape(5.dp)).background(Color(0xFFE3E9EF))) {
                Box(Modifier.fillMaxWidth(percent / 100f).height(10.dp).background(color, RoundedCornerShape(5.dp)))
            }
        }
    }
}

/** A book; opening it asks the catalogue where its copies stand. */
@Composable
internal fun BookCard(book: BookItem, copies: suspend (BookItem) -> ApiResult<List<BookCopy>>, modifier: Modifier = Modifier, startOpen: Boolean = false) {
    var open by rememberSaveable(book.url) { mutableStateOf(startOpen) }
    val state = stringResource(if (open) Res.string.web_expanded else Res.string.web_collapsed)
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(0.dp)) {
        Row(
            Modifier.fillMaxWidth().clickable(role = Role.Button) { open = !open }.semantics(mergeDescendants = true) { stateDescription = state }.padding(Spacing.m),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            BookCover()
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(book.title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                book.author?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Text) }
                book.publisher?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Muted) }
            }
            Icon(WebIcons.ExpandMore, null, tint = KestelWebColors.Main, modifier = Modifier.rotate(if (open) 180f else 0f))
        }
        AnimatedVisibility(open) { Copies(book, copies) }
    }
}

/** The catalogue has no cover pictures; a drawn spine marks the row as a book. */
@Composable
private fun BookCover() {
    Box(Modifier.width(46.dp).height(64.dp).clip(RoundedCornerShape(topStart = 3.dp, bottomStart = 3.dp, topEnd = 8.dp, bottomEnd = 8.dp)).background(Color(0xFF8A4B17)), contentAlignment = Alignment.Center) {
        Box(Modifier.align(Alignment.CenterStart).width(6.dp).height(64.dp).background(Color(0xFF5E3009)))
        Icon(WebIcons.Library, null, tint = Color.White, modifier = Modifier.padding(start = 6.dp).size(24.dp))
    }
}

@Composable
private fun Copies(book: BookItem, load: suspend (BookItem) -> ApiResult<List<BookCopy>>) {
    var result by remember(book) { mutableStateOf<ApiResult<List<BookCopy>>?>(null) }
    var tries by remember(book) { mutableIntStateOf(0) }
    val browser = LocalInAppBrowser.current
    LaunchedEffect(book, tries) { if (result !is ApiResult.Success) result = load(book) }
    Column {
        HorizontalDivider(color = Color(0xFFE6EBF0))
        when (val r = result) {
            null -> SkeletonCard(Modifier.padding(Spacing.m), 64.dp)
            is ApiResult.Failure -> ErrorState(message = apiErrorMessage(r.error), onRetry = { result = null; tries++ })
            is ApiResult.Success -> Column(Modifier.padding(Spacing.m).semantics { liveRegion = LiveRegionMode.Polite }, verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                Text(stringResource(if (r.value.isEmpty()) Res.string.web_library_no_copies else Res.string.web_library_copies), style = MaterialTheme.typography.labelLarge, color = KestelWebColors.Main)
                r.value.forEach { copy ->
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                        Chip(
                            copy.status, icon = if (copy.available) WebIcons.Check else WebIcons.History,
                            container = if (copy.available) Color(0xFFDDF3E4) else Color(0xFFFCE9D4), content = if (copy.available) Color(0xFF14532D) else Color(0xFF7A3E00),
                        )
                        copy.shelf?.let { Text(stringResource(Res.string.web_library_shelf, it), style = MaterialTheme.typography.bodyMedium) }
                        copy.callNumber?.let { Text(stringResource(Res.string.web_library_call, it), style = MaterialTheme.typography.bodyMedium) }
                    }
                }
                NavyButton(stringResource(Res.string.web_library_reserve), onClick = { browser.open(book.url) }, icon = WebIcons.OpenInNew)
            }
        }
    }
}

// ---------- Etkinlikler ----------

/** [tab]: shown as a tab of the news, where there is no way back. */
@Composable
fun EventsScreen(viewModel: WebContentViewModel<List<EventItem>>, today: LocalDate, modifier: Modifier = Modifier, tab: Boolean = false) {
    val actions = LocalWebActions.current
    CompositionLocalProvider(LocalSiteBanner provides Banner(ExternalSites.EVENTS_PHOTO, tall = true)) {
        WebContent(viewModel, ExternalSites.EVENTS, modifier, title = stringResource(Res.string.web_item_events), showBack = !tab) { events ->
            // What is still to come first, the nearest on top (K-216).
            val coming = EventDates.coming(events, today).map { it.first }
            val past = events - coming.toSet()
            padded("comingTitle") { SectionTitle(stringResource(Res.string.web_events_coming)) }
            if (coming.isEmpty()) padded("none") { Text(stringResource(Res.string.web_events_none), style = MaterialTheme.typography.bodyMedium, color = Color(0xFF4A5560)) }
            rows(coming, key = { it.url }) { e -> EventCard(e, onClick = { actions.open(e.url, e.title, e.date) }, modifier = Modifier.pageSide()) }
            if (past.isNotEmpty()) padded("pastTitle") { SectionTitle(stringResource(Res.string.web_events_past)) }
            rows(past, key = { it.url }) { e -> EventCard(e, onClick = { actions.open(e.url, e.title, e.date) }, modifier = Modifier.pageSide()) }
        }
    }
}

private val EventItem.date: String get() = "$day $month".trim()

/** The nearest events side by side, for the home page. */
@Composable
internal fun EventCarousel(events: List<EventItem>) {
    val actions = LocalWebActions.current
    LazyRow(contentPadding = PaddingValues(horizontal = Spacing.l, vertical = Spacing.xs), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        items(events, key = { it.url }) { e -> EventCard(e, onClick = { actions.open(e.url, e.title, e.date) }, modifier = Modifier.width(276.dp), short = true) }
    }
}

/** The event's poster with a calendar leaf on it, as in the list of the events site. */
@Composable
private fun EventCard(event: EventItem, onClick: () -> Unit, modifier: Modifier = Modifier, short: Boolean = false) {
    WebCard(onClick = onClick, modifier = modifier, padding = PaddingValues(10.dp)) {
        Box(Modifier.fillMaxWidth().aspectRatio(1.5f).clip(RoundedCornerShape(12.dp))) {
            NewsPhoto(event.imageUrl, Modifier.matchParentSize())
            if (event.date.isNotEmpty()) {
                Column(
                    Modifier.padding(10.dp).clip(RoundedCornerShape(10.dp)).background(Color.White).width(62.dp).semantics(mergeDescendants = true) {},
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(event.day, style = MaterialTheme.typography.headlineSmall, color = KestelWebColors.Navy, modifier = Modifier.padding(top = 4.dp))
                    Text(event.month, style = MaterialTheme.typography.labelMedium, color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().background(KestelWebColors.Main).padding(vertical = 3.dp))
                }
            }
        }
        Column(Modifier.padding(start = 6.dp, end = 6.dp, top = Spacing.m, bottom = 6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(event.title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, minLines = if (short) 2 else 1, maxLines = if (short) 2 else 3, overflow = TextOverflow.Ellipsis)
            // Many summaries only repeat the title.
            if (!short && event.summary.isNotBlank() && event.summary != event.title) Text(event.summary, style = MaterialTheme.typography.bodyMedium, color = Color(0xFF4A5560), maxLines = 3, overflow = TextOverflow.Ellipsis)
        }
    }
}

// ---------- Projeler ----------

@Composable
fun ProjectsScreen(viewModel: WebContentViewModel<List<ProjectItem>>, modifier: Modifier = Modifier) {
    val actions = LocalWebActions.current
    var query by rememberSaveable { mutableStateOf("") }
    WebContent(viewModel, ExternalSites.PROJECTS, modifier, title = stringResource(Res.string.web_home_projects)) { all ->
        val shown = if (query.isBlank()) all else all.filter { SearchText.matches(it.title, query) }
        padded("filter") { SearchField(query, { query = it }, stringResource(Res.string.web_filter_projects)) }
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_search_none)) }
        rows(shown, key = { it.url }) { p -> NewsCard(p.title, "", "", p.imageUrl, onClick = { actions.open(p.url, p.title, null) }, modifier = Modifier.pageSide()) }
    }
}

// ---------- Sahiplen ----------

@Composable
fun AnimalsScreen(
    cats: WebContentViewModel<List<AnimalItem>>,
    dogs: WebContentViewModel<List<AnimalItem>>,
    care: WebContentViewModel<List<CareItem>>,
    modifier: Modifier = Modifier,
    firstTab: Int = 0,
) {
    val actions = LocalWebActions.current
    var tab by rememberSaveable { mutableIntStateOf(firstTab) }
    val title = stringResource(Res.string.web_item_adopt)
    Column(modifier.fillMaxSize()) {
        WebTabs(listOf(stringResource(Res.string.web_animals_cats), stringResource(Res.string.web_animals_dogs), stringResource(Res.string.web_animals_care)), tab, onSelect = { tab = it })
        if (tab == 2) {
            WebContent(care, "${ServicePages.ANIMALS}/tr/bilgilendirmeler", title = stringResource(Res.string.web_animals_care)) { articles ->
                rows(articles, key = { it.url }) { a -> NewsCard(a.title, a.summary, "", a.imageUrl, onClick = { actions.open(a.url, a.title, null) }, modifier = Modifier.pageSide()) }
            }
        } else WebContent(if (tab == 0) cats else dogs, ExternalSites.ADOPT, title = title) { animals ->
            animals.chunked(2).forEach { pair ->
                padded(pair.first().url) {
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        pair.forEach { AnimalCard(it, Modifier.weight(1f)) }
                        if (pair.size == 1) Box(Modifier.weight(1f))
                    }
                }
            }
            padded("contact") { AdoptButton() }
        }
    }
}

@Composable
private fun AnimalCard(animal: AnimalItem, modifier: Modifier) {
    val actions = LocalWebActions.current
    var failed by remember(animal.imageUrl) { mutableStateOf(false) }
    WebCard(onClick = { actions.open(animal.url, animal.name, null) }, modifier = modifier, padding = PaddingValues(Spacing.s)) {
        Box(Modifier.fillMaxWidth().aspectRatio(0.9f).clip(RoundedCornerShape(10.dp)).background(Color(0xFFF6E4EA)), contentAlignment = Alignment.Center) {
            Icon(WebIcons.Pets, null, tint = Color(0xFF7A2442), modifier = Modifier.size(56.dp))
            animal.imageUrl?.takeUnless { failed }?.let { RemoteImage(it, description = null, contentScale = ContentScale.Crop, onError = { failed = true }, modifier = Modifier.matchParentSize()) }
        }
        Text(animal.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().heightIn(min = 36.dp).padding(top = Spacing.s))
    }
}

/** Adoption is arranged with the municipality: its own contact page. */
@Composable
internal fun AdoptButton() {
    val browser = LocalInAppBrowser.current
    NavyButton(stringResource(Res.string.web_animals_contact), onClick = { browser.open(ExternalSites.ADOPT_CONTACT) }, icon = WebIcons.Pets)
}
