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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Place
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.rememberDrawerState
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.runtime.LaunchedEffect
import app.kestelim.data.remote.ApiResult
import app.kestelim.web.source.SearchHit
import app.kestelim.web.source.ArticleKind
import app.kestelim.web.source.ArticleRef
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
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
import androidx.compose.ui.unit.sp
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
    const val SEARCH = "w/search"
    const val ARTICLE = "w/article/{section}/{slug}"
    const val ANNOUNCEMENTS = "w/announcements"
    const val TENDERS = "w/tenders"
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
    showSplash: Boolean = true,
) {
    KestelWebTheme(darkTheme = false) {
        val browser = rememberSystemInAppBrowser()
        var splash by remember { mutableStateOf(showSplash) }
        LaunchedEffect(Unit) {
            if (splash) {
                delay(1_200)
                splash = false
            }
        }
        CompositionLocalProvider(LocalInAppBrowser provides browser, LocalPageBrowser provides browser) {
            Box(modifier) {
                WebNav(content, clock, InAppBrowserSubmitter(browser), navController, Modifier.fillMaxSize())
                AnimatedVisibility(visible = splash, enter = fadeIn(), exit = fadeOut(tween(400))) { WebSplash() }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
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
    // Only what the home page needs is read at start (polite to the site, K-180); other pages load when opened.
    val news = viewModel(key = "news") { WebContentViewModel(clock) { content.news() } }
    val announcements = viewModel(key = "ann") { WebContentViewModel(clock) { content.announcements() } }
    val go: (String) -> Unit = { nav.navigate(it) }
    val drawer = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val browser = LocalInAppBrowser.current
    val openMenu: () -> Unit = { scope.launch { drawer.open() } }
    val onTab = route in WebTab.entries.map { it.route }

    // News and announcement pages open inside the app; every other address goes to the browser.
    val opener = remember(browser, nav) {
        InAppBrowser { url ->
            val article = ArticleRef.from(url)
            if (article == null) {
                browser.open(url)
            } else {
                nav.navigate("w/article/${article.kind.segment}/${article.slug}")
                true
            }
        }
    }
    CompositionLocalProvider(LocalInAppBrowser provides opener) {
        ModalNavigationDrawer(
            modifier = modifier,
            drawerState = drawer,
            gesturesEnabled = onTab,
            drawerContent = {
                ModalDrawerSheet {
                    Column(Modifier.verticalScroll(rememberScrollState()).padding(vertical = Spacing.l)) {
                        Row(Modifier.padding(horizontal = Spacing.l), verticalAlignment = Alignment.CenterVertically) {
                            BrandAssets.Logo(size = 40.dp)
                            Spacer(Modifier.width(Spacing.m))
                            Text("KESTELİM", style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
                        }
                        SITE_GROUPS.forEach { (title, items) ->
                            Text(stringResource(title), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = Spacing.l, vertical = Spacing.s))
                            items.forEach { item ->
                                NavigationDrawerItem(
                                    label = { Text(stringResource(item.title)) },
                                    selected = false,
                                    onClick = {
                                        scope.launch { drawer.close() }
                                        when (val t = item.target) {
                                            is Target.Screen -> nav.navigate(t.route)
                                            is Target.Page -> browser.open(t.url)
                                        }
                                    },
                                    modifier = Modifier.padding(horizontal = Spacing.s),
                                )
                            }
                        }
                    }
                }
            },
        ) {
            Scaffold(
                contentWindowInsets = WindowInsets(0),
                topBar = { if (onTab) WebTopBar(onMenu = openMenu, onSearch = { nav.navigate(Routes.SEARCH) }) },
                bottomBar = {
                    if (onTab) {
                        WebBottomBar(selected = route) { tab ->
                            nav.navigate(tab.route) {
                                popUpTo(WebTab.HOME.route)
                                launchSingleTop = true
                            }
                        }
                    }
                },
            ) { padding ->
                NavHost(
                    nav,
                    startDestination = WebTab.HOME.route,
                    modifier = Modifier.padding(padding),
                    enterTransition = { fadeIn(tween(220)) + slideInHorizontally(tween(220)) { it / 12 } },
                    exitTransition = { fadeOut(tween(160)) },
                    popEnterTransition = { fadeIn(tween(220)) },
                    popExitTransition = { fadeOut(tween(160)) + slideOutHorizontally(tween(160)) { it / 12 } },
                ) {
                    composable(WebTab.HOME.route) { WebHomeScreen(news, announcements, onOpen = go) }
                    composable(WebTab.NEWS.route) {
                        val tenders = viewModel(key = "ten") { WebContentViewModel(clock) { content.tenderCategories() } }
                        val plans = viewModel(key = "plans") { WebContentViewModel(clock) { content.zoningPlans() } }
                        NewsAndAnnouncementsScreen(news, announcements, tenders, plans)
                    }
                    composable(WebTab.SERVICES.route) { WebServicesScreen(go) }
                    composable(WebTab.MUNICIPALITY.route) { WebMunicipalityScreen(go) }
                    composable(WebTab.CONTACT.route) { WebContactScreen(go) }
                    composable(Routes.SEARCH) { WebSearchScreen(content::search, onBack = nav::popBackStack) }
                    composable(Routes.ANNOUNCEMENTS) {
                        WebScaffold(stringResource(Res.string.web_tab_announcements), nav::popBackStack) {
                            LinkList(announcements, Modifier.padding(it), announcementStyle = true)
                        }
                    }
                    composable(Routes.TENDERS) {
                        val tenders = viewModel(key = "ten") { WebContentViewModel(clock) { content.tenderCategories() } }
                        WebScaffold(stringResource(Res.string.web_tab_tenders), nav::popBackStack) { LinkList(tenders, Modifier.padding(it)) }
                    }
                    composable(Routes.REQUEST) {
                        WebScaffold(stringResource(Res.string.web_item_request), nav::popBackStack) { RequestScreen(submitter, Modifier.padding(it)) }
                    }
                    composable(Routes.ARTICLE) { entry ->
                        val ref = ArticleRef.of(
                            entry.savedStateHandle.get<String>("section").orEmpty(),
                            entry.savedStateHandle.get<String>("slug").orEmpty(),
                        )
                        if (ref != null) {
                            val article = viewModel { WebContentViewModel(clock) { content.article(ref) } }
                            val title = if (ref.kind == ArticleKind.NEWS) Res.string.web_tab_news else Res.string.web_tab_announcements
                            WebScaffold(stringResource(title), nav::popBackStack) {
                                ArticleScreen(article, WebSources.SITE + ref.path, Modifier.padding(it))
                            }
                        }
                    }
                    composable(Routes.PHONES) {
                        val phones = viewModel(key = "tel") { WebContentViewModel(clock) { content.phoneDirectory() } }
                        WebScaffold(stringResource(Res.string.web_item_phones), nav::popBackStack) { PhoneDirectoryScreen(phones, Modifier.padding(it)) }
                    }
                    composable(Routes.FAQ) {
                        val faq = viewModel(key = "faq") { WebContentViewModel(clock) { content.faq() } }
                        WebScaffold(stringResource(Res.string.web_item_faq), nav::popBackStack) { FaqScreen(faq, Modifier.padding(it)) }
                    }
                    composable(Routes.AFAD) {
                        val afad = viewModel(key = "afad") { WebContentViewModel(clock) { content.assemblyAreas() } }
                        WebScaffold(stringResource(Res.string.web_item_afad), nav::popBackStack) { AssemblyAreasScreen(afad, Modifier.padding(it)) }
                    }
                    composable(Routes.DIRECTORATES) {
                        val directorates = viewModel(key = "dir") { WebContentViewModel(clock) { content.directorates() } }
                        WebScaffold(stringResource(Res.string.web_item_directorates), nav::popBackStack) {
                            LinkList(directorates, Modifier.padding(it))
                        }
                    }
                    composable(Routes.MUKHTARS) {
                        val mukhtars = viewModel(key = "muh") { WebContentViewModel(clock) { content.mukhtars() } }
                        WebScaffold(stringResource(Res.string.web_item_mukhtars), nav::popBackStack) { MukhtarsScreen(mukhtars, Modifier.padding(it)) }
                    }
                }
            }
        }
    }
}

/** Bottom navigation of the five tabs. */
@Composable
fun WebBottomBar(selected: String?, onSelect: (WebTab) -> Unit) {
    NavigationBar(containerColor = Color.White) {
        WebTab.entries.forEach { tab ->
            NavigationBarItem(
                selected = selected == tab.route,
                onClick = { onSelect(tab) },
                icon = { Icon(tab.icon, contentDescription = null) },
                label = { Text(stringResource(tab.label), maxLines = 1, style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp)) },
            )
        }
    }
}

/** What a menu row does: show an in-app screen or open a page of the official site / a municipal service. */
private sealed interface Target {
    data class Screen(val route: String) : Target
    data class Page(val url: String) : Target
}

private data class MenuItem(val title: StringResource, val target: Target)

// Menu groups, in the order and with the names of the site's own footer menu (docs/KESTEL-WEB-ANALIZ.md §1).
private val NEWS_TAB = Target.Screen(WebTab.NEWS.route)

private val MUNICIPALITY = listOf(
    MenuItem(Res.string.web_item_corporate, Target.Page("${ExternalSites.SITE}/sayfa/kurumsal-yapi")),
    MenuItem(Res.string.web_item_vice_mayors, Target.Page("${ExternalSites.SITE}/baskanyardimcilari")),
    MenuItem(Res.string.web_item_council_members, Target.Page("${ExternalSites.SITE}/meclisuyeleri")),
    MenuItem(Res.string.web_item_council_decisions, Target.Page("${ExternalSites.SITE}/mecliskararlari")),
    MenuItem(Res.string.web_item_encumen, Target.Page("${ExternalSites.SITE}/encumenler")),
    MenuItem(Res.string.web_item_directorates, Target.Screen(Routes.DIRECTORATES)),
    MenuItem(Res.string.web_item_former_mayors, Target.Page("${ExternalSites.SITE}/eskibaskanlar")),
    MenuItem(Res.string.web_item_org_chart, Target.Page("${ExternalSites.SITE}/organizasyonsemasi")),
    MenuItem(Res.string.web_item_mukhtars, Target.Screen(Routes.MUKHTARS)),
    MenuItem(Res.string.web_item_regulations, Target.Page("${ExternalSites.SITE}/yonetmelikler")),
    MenuItem(Res.string.web_item_kvkk, Target.Page(ExternalSites.KVKK)),
    MenuItem(Res.string.web_item_public_spot, Target.Page("${ExternalSites.SITE}/videolar/kamu-spotu/1")),
)

private val KESTEL_GROUP = listOf(
    MenuItem(Res.string.web_item_about, Target.Page(ExternalSites.ABOUT)),
    MenuItem(Res.string.web_item_mps, Target.Page("${ExternalSites.SITE}/milletvekillerimiz")),
    MenuItem(Res.string.web_item_sister_cities, Target.Page("${ExternalSites.SITE}/kardes-sehirlerimiz")),
    MenuItem(Res.string.web_item_martyrs, Target.Page("${ExternalSites.SITE}/sehitlerimiz")),
    MenuItem(Res.string.web_item_tourism_map, Target.Page("${ExternalSites.SITE}/sayfa/kestel-tarih-ve-turizm-haritasi")),
    MenuItem(Res.string.web_item_kestel_guide, Target.Page("${ExternalSites.SITE}/tarihi-merkezler/gezilecek-yerler/2")),
    MenuItem(Res.string.web_item_gallery, Target.Page("${ExternalSites.SITE}/sayfa/galeri")),
)

private val CURRENT = listOf(
    MenuItem(Res.string.web_item_pharmacy, Target.Page(ExternalSites.PHARMACIES)),
    MenuItem(Res.string.web_tab_news, NEWS_TAB),
    MenuItem(Res.string.web_tab_announcements, Target.Screen(Routes.ANNOUNCEMENTS)),
    MenuItem(Res.string.web_tab_tenders, Target.Screen(Routes.TENDERS)),
    MenuItem(Res.string.web_item_events, Target.Page(ExternalSites.EVENTS)),
    MenuItem(Res.string.web_item_guard, Target.Page(ExternalSites.GUARD)),
    MenuItem(Res.string.web_item_afad, Target.Screen(Routes.AFAD)),
)
private val PLANS_GROUP = listOf(
    MenuItem(Res.string.web_item_reports, Target.Page("${ExternalSites.SITE}/faaliyet-raporlari")),
    MenuItem(Res.string.web_item_performance, Target.Page("${ExternalSites.SITE}/sayfa/performans-programi")),
    MenuItem(Res.string.web_item_strategic, Target.Page("${ExternalSites.SITE}/sayfa/stratejik-planlar")),
    MenuItem(Res.string.web_tab_plans, NEWS_TAB),
    MenuItem(Res.string.web_item_internal_control, Target.Page("${ExternalSites.SITE}/sayfa/ic-kontrol-uyum-eylem-planlari")),
    MenuItem(Res.string.web_item_quality, Target.Page("${ExternalSites.SITE}/sayfa/kalite")),
)
private val GUIDE = listOf(
    MenuItem(Res.string.web_item_application_guides, Target.Page("${ExternalSites.SITE}/sayfa/basvuru-klavuzlari")),
    MenuItem(Res.string.web_item_hall, Target.Page(ExternalSites.HALL)),
    MenuItem(Res.string.web_item_bus_pass, Target.Page(ExternalSites.BUS_PASS)),
)
private val CONTACT_GROUP = listOf(
    MenuItem(Res.string.web_item_contact_us, Target.Page("${ExternalSites.SITE}/iletisim")),
    MenuItem(Res.string.web_item_info_access, Target.Page(ExternalSites.INFO_ACCESS)),
    MenuItem(Res.string.web_item_request, Target.Screen(Routes.REQUEST)),
    MenuItem(Res.string.web_item_phones, Target.Screen(Routes.PHONES)),
    MenuItem(Res.string.web_item_useful_links, Target.Page("${ExternalSites.SITE}/yararli-linkler")),
    MenuItem(Res.string.web_item_faq, Target.Screen(Routes.FAQ)),
)
/** Other municipal services linked from the site's header and home page. */
private val ONLINE = listOf(
    MenuItem(Res.string.web_item_adopt, Target.Page(ExternalSites.ADOPT)),
    MenuItem(Res.string.web_item_jobs, Target.Page(ExternalSites.JOBS)),
    MenuItem(Res.string.web_item_library, Target.Page(ExternalSites.LIBRARY)),
    MenuItem(Res.string.web_item_zoning_status, Target.Page(ExternalSites.ZONING_STATUS)),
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

private val SITE_GROUPS = listOf(
    Res.string.web_group_municipality to MUNICIPALITY,
    Res.string.web_group_kestel to KESTEL_GROUP,
    Res.string.web_group_current to CURRENT,
    Res.string.web_group_plans to PLANS_GROUP,
    Res.string.web_group_guide to GUIDE,
    Res.string.web_group_contact to CONTACT_GROUP,
    Res.string.web_group_online to ONLINE,
)

@Composable
fun WebServicesScreen(go: (String) -> Unit, modifier: Modifier = Modifier) = Menu(
    listOf(
        Res.string.web_group_current to CURRENT,
        Res.string.web_group_guide to GUIDE,
        Res.string.web_group_contact to CONTACT_GROUP,
        Res.string.web_group_online to ONLINE,
    ),
    go,
    modifier,
)

@Composable
fun WebMunicipalityScreen(go: (String) -> Unit, modifier: Modifier = Modifier) = Menu(
    listOf(
        Res.string.web_group_municipality to MUNICIPALITY,
        Res.string.web_group_kestel to KESTEL_GROUP,
        Res.string.web_group_plans to PLANS_GROUP,
    ),
    go,
    modifier,
)

private data class Tile(val label: StringResource, val icon: ImageVector, val target: Target)

/** The site's "HIZLI MENÜ", same entries in the same order (docs/KESTEL-WEB-ANALIZ.md §1). */
private val HOME_TILES = listOf(
    Tile(Res.string.web_item_council_members, Icons.Filled.AccountBox, Target.Page("${ExternalSites.SITE}/meclisuyeleri")),
    Tile(Res.string.web_item_council_decisions, Icons.AutoMirrored.Filled.List, Target.Page("${ExternalSites.SITE}/mecliskararlari")),
    Tile(Res.string.web_item_about, Icons.Filled.Info, Target.Page(ExternalSites.ABOUT)),
    Tile(Res.string.web_item_pharmacy, Icons.Filled.Add, Target.Page(ExternalSites.PHARMACIES)),
    Tile(Res.string.web_tab_news, Icons.Filled.Email, Target.Screen(WebTab.NEWS.route)),
    Tile(Res.string.web_tab_announcements, Icons.Filled.Notifications, Target.Screen(Routes.ANNOUNCEMENTS)),
    Tile(Res.string.web_item_events, Icons.Filled.DateRange, Target.Page(ExternalSites.EVENTS)),
    Tile(Res.string.web_item_guard, Icons.Filled.Person, Target.Page(ExternalSites.GUARD)),
    Tile(Res.string.web_item_afad, Icons.Filled.Warning, Target.Screen(Routes.AFAD)),
    Tile(Res.string.web_item_hall, Icons.Filled.Place, Target.Page(ExternalSites.HALL)),
    Tile(Res.string.web_item_bus_pass, Icons.Filled.ShoppingCart, Target.Page(ExternalSites.BUS_PASS)),
)

/** Home: hero landscape, square quick-access tiles, latest news and announcements as swipeable cards. */
@Composable
fun WebHomeScreen(
    news: WebContentViewModel<List<app.kestelim.web.source.NewsItem>>,
    announcements: WebContentViewModel<List<app.kestelim.web.source.LinkItem>>,
    onOpen: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val browser = LocalInAppBrowser.current
    val newsState by news.state.collectAsStateWithLifecycle()
    val annState by announcements.state.collectAsStateWithLifecycle()
    LazyColumn(modifier.fillMaxSize().background(KestelWebColors.Surface), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { HeroBanner(stringResource(Res.string.web_hero_title), stringResource(Res.string.web_hero_subtitle)) }
        item { SectionHeader(stringResource(Res.string.web_home_quick)) }
        item {
            TileGrid(HOME_TILES) { tile, m ->
                QuickTile(stringResource(tile.label), tile.icon, modifier = m, onClick = {
                    when (val t = tile.target) {
                        is Target.Screen -> onOpen(t.route)
                        is Target.Page -> browser.open(t.url)
                    }
                })
            }
        }
        item { SectionHeader(stringResource(Res.string.web_home_latest), onSeeAll = { onOpen(WebTab.NEWS.route) }) }
        item {
            val latest = newsState.content?.take(6).orEmpty()
            if (latest.isEmpty()) {
                if (newsState.isLoading) SkeletonCard(Modifier.padding(horizontal = Spacing.l), 220.dp)
                else Text(stringResource(Res.string.web_home_news_unavailable), Modifier.padding(horizontal = Spacing.l), style = MaterialTheme.typography.bodyMedium)
            } else {
                LazyRow(contentPadding = PaddingValues(horizontal = Spacing.l), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    items(latest, key = { it.url }) { n ->
                        NewsCard(n.title, null, n.dateText, n.imageUrl, onClick = { browser.open(n.url) }, modifier = Modifier.width(290.dp))
                    }
                }
            }
        }
        item { SectionHeader(stringResource(Res.string.web_home_announcements), onSeeAll = { onOpen(WebTab.NEWS.route) }) }
        item {
            val latest = annState.content?.take(5).orEmpty()
            if (latest.isEmpty()) {
                if (annState.isLoading) SkeletonCard(Modifier.padding(horizontal = Spacing.l))
            } else {
                LazyRow(contentPadding = PaddingValues(horizontal = Spacing.l), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    items(latest, key = { it.url }) { a ->
                        AnnouncementCard(a.title, a.dateText, onClick = { browser.open(a.url) }, modifier = Modifier.width(300.dp))
                    }
                }
            }
        }
        item { Column(Modifier.padding(Spacing.l)) { IndependentNotice() } }
    }
}

/** The site's own search box ("Haber veya daha fazlasını ara…"): results come from kestel.bel.tr/arama. */
@Composable
fun WebSearchScreen(
    search: suspend (String) -> ApiResult<List<SearchHit>>,
    onBack: () -> Unit,
    initialQuery: String = "",
    debounceMs: Long = 600,
) {
    val browser = LocalInAppBrowser.current
    var query by rememberSaveable { mutableStateOf(initialQuery) }
    var state by remember { mutableStateOf<SearchState>(SearchState.Idle) }
    LaunchedEffect(query) {
        val q = query.trim()
        if (q.length < 2) {
            state = SearchState.Idle
            return@LaunchedEffect
        }
        state = SearchState.Loading
        delay(debounceMs) // wait for the user to stop typing: one polite request per pause
        state = when (val r = search(q)) {
            is ApiResult.Success -> if (r.value.isEmpty()) SearchState.Empty else SearchState.Hits(r.value)
            is ApiResult.Failure -> SearchState.Failed
        }
    }
    WebScaffold(stringResource(Res.string.web_search), onBack) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            item {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = { Text(stringResource(Res.string.web_search_hint)) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            when (val st = state) {
                SearchState.Idle -> {}
                SearchState.Loading -> item { SkeletonCard() }
                SearchState.Empty -> item { Text(stringResource(Res.string.web_search_none), style = MaterialTheme.typography.bodyLarge) }
                SearchState.Failed -> item { Text(stringResource(Res.string.web_search_failed), style = MaterialTheme.typography.bodyLarge) }
                is SearchState.Hits -> items(st.hits, key = { it.url }) { h ->
                    WebCard(onClick = { browser.open(h.url) }) {
                        if (h.category.isNotBlank()) {
                            Text(h.category, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Text(h.title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }
}

private sealed interface SearchState {
    data object Idle : SearchState
    data object Loading : SearchState
    data object Empty : SearchState
    data object Failed : SearchState
    data class Hits(val hits: List<SearchHit>) : SearchState
}

@Composable
fun WebContactScreen(go: (String) -> Unit, modifier: Modifier = Modifier) {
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
        SectionTitle(stringResource(Res.string.web_group_contact))
        MenuRows(CONTACT_GROUP, go)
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
