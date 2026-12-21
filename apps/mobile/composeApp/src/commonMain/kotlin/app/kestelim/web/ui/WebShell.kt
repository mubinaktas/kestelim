package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.AccountBox
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.compose.foundation.lazy.items
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.Res
import app.kestelim.resources.*
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import app.kestelim.web.request.InAppBrowserSubmitter
import app.kestelim.web.request.RequestField
import app.kestelim.web.request.RequestSubmitter
import app.kestelim.web.source.KestelWebContent
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** Bottom tabs, from docs/KESTEL-WEB-ANALIZ.md §7. */
enum class WebTab(val route: String, val label: StringResource, val icon: ImageVector) {
    HOME("w/home", Res.string.web_nav_home, Icons.Filled.Home),
    NEWS("w/news", Res.string.web_nav_news, Icons.Filled.Notifications),
    SERVICES("w/services", Res.string.web_nav_services, Icons.AutoMirrored.Filled.List),
    MUNICIPALITY("w/municipality", Res.string.web_nav_municipality, Icons.Filled.AccountBox),
    CONTACT("w/contact", Res.string.web_nav_contact, Icons.Filled.Call),
}

private object Routes {
    const val REQUEST = "w/request"
    const val PHONES = "w/phones"
    const val FAQ = "w/faq"
    const val AFAD = "w/afad"
    const val DIRECTORATES = "w/directorates"
    const val MUKHTARS = "w/mukhtars"
}

/** The official telephone and address, as published in the site's footer (docs/KESTEL-WEB-ANALIZ.md §1). */
object KestelContact {
    const val PHONE = "0224 372 10 01"
    const val FAX = "0224 372 81 82"
    const val EMAIL = "belediye@kestel.bel.tr"
    const val ADDRESS = "Kale Mah. Cuma Cad. No:1 Kestel \\ BURSA"
    const val WHATSAPP = "https://wa.me/+902243721001"
}

/** Entry point of the website-derived app (K-180). Reads everything from [content]. */
@Composable
fun WebApp(
    content: KestelWebContent,
    clock: kotlin.time.Clock,
    modifier: Modifier = Modifier,
    navController: NavHostController = rememberNavController(),
) {
    KestelWebTheme {
        val browser = rememberSystemInAppBrowser()
        CompositionLocalProvider(LocalInAppBrowser provides browser) {
            WebNav(content, clock, InAppBrowserSubmitter(browser), navController, modifier)
        }
    }
}

@Composable
private fun WebNav(
    content: KestelWebContent,
    clock: kotlin.time.Clock,
    submitter: RequestSubmitter,
    nav: NavHostController,
    modifier: Modifier,
) {
    val entry by nav.currentBackStackEntryAsState()
    val route = entry?.destination?.route
    val news = viewModel(key = "news") { WebContentViewModel(clock) { content.news() } }
    val announcements = viewModel(key = "ann") { WebContentViewModel(clock) { content.announcements() } }
    val tenders = viewModel(key = "ten") { WebContentViewModel(clock) { content.tenderCategories() } }
    val plans = viewModel(key = "plans") { WebContentViewModel(clock) { content.zoningPlans() } }
    val directorates = viewModel(key = "dir") { WebContentViewModel(clock) { content.directorates() } }
    val mukhtars = viewModel(key = "muh") { WebContentViewModel(clock) { content.mukhtars() } }
    val phones = viewModel(key = "tel") { WebContentViewModel(clock) { content.phoneDirectory() } }
    val faq = viewModel(key = "faq") { WebContentViewModel(clock) { content.faq() } }
    val afad = viewModel(key = "afad") { WebContentViewModel(clock) { content.assemblyAreas() } }
    val go: (String) -> Unit = { nav.navigate(it) }

    Scaffold(
        modifier = modifier,
        bottomBar = {
            NavigationBar {
                WebTab.entries.forEach { tab ->
                    NavigationBarItem(
                        selected = route == tab.route,
                        onClick = {
                            nav.navigate(tab.route) {
                                popUpTo(WebTab.HOME.route)
                                launchSingleTop = true
                            }
                        },
                        icon = { Icon(tab.icon, contentDescription = null) },
                        label = { Text(stringResource(tab.label), maxLines = 1) },
                    )
                }
            }
        },
    ) { padding ->
        NavHost(nav, startDestination = WebTab.HOME.route, modifier = Modifier.padding(padding)) {
            composable(WebTab.HOME.route) { WebHomeScreen(news, onOpen = go) }
            composable(WebTab.NEWS.route) {
                ScreenScaffold(stringResource(Res.string.web_nav_news), onBack = null) {
                    NewsAndAnnouncementsScreen(news, announcements, tenders, plans, Modifier.padding(it))
                }
            }
            composable(WebTab.SERVICES.route) {
                ScreenScaffold(stringResource(Res.string.web_nav_services), onBack = null) { WebServicesScreen(go, Modifier.padding(it)) }
            }
            composable(WebTab.MUNICIPALITY.route) {
                ScreenScaffold(stringResource(Res.string.web_nav_municipality), onBack = null) { WebMunicipalityScreen(go, Modifier.padding(it)) }
            }
            composable(WebTab.CONTACT.route) {
                ScreenScaffold(stringResource(Res.string.web_nav_contact), onBack = null) { WebContactScreen(Modifier.padding(it)) }
            }
            composable(Routes.REQUEST) {
                ScreenScaffold(stringResource(Res.string.web_item_request), onBack = nav::popBackStack) { RequestScreen(submitter, Modifier.padding(it)) }
            }
            composable(Routes.PHONES) {
                ScreenScaffold(stringResource(Res.string.web_item_phones), onBack = nav::popBackStack) { PhoneDirectoryScreen(phones, Modifier.padding(it)) }
            }
            composable(Routes.FAQ) {
                ScreenScaffold(stringResource(Res.string.web_item_faq), onBack = nav::popBackStack) { FaqScreen(faq, Modifier.padding(it)) }
            }
            composable(Routes.AFAD) {
                ScreenScaffold(stringResource(Res.string.web_item_afad), onBack = nav::popBackStack) { AssemblyAreasScreen(afad, Modifier.padding(it)) }
            }
            composable(Routes.DIRECTORATES) {
                ScreenScaffold(stringResource(Res.string.web_item_directorates), onBack = nav::popBackStack) {
                    LinkList(directorates, "${WebSources.SITE}/mudurlukler", Modifier.padding(it))
                }
            }
            composable(Routes.MUKHTARS) {
                ScreenScaffold(stringResource(Res.string.web_item_mukhtars), onBack = nav::popBackStack) { MukhtarsScreen(mukhtars, Modifier.padding(it)) }
            }
        }
    }
}

/** What a menu row does: show an in-app screen or open a page of the official site / a municipal service. */
private sealed interface Target {
    data class Screen(val route: String) : Target
    data class Page(val url: String) : Target
}

private data class MenuItem(val title: StringResource, val target: Target)

private val CURRENT = listOf(
    MenuItem(Res.string.web_item_pharmacy, Target.Page(ExternalSites.PHARMACIES)),
    MenuItem(Res.string.web_item_guard, Target.Page(ExternalSites.GUARD)),
    MenuItem(Res.string.web_item_afad, Target.Screen(Routes.AFAD)),
    MenuItem(Res.string.web_item_events, Target.Page(ExternalSites.EVENTS)),
)
private val GUIDE = listOf(
    MenuItem(Res.string.web_item_request, Target.Screen(Routes.REQUEST)),
    MenuItem(Res.string.web_item_phones, Target.Screen(Routes.PHONES)),
    MenuItem(Res.string.web_item_faq, Target.Screen(Routes.FAQ)),
    MenuItem(Res.string.web_item_info_access, Target.Page(ExternalSites.INFO_ACCESS)),
)
private val ONLINE = listOf(
    MenuItem(Res.string.web_item_hall, Target.Page(ExternalSites.HALL)),
    MenuItem(Res.string.web_item_zoning_status, Target.Page(ExternalSites.ZONING_STATUS)),
    MenuItem(Res.string.web_item_adopt, Target.Page(ExternalSites.ADOPT)),
    MenuItem(Res.string.web_item_jobs, Target.Page(ExternalSites.JOBS)),
    MenuItem(Res.string.web_item_library, Target.Page(ExternalSites.LIBRARY)),
)
private val MUNICIPALITY = listOf(
    MenuItem(Res.string.web_item_directorates, Target.Screen(Routes.DIRECTORATES)),
    MenuItem(Res.string.web_item_mukhtars, Target.Screen(Routes.MUKHTARS)),
    MenuItem(Res.string.web_item_about, Target.Page(ExternalSites.ABOUT)),
    MenuItem(Res.string.web_item_kvkk, Target.Page(ExternalSites.KVKK)),
)

@Composable
private fun MenuRows(items: List<MenuItem>, go: (String) -> Unit) {
    val browser = LocalInAppBrowser.current
    items.forEach { item ->
        WebCard(onClick = {
            when (val t = item.target) {
                is Target.Screen -> go(t.route)
                is Target.Page -> browser.open(t.url)
            }
        }) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                Text(stringResource(item.title), style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                if (item.target is Target.Page) Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null)
            }
        }
    }
}

@Composable
private fun Menu(groups: List<Pair<StringResource, List<MenuItem>>>, go: (String) -> Unit, modifier: Modifier) {
    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(Spacing.l),
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        groups.forEach { (title, items) ->
            item { SectionTitle(stringResource(title)) }
            item { Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) { MenuRows(items, go) } }
        }
        item { IndependentNotice() }
    }
}

@Composable
fun WebServicesScreen(go: (String) -> Unit, modifier: Modifier = Modifier) = Menu(
    listOf(
        Res.string.web_group_current to CURRENT,
        Res.string.web_group_guide to GUIDE,
        Res.string.web_group_online to ONLINE,
    ),
    go,
    modifier,
)

@Composable
fun WebMunicipalityScreen(go: (String) -> Unit, modifier: Modifier = Modifier) =
    Menu(listOf(Res.string.web_group_municipality to MUNICIPALITY), go, modifier)

/** Home: site-style header, quick menu ("Hızlı Menü" on the site), latest news. */
@Composable
fun WebHomeScreen(
    news: WebContentViewModel<List<app.kestelim.web.source.NewsItem>>,
    onOpen: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val browser = LocalInAppBrowser.current
    val state by news.state.collectAsStateWithLifecycle()
    LazyColumn(modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        item {
            Row(
                Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.primary).padding(Spacing.l),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                BrandAssets.Logo()
                Column {
                    Text(
                        stringResource(Res.string.web_home_title),
                        style = MaterialTheme.typography.headlineSmall,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                    Text(
                        stringResource(Res.string.web_home_subtitle),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                }
            }
        }
        item { SectionTitle(stringResource(Res.string.web_home_quick), Modifier.padding(horizontal = Spacing.l)) }
        item {
            Column(Modifier.padding(horizontal = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                MenuRows(listOf(GUIDE[0], GUIDE[1], CURRENT[0], CURRENT[2]), onOpen)
            }
        }
        item { SectionTitle(stringResource(Res.string.web_home_latest), Modifier.padding(horizontal = Spacing.l)) }
        val latest = state.content?.take(3).orEmpty()
        items(latest, key = { it.url }) { n ->
            Column(Modifier.padding(horizontal = Spacing.l)) {
                WebCard(onClick = { browser.open(n.url) }) {
                    if (n.dateText.isNotBlank()) {
                        Text(n.dateText, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(n.title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                }
            }
        }
        if (latest.isEmpty()) {
            item {
                Text(
                    stringResource(if (state.isLoading) Res.string.web_home_loading else Res.string.web_home_news_unavailable),
                    modifier = Modifier.padding(horizontal = Spacing.l),
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        }
        item { Column(Modifier.padding(Spacing.l)) { IndependentNotice() } }
    }
}

@Composable
fun WebContactScreen(modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    val browser = LocalInAppBrowser.current
    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        SectionTitle(stringResource(Res.string.web_contact_center))
        WebCard(onClick = null) {
            Text(stringResource(Res.string.web_contact_phone), style = MaterialTheme.typography.labelMedium)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(KestelContact.PHONE, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                CallButton(KestelContact.PHONE)
            }
            Spacer(Modifier.height(Spacing.s))
            Text(stringResource(Res.string.web_contact_email), style = MaterialTheme.typography.labelMedium)
            Text(KestelContact.EMAIL, style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(Spacing.s))
            Text(stringResource(Res.string.web_contact_address), style = MaterialTheme.typography.labelMedium)
            Text(KestelContact.ADDRESS, style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(Spacing.s))
            Text(stringResource(Res.string.web_contact_fax), style = MaterialTheme.typography.labelMedium)
            Text(KestelContact.FAX, style = MaterialTheme.typography.bodyLarge)
        }
        PrimaryButton(
            text = stringResource(Res.string.web_contact_whatsapp),
            onClick = { runCatching { uri.openUri(KestelContact.WHATSAPP) } },
            modifier = Modifier.fillMaxWidth(),
        )
        Text(stringResource(Res.string.web_contact_source), style = MaterialTheme.typography.bodySmall)
        IndependentNotice()
    }
}

/** "İstek ve Öneri": shows what the site's form asks, then opens that form on the municipality's own page (K-182). */
@Composable
fun RequestScreen(submitter: RequestSubmitter, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        InfoBanner(
            title = stringResource(Res.string.web_request_emergency),
            tone = StatusTone.ERROR,
        )
        Text(stringResource(Res.string.web_request_intro), style = MaterialTheme.typography.bodyLarge)
        SectionTitle(stringResource(Res.string.web_request_fields))
        WebCard(onClick = null) {
            RequestField.entries.forEach { f ->
                Row(Modifier.fillMaxWidth().padding(vertical = Spacing.xs), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(stringResource(f.label), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                    Text(
                        stringResource(if (f.required) Res.string.web_request_required else Res.string.web_request_optional),
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
        Text(stringResource(Res.string.web_request_privacy), style = MaterialTheme.typography.bodyMedium)
        PrimaryButton(
            text = stringResource(Res.string.web_request_open),
            onClick = { submitter.start() },
            modifier = Modifier.fillMaxWidth(),
        )
        IndependentNotice()
    }
}

/** "Resmî uygulama değildir" (CLAUDE.md §12): on every top-level screen's foot. */
@Composable
fun IndependentNotice() {
    InfoBanner(title = stringResource(Res.string.web_independent_title), tone = StatusTone.INFO, body = stringResource(Res.string.web_independent_body))
}
