package app.kestelim.web.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.platform.LocalUriHandler
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.resources.web_documents
import app.kestelim.resources.web_listen
import app.kestelim.resources.web_listen_no_voice
import app.kestelim.resources.web_listen_stop
import app.kestelim.resources.web_next_page
import app.kestelim.resources.web_save
import app.kestelim.resources.web_saved_empty
import app.kestelim.resources.web_saved_on
import app.kestelim.resources.web_saved_title
import app.kestelim.resources.web_share
import app.kestelim.resources.web_text_size
import app.kestelim.resources.web_text_size_large
import app.kestelim.resources.web_text_size_largest
import app.kestelim.resources.web_text_size_normal
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.BankAccounts
import app.kestelim.web.source.PageLink
import app.kestelim.web.source.PagePerson
import app.kestelim.web.source.PagePlace
import app.kestelim.web.source.PageTable
import app.kestelim.web.source.ReadingSize
import app.kestelim.web.source.SavedPage
import app.kestelim.web.source.SavedPages
import app.kestelim.web.source.SitePage
import app.kestelim.web.source.TextBlock
import org.jetbrains.compose.resources.stringResource

/*
 * Any content page of the site, drawn from its building blocks (K-192): the same parts look the same everywhere,
 * so a council page, a regulation and a news item all belong together.
 */

/**
 * [title] is shown over the page while it loads. [article] pages (news, announcements, tenders) keep that short
 * title and show their own long one, with [dateText], above the text. [after] stands under the page once it is read.
 */
@Composable
fun SitePageScreen(viewModel: WebContentViewModel<SitePage>, url: String, title: String, modifier: Modifier = Modifier, article: Boolean = false, dateText: String? = null, after: LazyListScope.() -> Unit = {}) {
    // Here, not in the list: scrolling the button away must not silence it.
    val speaker = if (article) rememberSpeaker() else null
    // The page's own photo is at its top, a second one if it has it: the first is shown whole right below (K-223).
    val state by viewModel.state.collectAsStateWithLifecycle()
    val content = state.content
    val accounts = remember(content) { content?.takeIf { url == ExternalSites.BANK_ACCOUNTS }?.let(BankAccounts::of) }
    val banner = when {
        // The page's picture is the same table once more, too small to read.
        accounts != null -> LocalSiteBanner.current
        content == null -> if (state.isLoading) Banner(null) else LocalSiteBanner.current
        content.images.isEmpty() -> LocalSiteBanner.current
        else -> Banner(content.images.getOrNull(1) ?: content.images[0], tall = true)
    }
    CompositionLocalProvider(LocalSiteBanner provides banner) {
        WebContent(viewModel, url, modifier, title = title) { page ->
            if (page.isEmpty) padded("empty") { EmptyPage() }
            if (accounts != null) bankAccounts(accounts) else sitePageBody(page, heading = page.title.takeIf { article }, dateText = dateText, shareUrl = url.takeIf { article }, speaker = speaker)
            after()
        }
    }
}

/** For a page the municipality has not filled: who can answer instead. */
@Composable
private fun EmptyPage() {
    val uri = LocalUriHandler.current
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Text(stringResource(Res.string.web_page_empty), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            Text(stringResource(Res.string.web_page_empty_sub), style = MaterialTheme.typography.bodyMedium)
            NavyButton(stringResource(Res.string.web_call) + ": " + KestelContact.PHONE, onClick = { runCatching { uri.openUri(ExternalLinks.tel(KestelContact.PHONE)) } }, icon = WebIcons.Call, oneLine = true)
        }
    }
}

internal fun LazyListScope.sitePageBody(page: SitePage, heading: String? = null, dateText: String? = null, shareUrl: String? = null, speaker: Speaker? = null) {
    // What the article is about first, then its picture (K-227).
    val titleFirst = heading != null && page.images.isNotEmpty()
    if (titleFirst) padded("title") { if (speaker != null) ReadingScale { TextCard(heading, dateText, emptyList()) } else TextCard(heading, dateText, emptyList()) }
    // Under the title, so that larger letters do not push it out of sight (K-228).
    if (speaker != null && page.blocks.isNotEmpty()) padded("listen") { ListenButton(speaker, heading, page.blocks) }
    if (page.images.isNotEmpty()) { padded("image") { PageImage(page.images, 0) } }
    if (heading != null && !titleFirst || page.blocks.isNotEmpty()) {
        val top = heading.takeIf { !titleFirst }
        val date = dateText.takeIf { !titleFirst }
        padded("text") { if (speaker != null) ReadingScale { TextCard(top, date, page.blocks) } else TextCard(top, date, page.blocks) }
    }
    if (shareUrl != null) padded("share") { ArticleActions(SavedPage(heading.orEmpty(), dateText?.takeIf { it.isNotBlank() }, page), shareUrl) }
    if (page.people.isNotEmpty()) people(page.people)
    page.places.forEachIndexed { i, place -> padded("place$i") { PlaceCard(place) } }

    val (documents, others) = page.links.partition { it.isDocument }
    val (cards, rows) = others.partition { it.note != null }
    if (rows.isNotEmpty()) padded("links") { LinkRows(rows, WebIcons.SubArrow) }
    cards.forEachIndexed { i, link ->
        padded("card$i") {
            val actions = LocalWebActions.current
            AnnouncementCard(link.title, link.note, onClick = { actions.open(link.url, link.title, null) }, icon = WebIcons.Tender)
        }
    }
    page.tables.forEachIndexed { t, table ->
        table.rows.forEachIndexed { r, row -> padded("table$t-$r") { WebCard(onClick = null) { SelectionContainer { TableRow(table.headers, row) } } } }
    }
    page.folds.forEachIndexed { i, fold ->
        padded("fold$i") {
            FoldCard(fold.title) {
                Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    fold.blocks.forEach { BlockText(it) }
                    fold.tables.forEach { TableRows(it) }
                }
            }
        }
    }
    if (documents.isNotEmpty()) {
        padded("documents") {
            // A page that is only a list of documents needs no "Documents" title under its own.
            if (page.blocks.isNotEmpty() || heading != null) SectionTitle(stringResource(Res.string.web_documents), Modifier.padding(bottom = Spacing.s))
            LinkRows(documents, WebIcons.Document)
        }
    }
    page.nextUrl?.let { next ->
        padded("next") {
            val actions = LocalWebActions.current
            NavyButton(stringResource(Res.string.web_next_page), onClick = { actions.open(next, page.title, null) }, icon = WebIcons.Chevron)
        }
    }
    // The site shows a news item's other pictures as a row of small squares. A second picture alone stays large.
    if (page.images.size == 2) padded("image1") { PageImage(page.images, 1) }
    if (page.images.size > 2) {
        page.images.indices.drop(1).chunked(GALLERY_COLUMNS).forEachIndexed { r, row ->
            padded("gallery$r") { GalleryRow(page.images, row) }
        }
    }
}

/** Pictures here are often posters or charts with text: shown whole, never cropped, and enlarged by a tap (K-194). */
@Composable
private fun PageImage(images: List<String>, index: Int) {
    var failed by remember(images[index]) { mutableStateOf(false) }
    if (!failed) {
        EnlargeableImage(images, index, Modifier.fillMaxWidth().clip(RoundedCornerShape(15.dp))) {
            RemoteImage(
                images[index],
                description = null,
                contentScale = ContentScale.FillWidth,
                onError = { failed = true },
                modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.minTouchTarget),
            )
        }
    }
}

private const val GALLERY_COLUMNS = 3

@Composable
private fun GalleryRow(images: List<String>, row: List<Int>) {
    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        row.forEach { i ->
            EnlargeableImage(images, i, Modifier.weight(1f).aspectRatio(1f).clip(RoundedCornerShape(12.dp))) {
                NewsPhoto(images[i], Modifier.fillMaxSize())
            }
        }
        repeat(GALLERY_COLUMNS - row.size) { Spacer(Modifier.weight(1f)) }
    }
}

/** Reads the page aloud, for those who find reading on a phone hard (K-202). */
@Composable
private fun ListenButton(speaker: Speaker, heading: String?, blocks: List<TextBlock>) {
    val state by speaker.state.collectAsStateWithLifecycle()
    val speaking = state == SpeechState.SPEAKING
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            ActionButton(
                if (speaking) WebIcons.Stop else WebIcons.Listen,
                stringResource(if (speaking) Res.string.web_listen_stop else Res.string.web_listen),
                { if (speaking) speaker.stop() else speaker.speak(SpeechText.parts(heading, blocks.map { it.text })) },
                Modifier.weight(1f),
            )
            TextSizeButton()
        }
        if (state == SpeechState.NO_VOICE) {
            Text(stringResource(Res.string.web_listen_no_voice), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        }
    }
}

/** Each tap shows the article's text one step larger, then normal again (K-205). */
@Composable
private fun TextSizeButton() {
    val size = LocalReadingSize.current
    val step by size.step.collectAsStateWithLifecycle()
    val label = stringResource(Res.string.web_text_size)
    val now = stringResource(
        when (step) {
            ReadingSize.Step.NORMAL -> Res.string.web_text_size_normal
            ReadingSize.Step.LARGE -> Res.string.web_text_size_large
            ReadingSize.Step.LARGEST -> Res.string.web_text_size_largest
        },
    )
    val on = step != ReadingSize.Step.NORMAL
    OutlinedButton(
        onClick = size::next,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.5.dp, KestelWebColors.Main),
        colors = ButtonDefaults.outlinedButtonColors(containerColor = if (on) KestelWebColors.Main else Color.White, contentColor = if (on) Color.White else KestelWebColors.Main),
        contentPadding = PaddingValues(horizontal = Spacing.m),
        modifier = Modifier.heightIn(min = 52.dp).widthIn(min = 60.dp).semantics { contentDescription = label; stateDescription = now },
    ) {
        Icon(WebIcons.TextSize, null, modifier = Modifier.size(26.dp))
    }
}

/** The article in the size chosen with [TextSizeButton], but never past what fits a narrow phone. */
@Composable
private fun ReadingScale(content: @Composable () -> Unit) {
    val step by LocalReadingSize.current.step.collectAsStateWithLifecycle()
    val density = LocalDensity.current
    val scale = maxOf(density.fontScale, (density.fontScale * step.factor).coerceAtMost(2.2f))
    CompositionLocalProvider(LocalDensity provides Density(density.density, scale), content = content)
}

/** Keep the page on this phone, or hand its title and official address to the phone's own share sheet. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ArticleActions(item: SavedPage, url: String) {
    val share = rememberSharer()
    val saved = LocalSavedPages.current
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.m), verticalArrangement = Arrangement.spacedBy(Spacing.s), maxItemsInEachRow = if (LocalDensity.current.fontScale > 1.3f) 1 else 2) {
        if (saved != null) {
            val items by saved.items.collectAsStateWithLifecycle()
            val kept = items.any { it.url == item.url }
            ActionButton(
                if (kept) WebIcons.BookmarkOn else WebIcons.Bookmark,
                stringResource(if (kept) Res.string.web_saved_on else Res.string.web_save),
                { saved.toggle(item) }, Modifier.weight(1f).semantics { selected = kept },
            )
        }
        ActionButton(WebIcons.Share, stringResource(Res.string.web_share), { share(item.title, url) }, Modifier.weight(1f))
    }
}

@Composable
private fun ActionButton(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier) {
    OutlinedButton(
        onClick = onClick,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.5.dp, KestelWebColors.Main),
        colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White, contentColor = KestelWebColors.Main),
        modifier = modifier.heightIn(min = 52.dp),
    ) {
        Icon(icon, null, modifier = Modifier.size(22.dp))
        Spacer(Modifier.width(10.dp))
        Text(label, style = MaterialTheme.typography.labelLarge)
    }
}

/** "Kaydettiklerim": what the user kept, read from the phone. */
@Composable
fun SavedPagesScreen(saved: SavedPages, modifier: Modifier = Modifier) {
    val items by saved.items.collectAsStateWithLifecycle()
    val actions = LocalWebActions.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_saved_title)) }
        if (items.isEmpty()) {
            padded {
                WebCard(onClick = null) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.l)) {
                        IconBadge(WebIcons.Bookmark, size = 52.dp)
                        Text(stringResource(Res.string.web_saved_empty), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                    }
                }
            }
        }
        rows(items, key = { it.url }) { AnnouncementCard(it.title, it.dateText, onClick = { actions.open(it.url, it.title, it.dateText) }, modifier = Modifier.pageSide(), icon = WebIcons.BookmarkOn) }
    }
}

@Composable
private fun TextCard(heading: String?, dateText: String?, blocks: List<TextBlock>) {
    WebCard(onClick = null) {
        SelectionContainer {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                if (!dateText.isNullOrBlank()) Chip(dateText, icon = WebIcons.Calendar)
                if (heading != null) {
                    Text(heading, style = MaterialTheme.typography.headlineSmall, color = KestelWebColors.Main, modifier = Modifier.semantics { heading() })
                }
                blocks.forEach { BlockText(it) }
            }
        }
    }
}

@Composable
private fun BlockText(block: TextBlock) = LinkedText(
    block.text,
    style = if (block.heading) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyLarge,
    color = if (block.heading) KestelWebColors.Main else KestelWebColors.Text,
    modifier = if (block.heading) Modifier.semantics { heading() } else Modifier,
)

/** Two cards side by side, as on the site; one per row when large text would break the names. */
private fun LazyListScope.people(people: List<PagePerson>) {
    if (people.size == 1) {
        padded("person") { PersonCard(people.single()) }
        return
    }
    people.chunked(2).forEachIndexed { i, pair ->
        padded("people$i") {
            if (LocalDensity.current.fontScale > 1.3f) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) { pair.forEach { PersonCard(it) } }
            } else {
                Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    pair.forEach { PersonCard(it, Modifier.weight(1f).fillMaxHeight()) }
                    if (pair.size == 1) Spacer(Modifier.weight(1f))
                }
            }
        }
    }
}

@Composable
private fun PersonCard(person: PagePerson, modifier: Modifier = Modifier) {
    var failed by remember(person.photoUrl) { mutableStateOf(false) }
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(Spacing.m)) {
        Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Box(Modifier.size(132.dp).clip(RoundedCornerShape(12.dp)).background(KestelWebColors.Tint), contentAlignment = Alignment.Center) {
                Icon(WebIcons.Person, null, tint = Color(0xFF8AA3BD), modifier = Modifier.size(64.dp))
                if (person.photoUrl != null && !failed) {
                    RemoteImage(
                        person.photoUrl,
                        description = null,
                        contentScale = ContentScale.Crop,
                        // Portraits: keep the head when the picture is taller than the frame.
                        alignment = Alignment.TopCenter,
                        onError = { failed = true },
                        modifier = Modifier.matchParentSize().background(Color.White),
                    )
                }
            }
            Spacer(Modifier.height(Spacing.xs))
            Text(person.name, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Main, textAlign = TextAlign.Center)
            person.detail?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), textAlign = TextAlign.Center) }
        }
    }
}

@Composable
private fun PlaceCard(place: PagePlace) {
    val actions = LocalWebActions.current
    WebCard(onClick = { actions.open(place.url, place.title, null) }, padding = PaddingValues(10.dp)) {
        NewsPhoto(place.imageUrl, Modifier.fillMaxWidth().aspectRatio(1.8f).clip(RoundedCornerShape(12.dp)))
        Row(Modifier.padding(start = 6.dp, end = 6.dp, top = Spacing.m, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(place.title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.weight(1f))
            Icon(WebIcons.Chevron, null, tint = KestelWebColors.Main)
        }
    }
}

/** The pages under "Kestel Hakkında" and their like, by what they are about; the site's arrow for the rest. */
private fun pageIcon(title: String): ImageVector = if (SearchText.matches(title, "müdürlüğü")) directorateIcon(title) else PAGE_ICONS.firstOrNull { (word, _) -> SearchText.matches(title, word) }?.second ?: WebIcons.SubArrow

private val PAGE_ICONS = listOf(
    "tarih" to WebIcons.History, "iklim" to WebIcons.Landscape, "cografya" to WebIcons.Landscape, "ekonomi" to WebIcons.Trend,
    "kultur" to WebIcons.Event, "tasima" to WebIcons.Bus, "ulasim" to WebIcons.Bus,
    "zabita" to WebIcons.Police, "banka" to WebIcons.Payment, "mali" to WebIcons.Report, "faaliyet" to WebIcons.Report, "misyon" to WebIcons.Flag,
    "ic kontrol" to WebIcons.Checklist, "strateji" to WebIcons.Trend, "logo" to WebIcons.Photos, "afad" to WebIcons.Assembly, "risk" to WebIcons.Shield,
    "kalite" to WebIcons.Verified, "ihale" to WebIcons.Tender, "iletisim" to WebIcons.Call, "link" to WebIcons.Link,
    "evlilik" to Art.Rings, "cenaze" to WebIcons.Document, "asker" to WebIcons.Shield,
)

@Composable
private fun LinkRows(links: List<PageLink>, icon: androidx.compose.ui.graphics.vector.ImageVector) {
    val actions = LocalWebActions.current
    RowGroup(links) { link ->
        MenuRow(link.label, if (icon == WebIcons.SubArrow) pageIcon(link.label) else icon, external = Routes.forUrl(link.url, link.title) == null, onClick = { actions.open(link.url, link.title, null) })
    }
}

@Composable
private fun TableRows(table: PageTable) {
    table.rows.forEachIndexed { i, row ->
        if (i > 0) HorizontalDivider(color = Color(0xFFE6EBF0))
        TableRow(table.headers, row)
    }
}

/** A wide table does not fit a phone: every row becomes "column: value" lines. */
@Composable
private fun TableRow(headers: List<String>, row: List<String>) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        row.forEachIndexed { i, value ->
            if (value.isBlank()) return@forEachIndexed
            Column {
                headers.getOrNull(i)?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.labelMedium, color = Color(0xFF56616C)) }
                Text(value, style = MaterialTheme.typography.bodyLarge, color = KestelWebColors.Text)
            }
        }
    }
}
