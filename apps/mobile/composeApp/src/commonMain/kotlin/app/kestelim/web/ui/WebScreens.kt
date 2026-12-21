package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.web_empty
import app.kestelim.resources.web_faq_hint
import app.kestelim.resources.web_mukhtar_hood
import app.kestelim.resources.web_tab_announcements
import app.kestelim.resources.web_tab_news
import app.kestelim.resources.web_tab_plans
import app.kestelim.resources.web_tab_tenders
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.FaqItem
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.LinkItem
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.TableContent
import org.jetbrains.compose.resources.stringResource

// ---------- Haber & Duyuru (tabs) ----------

@Composable
fun NewsAndAnnouncementsScreen(
    news: WebContentViewModel<List<NewsItem>>,
    announcements: WebContentViewModel<List<LinkItem>>,
    tenders: WebContentViewModel<List<LinkItem>>,
    plans: WebContentViewModel<List<LinkItem>>,
    modifier: Modifier = Modifier,
) {
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val titles = listOf(
        stringResource(Res.string.web_tab_news),
        stringResource(Res.string.web_tab_announcements),
        stringResource(Res.string.web_tab_tenders),
        stringResource(Res.string.web_tab_plans),
    )
    Column(modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = tab) {
            titles.forEachIndexed { i, t ->
                Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t, maxLines = 2, overflow = TextOverflow.Ellipsis) })
            }
        }
        when (tab) {
            0 -> NewsList(news)
            1 -> LinkList(announcements, "${WebSources.SITE}/duyurular")
            2 -> LinkList(tenders, "${WebSources.SITE}/ihale-kategorileri")
            else -> LinkList(plans, "${WebSources.SITE}/imarplanlari")
        }
    }
}

object WebSources {
    const val SITE = "https://www.kestel.bel.tr"
}

@Composable
fun NewsList(viewModel: WebContentViewModel<List<NewsItem>>, modifier: Modifier = Modifier, limit: Int? = null) {
    val open = LocalInAppBrowser.current
    WebContent(viewModel, "${WebSources.SITE}/haberler", { it.firstOrNull()?.fetchedAtMs }, modifier) { items ->
        val shown = if (limit != null) items.take(limit) else items
        if (shown.isEmpty()) item { EmptyState(stringResource(Res.string.web_empty)) }
        items(shown, key = { it.url }) { n ->
            WebCard(onClick = { open.open(n.url) }) {
                n.imageUrl?.let {
                    RemoteImage(
                        url = it,
                        description = null,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxWidth().height(160.dp),
                    )
                    Spacer(Modifier.height(Spacing.s))
                }
                if (n.dateText.isNotBlank()) {
                    Text(n.dateText, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(n.title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                if (n.summary.isNotBlank()) {
                    Spacer(Modifier.height(Spacing.xs))
                    Text(n.summary, style = MaterialTheme.typography.bodyMedium, maxLines = 4, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

/** Announcements, tender categories, zoning plans and directorates: titled links that open the site's page. */
@Composable
fun LinkList(viewModel: WebContentViewModel<List<LinkItem>>, sourceUrl: String, modifier: Modifier = Modifier) {
    val open = LocalInAppBrowser.current
    WebContent(viewModel, sourceUrl, { it.firstOrNull()?.fetchedAtMs }, modifier) { items ->
        if (items.isEmpty()) item { EmptyState(stringResource(Res.string.web_empty)) }
        items(items, key = { it.url }) { l ->
            WebCard(onClick = { open.open(l.url) }) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Column(Modifier.weight(1f)) {
                        Text(l.title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                        l.dateText?.let { Text(it, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                    }
                    androidx.compose.material3.Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null)
                }
            }
        }
    }
}

// ---------- Muhtarlıklar, telefon rehberi, SSS, AFAD ----------

@Composable
fun MukhtarsScreen(viewModel: WebContentViewModel<List<MukhtarItem>>, modifier: Modifier = Modifier) {
    val open = LocalInAppBrowser.current
    WebContent(viewModel, "${WebSources.SITE}/muhtarliklar", { it.firstOrNull()?.fetchedAtMs }, modifier) { items ->
        items(items, key = { it.url }) { m ->
            WebCard(onClick = { open.open(m.url) }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(m.name, style = MaterialTheme.typography.titleMedium)
                        Text(stringResource(Res.string.web_mukhtar_hood, m.neighborhood), style = MaterialTheme.typography.bodyMedium)
                        m.phone?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                    }
                    m.phone?.let { CallButton(it) }
                }
            }
        }
    }
}

@Composable
fun PhoneDirectoryScreen(viewModel: WebContentViewModel<List<PhoneEntry>>, modifier: Modifier = Modifier) {
    WebContent(viewModel, "${WebSources.SITE}/sayfa/telefon-rehberi", { it.firstOrNull()?.fetchedAtMs }, modifier) { items ->
        items(items, key = { it.name }) { e ->
            WebCard(onClick = null) {
                Text(e.name, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                e.phones.forEach { p ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(p, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        CallButton(p)
                    }
                }
            }
        }
    }
}

@Composable
fun FaqScreen(viewModel: WebContentViewModel<List<FaqItem>>, modifier: Modifier = Modifier) {
    WebContent(viewModel, "${WebSources.SITE}/sss", { it.firstOrNull()?.fetchedAtMs }, modifier) { items ->
        item { Text(stringResource(Res.string.web_faq_hint), style = MaterialTheme.typography.bodyMedium) }
        items(items, key = { it.question }) { f ->
            var open by rememberSaveable(f.question) { mutableStateOf(false) }
            WebCard(onClick = { open = !open }) {
                Text(f.question, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                if (open) {
                    Spacer(Modifier.height(Spacing.s))
                    Text(f.answer, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
    }
}

/** AFAD assembly areas exactly as published: each row a card, each column "heading: value". */
@Composable
fun AssemblyAreasScreen(viewModel: WebContentViewModel<TableContent>, modifier: Modifier = Modifier) {
    WebContent(viewModel, "${WebSources.SITE}/sayfa/afad", { it.fetchedAtMs }, modifier) { table ->
        items(table.rows, key = { it.joinToString("|") }) { row ->
            WebCard(onClick = null) {
                row.forEachIndexed { i, cell ->
                    if (cell.isBlank()) return@forEachIndexed
                    val head = table.headers.getOrNull(i).orEmpty()
                    if (i == 1) {
                        Text(cell, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                    } else if (i > 1) {
                        Text("$head: $cell", style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    }
}
