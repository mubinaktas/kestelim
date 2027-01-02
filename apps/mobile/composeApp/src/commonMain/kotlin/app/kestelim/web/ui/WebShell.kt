package app.kestelim.web.ui

import androidx.compose.foundation.layout.widthIn
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.ui.backhandler.BackHandler
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.text.style.TextOverflow
import app.kestelim.web.source.SpotKind
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Density
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.scrollable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import androidx.savedstate.read
import app.kestelim.core.ExternalLinks
import app.kestelim.core.deeplink.AppLink
import app.kestelim.core.deeplink.LinkScreen
import app.kestelim.core.deeplink.PendingDeepLink
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.rememberLocationProvider
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.resources.action_retry
import app.kestelim.resources.web_about_title
import app.kestelim.resources.web_alerts
import app.kestelim.resources.web_event
import app.kestelim.resources.web_events_coming
import app.kestelim.resources.web_events_past
import app.kestelim.resources.web_home_adopt_sub
import app.kestelim.resources.web_home_library_sub
import app.kestelim.resources.web_item_adopt
import app.kestelim.resources.web_library_rules
import app.kestelim.resources.web_new_count
import app.kestelim.resources.web_other_news
import app.kestelim.resources.web_project
import app.kestelim.resources.web_saved_title
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import app.kestelim.web.request.ReportSender
import app.kestelim.web.source.BusLines
import app.kestelim.web.source.EventDates
import app.kestelim.web.source.EventItem
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.KestelWebFetcher
import app.kestelim.web.source.LinkItem
import app.kestelim.web.source.MapGuide
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MayorProfile
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.NewsAlerts
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.Occasion
import app.kestelim.web.source.Occasions
import app.kestelim.web.source.PageLink
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.QuickChoice
import app.kestelim.web.source.ServicePages
import app.kestelim.web.source.TourismMap
import kotlin.math.abs
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** Bottom tabs, from docs/KESTEL-WEB-ANALIZ.md §7. */
enum class WebTab(val route: String, val label: StringResource, val icon: ImageVector) {
    HOME("w/home", Res.string.web_nav_home, WebIcons.Home),
    NEWS("w/news", Res.string.web_nav_news, WebIcons.Newspaper),
    SERVICES("w/services", Res.string.web_nav_services, WebIcons.Apps),
    MUNICIPALITY("w/municipality", Res.string.web_nav_municipality, WebIcons.Building),
    CONTACT("w/contact", Res.string.web_nav_contact, WebIcons.Call),
    EXPLORE("w/explore", Res.string.web_explore_tab, WebIcons.Compass),
}

/** The four at the bottom, around the button that reports something (K-285). News and contact are reached from the home page and "Belediyemiz". */
internal val BAR_TABS = listOf(WebTab.HOME, WebTab.EXPLORE, WebTab.SERVICES, WebTab.MUNICIPALITY)

internal object Routes {
    const val REQUEST = "w/request"
    const val PHONES = "w/phones"
    const val FAQ = "w/faq"
    const val AFAD = "w/afad"
    const val DIRECTORATES = "w/directorates"
    const val MUKHTARS = "w/mukhtars"
    const val MAYOR = "w/mayor"
    const val MAYOR_PHOTOS = "w/mayor/photos"
    const val ORG_CHART = "w/org"
    const val PUBLIC_SPOTS = "w/spots"
    const val HALLS = "w/halls"
    const val LIBRARY = "w/library"
    const val EVENTS = "w/events"
    const val PROJECTS = "w/projects"
    const val ANIMALS = "w/animals"
    const val PHARMACIES = "w/pharmacies"
    const val BOOKINGS = "w/bookings"
    const val SPORTS = "w/sports"
    const val COURSES = "w/courses"
    const val JOBS = "w/jobs"
    const val SUPPORT = "w/support"
    const val LIFE = "w/life"
    const val LIFE_TOPIC = "w/life/{topic}"
    const val ASK = "w/ask"
    const val TOURISM_MAP = "w/map"
    const val CITY_MAP = "w/city"
    /** The map with something already chosen, see [MapLink]. */
    const val CITY_MAP_AT = "w/city-at/{show}"
    const val REQUEST_AT = "w/request-at/{spot}"
    const val TOURS = "w/tours"
    const val TRANSPORT = "w/transport"
    const val VISITED = "w/visited"
    const val SENT = "w/sent"
    const val PLACE = "w/place/{place}"
    const val MY_PLACE = "w/my-place"
    const val MARTYRS = "w/martyrs"
    const val WEATHER = "w/weather"
    const val PRAYERS = "w/prayers"
    const val QUAKES = "w/quakes"
    const val QUICK_EDIT = "w/quick"
    const val EMERGENCY = "w/emergency"
    const val MARKETS = "w/markets"
    const val DAYS = "w/days"
    const val GALLERY = "w/gallery"
    const val SAVED = "w/saved"
    const val ABOUT = "w/about"
    const val ALERTS = "w/alerts"
    const val SEARCH = "w/search"
    const val NEWS = "w/news?tab={tab}"
    const val PAGE = "w/page?url={url}&title={title}&date={date}"

    /** The page of a village or neighbourhood. */
    fun place(place: MapPlace) = "w/place/${TourismMap.ALL.indexOf(place)}"

    /** All places of one kind, the nearest first (K-284). */
    const val NEAR = "w/near/{kind}"
    fun near(kind: SpotKind) = "w/near/${kind.name}"

    fun cityMap(show: String) = "w/city-at/${enc(show)}"

    /** The report form with its spot, "latitude,longitude", already marked. */
    fun requestAt(spot: String) = "w/request-at/${enc(spot)}"

    fun news(tab: NewsTab) = "w/news?tab=${tab.ordinal}"

    /** Pages that are a form, an embedded service or a video list on the site: only its own page can show them. */
    private val SITE_ONLY = listOf(
        "/iletisim", "/bilgiedinme",
        "/videolar", "/yararli-linkler/",
    )

    /** The app screen that shows [url], or null when only the browser can. */
    fun forUrl(url: String, title: String = "", date: String? = null): String? {
        when (url) {
            ExternalSites.LIBRARY -> return LIBRARY
            ExternalSites.EVENTS, ExternalSites.EVENTS_CALENDAR -> return EVENTS
            ExternalSites.PROJECTS -> return PROJECTS
            ExternalSites.ADOPT -> return ANIMALS
        }
        // A page of the site that links to the state's city guide leads to the app's own map as well (K-253).
        if (url.startsWith(ExternalSites.CITY_GUIDE.substringBefore('#'))) return CITY_MAP
        if (!KestelWebFetcher.isAllowed(url) || PageLink(title, url).isDocument) return null
        // "?page=2" of a list is a page of its own; only the first page has a screen made for it.
        val path = url.removePrefix(WebSources.SITE).trimEnd('/')
        val own = url.startsWith(WebSources.SITE) || ServicePages.isEvent(url) || ServicePages.isProject(url) ||
            ServicePages.isAnimal(url) || ServicePages.isCare(url) || url == ServicePages.LIBRARY_RULES
        return when {
            !own -> null
            path == "/organizasyonsemasi" -> ORG_CHART
            path == "/rezervasyon" -> HALLS
            path == "/videolar/kamu-spotu/1" -> PUBLIC_SPOTS
            path == "/sehitlerimiz" -> MARTYRS
            path in listOf("/sayfa/galeri", "/fotograflar", "/fotograflar/kestel/58", "/videolarkategori") -> GALLERY
            path.isEmpty() || SITE_ONLY.any { path.startsWith(it) } || path.startsWith("/upload/") -> null
            path == "/haberler" -> news(NewsTab.NEWS)
            path == "/duyurular" -> news(NewsTab.ANNOUNCEMENTS)
            path == "/ihale-kategorileri" -> news(NewsTab.TENDERS)
            path == "/imarplanlari" -> news(NewsTab.PLANS)
            path == "/mudurlukler" -> DIRECTORATES
            path == "/muhtarliklar" -> MUKHTARS
            path == "/sss" -> FAQ
            path == "/istekveoneri" -> REQUEST
            path == "/sayfa/telefon-rehberi" -> PHONES
            path == "/sayfa/afad" -> AFAD
            path == "/sayfa/nobetci-eczaneler" -> PHARMACIES
            path == "/sayfa/kestel-tarih-ve-turizm-haritasi" -> TOURISM_MAP
            path == "/sayfa/toplu-tasima" -> TRANSPORT
            else -> "w/page?url=${enc(url)}&title=${enc(title)}&date=${enc(date.orEmpty())}"
        }
    }

    private fun enc(text: String) = ExternalLinks.percentEncode(text)

    /** The screen an address or home-screen shortcut opens (K-200); null opens the app as usual. */
    fun forLink(link: AppLink): String? = if (link is AppLink.SitePage) forUrl(WebSources.SITE + link.path) else when ((link as? AppLink.Screen)?.screen) {
        LinkScreen.ANNOUNCEMENTS -> news(NewsTab.ANNOUNCEMENTS)
        LinkScreen.MY_COMPLAINTS -> REQUEST
        LinkScreen.PHARMACIES -> PHARMACIES
        LinkScreen.CONTACTS -> PHONES
        LinkScreen.LIBRARY -> LIBRARY
        LinkScreen.EVENTS -> EVENTS
        LinkScreen.MARKETS -> MARKETS
        LinkScreen.WEATHER -> WEATHER
        LinkScreen.DAYS -> DAYS
        LinkScreen.NEIGHBORHOODS -> MUKHTARS
        else -> null
    }

    /** Is [route] the first page of [tab]? */
    fun isTabRoot(route: String, tab: WebTab) = route == if (tab == WebTab.NEWS) NEWS else tab.route

    /** The bottom tab a screen belongs to, so the user always sees where they are. */
    fun tabOf(route: String?, url: String = ""): WebTab? = when (route) {
        WebTab.HOME.route, WEATHER, PRAYERS, QUAKES, QUICK_EDIT, MY_PLACE, NEWS, SAVED -> WebTab.HOME
        PAGE -> pageTab(url)
        WebTab.EXPLORE.route, NEAR, AFAD, CITY_MAP, CITY_MAP_AT, TOURISM_MAP, TOURS, VISITED, PLACE, MARKETS -> WebTab.EXPLORE
        WebTab.SERVICES.route, REQUEST, PHONES, FAQ, HALLS, LIBRARY, EVENTS, PROJECTS, ANIMALS, PHARMACIES, BOOKINGS, SPORTS, COURSES, JOBS, SUPPORT, LIFE, LIFE_TOPIC, ASK, EMERGENCY, DAYS, TRANSPORT, REQUEST_AT, SENT -> WebTab.SERVICES
        WebTab.MUNICIPALITY.route, DIRECTORATES, MUKHTARS, MAYOR, MAYOR_PHOTOS, ORG_CHART, PUBLIC_SPOTS, MARTYRS, GALLERY, WebTab.CONTACT.route -> WebTab.MUNICIPALITY
        else -> null
    }
}

private fun pageTab(url: String): WebTab = when {
    // An event, an animal, a care article or the library's rules.
    !url.startsWith(WebSources.SITE) -> WebTab.SERVICES
    listOf("/haberler/", "/duyurular/", "/ihale", "/imarplani/").any { it in url } -> WebTab.HOME
    listOf("/faaliyet", "/yararli", "basvuru", "islemleri", "asker", "banka-hesap", "zabita").any { it in url } -> WebTab.SERVICES
    else -> WebTab.MUNICIPALITY
}

/** The official telephone and address, as published in the site's footer (docs/KESTEL-WEB-ANALIZ.md §1). */
object KestelContact {
    const val PHONE = "0224 372 10 01"
    const val FAX = "0224 372 81 82"
    const val EMAIL = "belediye@kestel.bel.tr"
    const val ADDRESS = "Kale Mah. Cuma Cad. No:1, Kestel / Bursa"
    /** What the map app is asked for: the site publishes the address, not the coordinates. */
    const val MAP_QUERY = "Kestel Belediyesi, Kale Mah. Cuma Cad. No:1 Kestel Bursa"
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
    intro: IntroState? = null,
    links: PendingDeepLink? = null,
    version: String? = null,
    alerts: NewsAlerts? = null,
    sender: ReportSender? = null,
    /** Only tests bring their own. */
    location: LocationProvider? = null,
) {
    KestelWebTheme(darkTheme = false) {
        val browser = rememberSystemInAppBrowser()
        // Saveable: rotating the phone does not show the splash again.
        var splash by rememberSaveable { mutableStateOf(showSplash) }
        CompositionLocalProvider(LocalInAppBrowser provides browser) {
            Box(modifier) {
                WebNav(content, clock, navController, links, version, alerts, sender, location ?: rememberLocationProvider(), Modifier.fillMaxSize())
                val introOpen = intro?.open?.collectAsStateWithLifecycle()?.value == true
                AnimatedVisibility(visible = introOpen, enter = fadeIn(), exit = fadeOut(tween(300))) { IntroScreen(onDone = { intro?.finish() }) }
                AnimatedVisibility(visible = splash, enter = EnterTransition.None, exit = fadeOut(tween(400)) + scaleOut(tween(400), 1.08f)) { Opening(onDone = { splash = false }) }
            }
        }
    }
}

@Composable
private fun WebNav(
    content: KestelWebContent,
    clock: kotlin.time.Clock,
    nav: NavHostController,
    links: PendingDeepLink?,
    version: String?,
    alerts: NewsAlerts?,
    sender: ReportSender?,
    location: LocationProvider,
    modifier: Modifier,
) {
    val where = rememberWhereabouts(location, content.locating)
    val entry by nav.currentBackStackEntryAsState()
    val route = entry?.destination?.route
    // The day's look (K-259); one chosen in "Önemli Günler" is shown until it is closed.
    val ticking = rememberNow(clock)
    val todays by remember { derivedStateOf { Occasions.on(KestelTime.date(Instant.fromEpochMilliseconds(ticking.value))) } }
    var trial by remember { mutableStateOf<Occasion?>(null) }
    val occasion = trial ?: todays
    // Only what the home page needs is read at start (polite to the site, K-180); other pages load when opened.
    val news = viewModel(key = "news") { WebContentViewModel(clock) { content.news() } }
    val announcements = viewModel(key = "ann") { WebContentViewModel(clock) { content.announcements() } }
    val weather = viewModel(key = "weather") { WebContentViewModel(clock) { content.weather() } }
    val drawer = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val browser = LocalInAppBrowser.current
    var paying by remember { mutableStateOf(false) }
    val topTaps = remember { MutableSharedFlow<Unit>(extraBufferCapacity = 1) }

    fun openTab(tab: WebTab, to: String = tab.route) = nav.navigate(to) {
        popUpTo(WebTab.HOME.route)
        launchSingleTop = true
    }
    fun go(to: String) = if (to.startsWith(WebTab.NEWS.route)) openTab(WebTab.NEWS, to) else nav.navigate(to) { launchSingleTop = true }
    val open: (Target) -> Unit = { target ->
        when (target) {
            is Target.Screen -> go(target.route)
            is Target.Page -> Routes.forUrl(target.url, target.title)?.let(::go) ?: browser.open(target.url)
            Target.Payment -> if (!paying) {
                paying = true
                scope.launch {
                    // If the address cannot be read, the site's own home page has the same button.
                    val opened = content.paymentUrl()?.let { browser.open(it) } ?: false
                    if (!opened) browser.open(ExternalSites.SITE)
                    paying = false
                }
            }
        }
    }
    val uri = LocalUriHandler.current
    val openLink: (GuideLink) -> Unit = { l ->
        when {
            l.to == Asker.PAY -> open(Target.Payment)
            l.to.startsWith("tel:") -> runCatching { uri.openUri(ExternalLinks.tel(l.to.removePrefix("tel:"))) }
            l.to.startsWith("w/") -> open(Target.Screen(l.to))
            else -> open(Target.Page(l.to, l.label))
        }
    }
    val actions = remember(nav, browser) {
        WebActions(
            back = { nav.popBackStack() },
            open = { url, title, date -> content.marks.opened(url); Routes.forUrl(url, title, date)?.let(::go) ?: browser.open(url) },
            map = { go(Routes.cityMap(it)) },
        )
    }

    // A long press on the app's icon, or a kestelim:// address (K-200). It waits until the first screen stands.
    val link = links?.link?.collectAsStateWithLifecycle()?.value
    LaunchedEffect(link, entry != null) {
        if (link != null && entry != null) {
            if (link is AppLink.SitePage) content.marks.opened(WebSources.SITE + link.path)
            links.take()?.let(Routes::forLink)?.let(::go)
        }
    }

    if (alerts != null) KeepPlanned(alerts)

    val local = KestelTime.local(Instant.fromEpochMilliseconds(ticking.value))
    val head = Head(
        heroSky(weather.state.collectAsStateWithLifecycle().value.content, ticking.value, local.hour), local.hour,
        onWeather = { go(Routes.WEATHER) }, onSearch = { nav.navigate(Routes.SEARCH) { launchSingleTop = true } }, onMenu = { scope.launch { drawer.open() } },
    )

    // The largest letters on the narrowest phones would split nearly every longer word: there they grow to what the width can hold (K-272).
    val density = LocalDensity.current
    val narrow = with(density) { LocalWindowInfo.current.containerSize.width.toDp() } / 210.dp
    val letters = if (narrow > 0f) Density(density.density, density.fontScale.coerceAtMost(narrow.coerceAtLeast(1.3f))) else density
    CompositionLocalProvider(LocalDensity provides letters, LocalWhereabouts provides where, LocalWebActions provides actions, LocalHead provides head, LocalOccasion provides occasion, LocalSavedPages provides content.saved, LocalCovers provides content.covers, LocalReadingSize provides content.readingSize, LocalNewItems provides content.marks.new, LocalTopTaps provides topTaps) {
        ModalNavigationDrawer(
            modifier = modifier,
            drawerState = drawer,
            // On an inner page a swipe from the edge means "back" (iPhone); there the menu opens with its button (K-204).
            gesturesEnabled = drawer.isOpen || route == null || BAR_TABS.any { Routes.isTabRoot(route, it) },
            drawerContent = {
                WebDrawer(alerts != null) { target ->
                    scope.launch { drawer.close() }
                    open(target)
                }
            },
        ) {
            WebFrame(
                selected = Routes.tabOf(route, entry?.arguments?.let { a -> a.read { getStringOrNull("url") } }.orEmpty()),
                onMenu = { scope.launch { drawer.open() } },
                onSearch = { nav.navigate(Routes.SEARCH) { launchSingleTop = true } },
                // The tab the user is already on: back to the top of its page.
                onTab = { if (route != null && Routes.isTabRoot(route, it)) topTaps.tryEmit(Unit) else openTab(it) },
                onDo = open,
                newItems = content.marks.new.collectAsStateWithLifecycle().value.size,
                // The tabs have a head of their own (K-285); the map has its own search field and needs the room.
                bare = route == null || BAR_TABS.any { it.route == route } || route == Routes.CITY_MAP || route == Routes.CITY_MAP_AT,
                // On the five main pages only: inner pages have buttons of their own at that edge.
                onAsk = if (route != null && BAR_TABS.any { Routes.isTabRoot(route, it) }) ({ go(Routes.ASK) }) else null,
            ) { padding ->
                NavHost(
                    nav,
                    startDestination = WebTab.HOME.route,
                    modifier = padding,
                    enterTransition = { fadeIn(tween(220)) + slideInHorizontally(tween(220)) { it / 12 } },
                    exitTransition = { fadeOut(tween(160)) },
                    popEnterTransition = { fadeIn(tween(220)) },
                    popExitTransition = { fadeOut(tween(160)) + slideOutHorizontally(tween(160)) { it / 12 } },
                ) {
                    screen(WebTab.HOME.route) {
                        val duty = viewModel(key = "duty") { WebContentViewModel(clock) { content.dutyPharmacies() } }
                        val events = viewModel(key = "events") { WebContentViewModel(clock) { content.events() } }
                        val prayers = viewModel(key = "prayers") { WebContentViewModel(clock) { content.prayerTimes() } }
                        val quakes = viewModel(key = "quakes") { WebContentViewModel(clock) { content.quakes() } }
                        val markets = viewModel(key = "markets") { WebContentViewModel(clock) { content.markets() } }
                        val chosen by content.quick.keys.collectAsStateWithLifecycle()
                        val mine by content.myPlace.place.collectAsStateWithLifecycle()
                        HomeContent(news, announcements, events, KestelTime.date(clock.now()), open, paying, occasion = occasion, onEndTrial = if (trial == null) null else ({ trial = null }), quick = quickItems(chosen), mine = mine, onRefresh = { weather.refresh(); duty.refresh(); events.refresh(); prayers.refresh(); quakes.refresh(); markets.refresh() }, market = {
                            Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                                TodayStrip(weather, duty, events, prayers, quakes, clock, open = { open(Target.Screen(it)) }, urgent = false)
                                ComingDays(markets, clock, onMarkets = { open(Target.Screen(Routes.MARKETS)) }, onDays = { open(Target.Screen(Routes.DAYS)) })
                            }
                        }) {
                            TodayStrip(weather, duty, events, prayers, quakes, clock, open = { open(Target.Screen(it)) })
                        }
                    }
                    screen(Routes.WEATHER) { WeatherScreen(weather, clock) }
                    screen(Routes.PRAYERS) { PrayerScreen(viewModel(key = "prayers") { WebContentViewModel(clock) { content.prayerTimes() } }, clock) }
                    screen(Routes.QUAKES) { QuakesScreen(viewModel(key = "quakes") { WebContentViewModel(clock) { content.quakes() } }, clock, openAssembly = { open(Target.Screen(Routes.AFAD)) }) }
                    screen(Routes.MY_PLACE) { MyPlaceScreen(content.myPlace, onDone = { nav.popBackStack() }) }
                    screen(Routes.QUICK_EDIT) { QuickEditScreen(content.quick) }
                    screen(Routes.EMERGENCY) { EmergencyScreen() }
                    screen(Routes.MARKETS) { MarketsScreen(viewModel(key = "markets") { WebContentViewModel(clock) { content.markets() } }, clock) }
                    screen(Routes.NEWS, arguments = listOf(navArgument("tab") { type = NavType.IntType; defaultValue = 0 })) { e ->
                        val tenders = viewModel(key = "ten") { WebContentViewModel(clock) { content.page(WebSources.TENDERS) } }
                        val plans = viewModel(key = "plans") { WebContentViewModel(clock) { content.zoningPlans() } }
                        val tab = e.arguments?.let { a -> a.read { getInt("tab") } } ?: 0
                        NewsAndAnnouncementsScreen(
                            news, announcements, tenders, plans,
                            events = viewModel(key = "events") { WebContentViewModel(clock) { content.events() } }, today = KestelTime.date(clock.now()),
                            initial = NewsTab.entries.getOrElse(tab) { NewsTab.NEWS },
                            moreNews = { page -> viewModel(key = "news$page") { WebContentViewModel(clock) { content.news(page) } } },
                        )
                    }
                    screen(
                        Routes.PAGE,
                        arguments = listOf("url", "title", "date").map { navArgument(it) { type = NavType.StringType; defaultValue = "" } },
                    ) { e ->
                        fun arg(name: String) = e.arguments?.let { a -> a.read { getStringOrNull(name) } }.orEmpty()
                        val url = arg("url")
                        val page = viewModel(key = url) { WebContentViewModel(clock) { content.page(url) } }
                        val kind = articleTitle(url)
                        SitePageScreen(page, url, kind?.let { stringResource(it) } ?: arg("title").ifBlank { stringResource(Res.string.web_tab_plans) }, article = kind != null, dateText = arg("date")) {
                            if ("/haberler/" in url) otherNews(news, url)
                            if (url == ExternalSites.ABOUT) kestelNumbers()
                            if ("/mudurlukler/" in url) padded("contact") { DirectorateContact(ownPublished = page.state.value.content?.people.orEmpty().any { it.detail != null }) }
                            if (ServicePages.isAnimal(url)) padded("adopt") { AdoptButton() }
                        }
                    }
                    screen(WebTab.SERVICES.route) { MenuPage(Res.string.web_nav_services, SERVICE_GROUPS, open) }
                    screen(WebTab.MUNICIPALITY.route) {
                        val mayor by viewModel(key = "mayor") { WebContentViewModel(clock) { content.mayor() } }.state.collectAsStateWithLifecycle()
                        MenuPage(Res.string.web_nav_municipality, MUNICIPALITY_GROUPS, open, mayor = mayor.content)
                    }
                    screen(WebTab.CONTACT.route) { ContactContent(open) }
                    screen(Routes.SEARCH) {
                        // The site's own search knows neither its directorates nor the numbers of its directory (K-232).
                        val offices = viewModel(key = "mud") { WebContentViewModel(clock) { content.directorates() } }.state.collectAsStateWithLifecycle().value.content.orEmpty()
                        val heads = viewModel(key = "muh") { WebContentViewModel(clock) { content.mukhtars() } }.state.collectAsStateWithLifecycle().value.content.orEmpty()
                        val numbers = viewModel(key = "tel") { WebContentViewModel(clock) { content.phoneDirectory() } }.state.collectAsStateWithLifecycle().value.content.orEmpty()
                        WebSearchScreen(viewModel { WebSearchViewModel(search = content::search) }, menu = menuEntries(open) + contactEntries(offices, heads, numbers) + placeEntries(open), recent = content.searches, onAsk = { go(Routes.ASK) }) { MenuGroup(SEARCH_MENU, open) }
                    }
                    val report: @Composable (String?) -> Unit = { spot ->
                        val sent by content.reports.items.collectAsStateWithLifecycle()
                        ReportScreen(viewModel { ReportViewModel() }, myPlace = content.myPlace.place.collectAsStateWithLifecycle().value?.name, markedAt = spot,
                            sentBefore = sent.size, draft = remember { content.reports.draft }, onDraft = content.reports::keepDraft, onSent = { content.reports.add(it, KestelTime.date(clock.now())) }, onList = { go(Routes.SENT) }, onOfficial = { browser.open(ExternalSites.REQUEST_AND_SUGGESTION) },
                            sender = sender, onArrived = { r, standing, key -> content.reports.add(r, KestelTime.date(clock.now()), key, standing) })
                    }
                    screen(Routes.REQUEST_AT, arguments = listOf(navArgument("spot") { type = NavType.StringType })) { e -> report(e.arguments?.let { a -> a.read { getStringOrNull("spot") } }) }
                    screen(Routes.SENT) { SentReportsScreen(content.reports, KestelTime.date(clock.now()), onNew = { go(Routes.REQUEST) }, sender = sender) }
                    screen(Routes.REQUEST) {
                        report(null)
                    }
                    screen(Routes.PHONES) {
                        val phones = viewModel(key = "tel") { WebContentViewModel(clock) { content.phoneDirectory() } }
                        PhoneDirectoryScreen(phones, stringResource(Res.string.web_item_phones))
                    }
                    screen(Routes.FAQ) {
                        val faq = viewModel(key = "faq") { WebContentViewModel(clock) { content.faq() } }
                        FaqScreen(faq, stringResource(Res.string.web_item_faq))
                    }
                    screen(Routes.AFAD) {
                        val afad = viewModel(key = "afad") { WebContentViewModel(clock) { content.assemblyAreas() } }
                        val more = viewModel(key = "areas") { WebContentViewModel(clock) { content.openAreas() } }
                        AssemblyAreasScreen(afad, stringResource(Res.string.web_item_afad), more = more)
                    }
                    screen(Routes.DIRECTORATES) {
                        val directorates = viewModel(key = "dir") { WebContentViewModel(clock) { content.directorates() } }
                        LinkList(directorates, "${WebSources.SITE}/mudurlukler", title = stringResource(Res.string.web_item_directorates))
                    }
                    screen(Routes.ALERTS) { if (alerts != null) AlertsScreen(alerts, clock) }
                    screen(Routes.ABOUT) { AboutScreen(version, onForget = content::forget) }
                    screen(Routes.SAVED) { SavedPagesScreen(content.saved) }
                    screen(Routes.MAYOR) { MayorScreen(viewModel(key = "mayor") { WebContentViewModel(clock) { content.mayor() } }) }
                    screen(Routes.MAYOR_PHOTOS) {
                        MayorScreen(viewModel(key = "mayor") { WebContentViewModel(clock) { content.mayor() } }, photosOnly = true)
                    }
                    screen(Routes.ORG_CHART) {
                        val chart = viewModel(key = "org") { WebContentViewModel(clock) { content.orgChart() } }
                        OrgChartScreen(chart, stringResource(Res.string.web_item_org_chart))
                    }
                    screen(Routes.PUBLIC_SPOTS) {
                        val spots = viewModel(key = "spots") { WebContentViewModel(clock) { content.publicSpots() } }
                        VideosScreen(spots, ExternalSites.PUBLIC_SPOTS, stringResource(Res.string.web_item_public_spot))
                    }
                    screen(Routes.HALLS) {
                        val halls = viewModel(key = "halls") { WebContentViewModel(clock) { content.halls() } }
                        HallCalendarScreen(halls, KestelTime.date(clock.now()), stringResource(Res.string.web_quick_hall))
                    }
                    screen(Routes.LIBRARY) { LibraryScreen(viewModel(key = "books") { WebSearchViewModel(search = content::books) }, content::copies, use = content::libraryUse) }
                    screen(Routes.PHARMACIES) {
                        PharmaciesScreen(
                            viewModel(key = "duty") { WebContentViewModel(clock) { content.dutyPharmacies() } },
                            viewModel(key = "dutyahead") { WebContentViewModel(clock) { content.dutyAhead() } }, clock, onAll = { nav.navigate(Routes.near(SpotKind.PHARMACY)) },
                        )
                    }
                    screen(Routes.BOOKINGS) { BookingsScreen(openHalls = { open(Target.Screen(Routes.HALLS)) }, openSports = { open(Target.Screen(Routes.SPORTS)) }) }
                    screen(WebTab.EXPLORE.route) { ExploreScreen(viewModel(key = "areas") { WebContentViewModel(clock) { content.openAreas() } }, ::go) }
                    screen(Routes.NEAR, arguments = listOf(navArgument("kind") { type = NavType.StringType })) { e ->
                        val asked = e.arguments?.let { a -> a.read { getStringOrNull("kind") } }
                        val kind = NEAR_KINDS.firstOrNull { it.kind.name == asked } ?: NEAR_KINDS[0]
                        val duty = if (kind.kind == SpotKind.PHARMACY) viewModel(key = "duty") { WebContentViewModel(clock) { content.dutyPharmacies() } } else null
                        val mine by content.myPlace.place.collectAsStateWithLifecycle()
                        val nowMs by rememberNow(clock)
                        NearScreen(kind, duty, nowMs, mine, onDuty = { go(Routes.PHARMACIES) })
                    }
                    screen(Routes.SPORTS) { SportsScreen(viewModel(key = "sports") { WebContentViewModel(clock) { content.sportsCentres() } }) }
                    screen(Routes.VISITED) { VisitedScreen(content.visited, onPlace = { go(Routes.place(it)) }) }
                    screen(Routes.JOBS) { JobsScreen(onCourses = { go(Routes.COURSES) }) }
                    screen(Routes.SUPPORT) { SupportScreen(onCourses = { go(Routes.COURSES) }) }
                    screen(Routes.LIFE) { LifeScreen(onTopic = { go(it.route) }, onAsk = { go(Routes.ASK) }) }
                    screen(Routes.LIFE_TOPIC, arguments = listOf(navArgument("topic") { type = NavType.StringType; defaultValue = "" })) { e ->
                        val topic = LifeGuide.of(e.arguments?.let { a -> a.read { getStringOrNull("topic") } }.orEmpty())
                        if (topic == null) LifeScreen(onTopic = { go(it.route) }, onAsk = { go(Routes.ASK) })
                        else LifeTopicScreen(topic, content.papers, openLink)
                    }
                    screen(Routes.ASK) { AskScreen(viewModel(key = "ask") { AskViewModel(Asker(content, clock)::answer) }, menuEntries(open), openLink) }
                    screen(Routes.DAYS) { ImportantDaysScreen(KestelTime.date(clock.now()), onPay = { open(Target.Payment) }, onLook = { trial = it; openTab(WebTab.HOME) }) }
                    screen(Routes.COURSES) { CoursesScreen(onSports = { go(Routes.SPORTS) }) }
                    screen(Routes.TRANSPORT) { TransportScreen(onPlace = { go(Routes.place(it)) }) }
                    screen(Routes.TOURS) { ToursScreen(onPlace = { go(Routes.place(it)) }) }
                    screen(Routes.TOURISM_MAP) { TourismMapScreen(onPlace = { go(Routes.place(it)) }, onTours = { go(Routes.TOURS) }) }
                    val cityMap: @Composable (String?) -> Unit = { show ->
                        CityMapScreen(
                            viewModel(key = "duty") { WebContentViewModel(clock) { content.dutyPharmacies() } }, viewModel(key = "areas") { WebContentViewModel(clock) { content.openAreas() } },
                            viewModel(key = "markets") { WebContentViewModel(clock) { content.markets() } }, clock.now().toEpochMilliseconds(),
                            myPlace = content.myPlace.place.collectAsStateWithLifecycle().value?.name, show = show,
                            onPlace = { go(Routes.place(it)) }, onReport = { go(Routes.requestAt(it)) },
                        )
                    }
                    screen(Routes.CITY_MAP) { cityMap(null) }
                    screen(Routes.CITY_MAP_AT, arguments = listOf(navArgument("show") { type = NavType.StringType })) { e -> cityMap(e.arguments?.let { a -> a.read { getStringOrNull("show") } }) }
                    screen(Routes.PLACE, arguments = listOf(navArgument("place") { type = NavType.IntType })) { e ->
                        val place = TourismMap.ALL.getOrElse(e.arguments?.let { a -> a.read { getInt("place") } } ?: 0) { TourismMap.ALL[0] }
                        val mukhtars = viewModel(key = "muh") { WebContentViewModel(clock) { content.mukhtars() } }
                        // From one village to the next the same screen stays: its tab and its place in the list must not.
                        key(place.name) { PlaceScreen(place, mukhtars, onPlace = { go(Routes.place(it)) }, onMukhtars = { go(Routes.MUKHTARS) }, mine = content.myPlace,
                            markets = viewModel(key = "markets") { WebContentViewModel(clock) { content.markets() } }, areas = viewModel(key = "areas") { WebContentViewModel(clock) { content.openAreas() } },
                            onMarkets = { go(Routes.MARKETS) }, onAreas = { go(Routes.AFAD) }, visited = content.visited, onTransport = { go(Routes.TRANSPORT) }) }
                    }
                    screen(Routes.MARTYRS) { MartyrsScreen(viewModel(key = "martyrs") { WebContentViewModel(clock) { content.page(ExternalSites.MARTYRS) } }) }
                    screen(Routes.GALLERY) { GalleryScreen(viewModel(key = "photos") { WebContentViewModel(clock) { content.photos() } }) }
                    screen(Routes.EVENTS) { EventsScreen(viewModel(key = "events") { WebContentViewModel(clock) { content.events() } }, KestelTime.date(clock.now())) }
                    screen(Routes.PROJECTS) { ProjectsScreen(viewModel(key = "projects") { WebContentViewModel(clock) { content.projects() } }) }
                    screen(Routes.ANIMALS) {
                        AnimalsScreen(
                            cats = viewModel(key = "cats") { WebContentViewModel(clock) { content.cats() } },
                            dogs = viewModel(key = "dogs") { WebContentViewModel(clock) { content.dogs() } },
                            care = viewModel(key = "care") { WebContentViewModel(clock) { content.care() } },
                        )
                    }
                    screen(Routes.MUKHTARS) {
                        val mukhtars = viewModel(key = "muh") { WebContentViewModel(clock) { content.mukhtars() } }
                        MukhtarsScreen(mukhtars, stringResource(Res.string.web_item_mukhtars))
                    }
                }
            }
        }
    }
}

/** The short page title of a news item, announcement, tender or plan; null for every other page. */
private fun articleTitle(url: String): StringResource? = when {
    "/duyurular/" in url -> Res.string.web_announcement
    "/imarplani/" in url -> Res.string.web_tab_plans
    "/ihale/" in url -> Res.string.web_tender
    "/haberler/" in url -> Res.string.web_article
    ServicePages.isEvent(url) -> Res.string.web_event
    ServicePages.isProject(url) -> Res.string.web_project
    ServicePages.isAnimal(url) || ServicePages.isCare(url) -> Res.string.web_item_adopt
    url == ServicePages.LIBRARY_RULES -> Res.string.web_library_rules
    else -> null
}

/** Header and bottom tabs around every screen. [body] gets the modifier that keeps it between the two. */
@Composable
internal fun WebFrame(
    selected: WebTab?,
    modifier: Modifier = Modifier,
    onMenu: () -> Unit = {},
    onSearch: () -> Unit = {},
    onTab: (WebTab) -> Unit = {},
    /** How many news items and announcements the user has not seen yet; a dot on their tab. */
    newItems: Int = 0,
    /** Without the bar at the top. */
    bare: Boolean = false,
    /** "Kestelim’e Sor" as a bubble at the lower right (K-272); it steps aside while the page is read downwards. */
    onAsk: (() -> Unit)? = null,
    /** What the sheet of the button in the middle of the bar leads to. */
    onDo: (Target) -> Unit = {},
    body: @Composable (Modifier) -> Unit,
) {
    var bubble by remember(selected) { mutableStateOf(true) }
    val focus = LocalFocusManager.current
    val scroll = remember(selected) {
        object : NestedScrollConnection {
            // An iPhone's keyboard has no key that closes it: moving the page does, as in the phone's own apps.
            override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                if (source == NestedScrollSource.UserInput && abs(available.y) > 1f) focus.clearFocus()
                return Offset.Zero
            }

            override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
                if (consumed.y < -2f) bubble = false else if (consumed.y > 2f) bubble = true
                return Offset.Zero
            }
        }
    }
    var doing by rememberSaveable { mutableStateOf(false) }
    @OptIn(ExperimentalComposeUiApi::class)
    BackHandler(doing) { doing = false }
    Box {
    Scaffold(
        floatingActionButton = { AskBubble(shown = onAsk != null && bubble, onClick = { onAsk?.invoke() }) },
        // So does a touch beside the field.
        modifier = modifier.pointerInput(Unit) { detectTapGestures { focus.clearFocus() } },
        containerColor = KestelWebColors.Page,
        contentColor = KestelWebColors.Text,
        contentWindowInsets = WindowInsets(0),
        topBar = { if (!bare) WebTopBar(onMenu, onSearch) },
        bottomBar = { WebBottomBar(selected, { bubble = true; onTab(it) }, newItems, onAdd = { focus.clearFocus(); doing = true }) },
    ) { padding ->
        // Pages reach both edges; their content keeps clear of a camera cut-out by itself (pageSide).
        // The keyboard covers the bar at the bottom: pages that make room for it must not leave room for the bar as well.
        // The page goes on beside the button that stands above the bar.
        val bar = PaddingValues(bottom = (padding.calculateBottomPadding() - ADD_ABOVE).coerceAtLeast(0.dp))
        body(Modifier.padding(top = padding.calculateTopPadding()).padding(bar).consumeWindowInsets(bar).nestedScroll(scroll))
    }
    DoSheet(doing, onClose = { doing = false }) { doing = false; onDo(it) }
    }
}

@Composable
private fun AskBubble(shown: Boolean, onClick: () -> Unit) {
    val label = stringResource(Res.string.web_ask)
    AnimatedVisibility(shown, enter = scaleIn(tween(180)) + fadeIn(tween(180)), exit = scaleOut(tween(140)) + fadeOut(tween(140))) {
        FloatingActionButton(
            // Closer to the corner than usual, so that it covers less of the page.
            onClick, modifier = Modifier.offset(8.dp, 8.dp).size(54.dp).border(2.dp, Color.White, CircleShape).semantics { contentDescription = label }, shape = CircleShape,
            containerColor = LocalOccasion.current?.look.bar(), contentColor = Color.White,
        ) { Icon(WebIcons.Chat, null, Modifier.size(28.dp)) }
    }
}

@Composable
private fun pluralNew(count: Int) = stringResource(Res.string.web_new_count, count.toString())

/** How far the round button stands above the bar. */
private val ADD_ABOVE = 20.dp

/** A bar that floats above the page's end: two tabs on each side of the button that reports something (K-285). */
@Composable
fun WebBottomBar(selected: WebTab?, onSelect: (WebTab) -> Unit, newItems: Int = 0, onAdd: () -> Unit = {}) {
    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.TopCenter) {
        Box(Modifier.matchParentSize().padding(top = ADD_ABOVE + 26.dp).background(KestelWebColors.Page))
        Box(Modifier.navigationBarsPadding().sideInsets().widthIn(max = 560.dp).padding(start = 12.dp, end = 12.dp, bottom = 6.dp), contentAlignment = Alignment.TopCenter) {
            Surface(Modifier.padding(top = ADD_ABOVE).softShadow(14.dp, RoundedCornerShape(28.dp)), RoundedCornerShape(28.dp), Color.White, KestelWebColors.Text, border = BorderStroke(1.dp, Color(0xFFE3E9F0))) {
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).heightIn(min = 68.dp).padding(horizontal = 6.dp).selectableGroup(), verticalAlignment = Alignment.CenterVertically) {
                    BAR_TABS.take(2).forEach { BarTab(it, selected == it, newItems, onSelect) }
                    Box(Modifier.weight(1f))
                    BAR_TABS.drop(2).forEach { BarTab(it, selected == it, newItems, onSelect) }
                }
            }
            AddButton(false, onAdd)
        }
    }
}

/** The round button with its word under it; "Kapat" while its sheet is open. */
@Composable
private fun AddButton(open: Boolean, onClick: () -> Unit) {
    Column(Modifier.widthIn(max = 76.dp).clickable(remember { MutableInteractionSource() }, null, role = Role.Button, onClick = onClick), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(60.dp).background(Color.White, RoundedCornerShape(22.dp)).padding(4.dp).background(LocalOccasion.current?.look.bar(), RoundedCornerShape(18.dp)), contentAlignment = Alignment.Center) {
            Icon(WebIcons.Plus, null, Modifier.size(30.dp).rotate(if (open) 45f else 0f), tint = Color.White)
        }
        CappedFontScale(1.1f) { Text(stringResource(if (open) Res.string.web_do_close else Res.string.web_do), Modifier.padding(top = 2.dp), style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = if (open) Color.White else LocalOccasion.current?.look.bar(), maxLines = 1) }
    }
}

@Composable
private fun RowScope.BarTab(tab: WebTab, on: Boolean, newItems: Int, onSelect: (WebTab) -> Unit) {
    val news = pluralNew(newItems)
    val color = if (on) LocalOccasion.current?.look.bar() else Color(0xFF56616C)
    // All labels in one size: only as large as the longest one fits its fifth of the screen.
    val width = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.width.toDp() }
    Column(
        Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(22.dp)).selectable(on, role = Role.Tab) { onSelect(tab) }.padding(vertical = 8.dp),
        verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(Modifier.background(if (on) color.copy(alpha = 0.13f) else Color.Transparent, RoundedCornerShape(15.dp)).padding(horizontal = 14.dp, vertical = 4.dp)) {
            if (tab == WebTab.HOME && newItems > 0) {
                BadgedBox(badge = { Badge(Modifier.semantics { contentDescription = news }, containerColor = Color(0xFFB3261E)) }) { ArtIcon(tab.icon, 36.dp, color) }
            } else ArtIcon(tab.icon, 36.dp, color)
        }
        CappedFontScale(((width - 36.dp) / 5 / 75.dp).coerceIn(0.8f, 1.15f)) {
            val style = MaterialTheme.typography.labelSmall
            Text(stringResource(tab.label), Modifier.padding(top = 3.dp), color = color, fontWeight = if (on) FontWeight.Bold else FontWeight.Medium, maxLines = 1, softWrap = false, style = style, autoSize = TextAutoSize.StepBased(minFontSize = 8.sp, maxFontSize = style.fontSize))
        }
    }
}

/** "Ne yapmak istiyorsunuz?": the ways to write to the municipality, the photo first (K-285). */
@Composable
private fun DoSheet(open: Boolean, onClose: () -> Unit, onDo: (Target) -> Unit) {
    AnimatedVisibility(open, enter = fadeIn(tween(180)), exit = fadeOut(tween(140))) {
        val title = stringResource(Res.string.web_do_title)
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
            // Beside the sheet, not around it: a button that holds a pane brings screen readers down.
            Box(Modifier.matchParentSize().background(Color(0xB30B1B2C)).pointerInput(Unit) { detectTapGestures { onClose() } })
            Column(Modifier.statusBarsPadding().navigationBarsPadding().sideInsets().widthIn(max = 560.dp).padding(start = 14.dp, end = 14.dp, bottom = 6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Surface(Modifier.weight(1f, fill = false).semantics { paneTitle = title }.pointerInput(Unit) { detectTapGestures {} }, RoundedCornerShape(26.dp), KestelWebColors.Page) {
                    Column(Modifier.verticalScroll(rememberScrollState()).padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() })
                        Surface(onClick = { onDo(Target.Screen(Routes.REQUEST)) }, shape = RoundedCornerShape(18.dp), color = LocalOccasion.current?.look.bar(), contentColor = Color.White) {
                            Row(Modifier.fillMaxWidth().padding(Spacing.l), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                                Box(Modifier.size(50.dp).background(Color.White.copy(alpha = 0.16f), RoundedCornerShape(15.dp)), contentAlignment = Alignment.Center) { Icon(WebIcons.Camera, null, Modifier.size(28.dp)) }
                                Column(Modifier.weight(1f)) {
                                    Text(stringResource(Res.string.web_do_photo), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                    Text(stringResource(Res.string.web_do_photo_sub), style = MaterialTheme.typography.bodySmall)
                                }
                                Icon(WebIcons.Chevron, null)
                            }
                        }
                        TileGrid(DOINGS, inset = 0.dp, wide = 2) { d, m ->
                            WebCard(onClick = { onDo(d.item.target) }, modifier = m, padding = PaddingValues(14.dp)) {
                                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                    ArtIcon(d.item.icon, 42.dp, KestelWebColors.Main)
                                    Text(stringResource(d.item.title), style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy)
                                    Text(stringResource(d.about), style = MaterialTheme.typography.bodySmall, color = Grey)
                                }
                            }
                        }
                        MenuCard(stringResource(Res.string.web_sent_title), stringResource(Res.string.web_do_sent_sub), WebIcons.Checklist, Tone.NAVY, { onDo(Target.Screen(Routes.SENT)) })
                    }
                }
                Spacer(Modifier.height(Spacing.m))
                AddButton(true, onClose)
                Spacer(Modifier.height(10.dp))
            }
        }
    }
}

private class Doing(val item: MenuItem, val about: StringResource)

private val DOINGS = listOf(
    Doing(MenuItem(Res.string.web_mayor_message, WebIcons.Mail, Target.Page(ExternalSites.MAYOR_MESSAGE), Tone.BLUE), Res.string.web_do_mayor_sub),
    Doing(MenuItem(Res.string.web_item_info_access, WebIcons.InfoAccess, Target.Page(ExternalSites.INFO_ACCESS), Tone.GREEN), Res.string.web_do_info_sub),
    Doing(MenuItem(Res.string.web_funeral, WebIcons.Document, Target.Page(ExternalSites.FUNERAL)), Res.string.web_do_funeral_sub),
    Doing(MenuItem(Res.string.web_nav_contact, WebIcons.Call, Target.Screen(WebTab.CONTACT.route), Tone.AMBER), Res.string.web_do_contact_sub),
)

/** What a menu row does: show an in-app screen, open a page of the official site / a municipal service, or pay online. */
internal sealed interface Target {
    data class Screen(val route: String) : Target
    data class Page(val url: String, val title: String = "") : Target

    /** The online payment page; its address is read from the site when needed. */
    data object Payment : Target
}

private data class MenuItem(val title: StringResource, val icon: ImageVector, val target: Target, val tone: Tone = Tone.NAVY) {
    /** The target with the menu's words, which head the page while it loads. */
    @Composable
    fun titled(): Target = if (target is Target.Page) target.copy(title = stringResource(title)) else target

    val external: Boolean get() = target == Target.Payment || (target is Target.Page && Routes.forUrl(target.url) == null)
}

// Menu groups, in the order and with the names of the site's own footer menu (docs/KESTEL-WEB-ANALIZ.md §1).
private fun newsTab(tab: NewsTab) = Target.Screen(Routes.news(tab))

/** The site's first menu group. It also lists "Başkan'ın Videoları", which is empty there: videos show on the mayor's page once it has any. */
private val MAYOR = listOf(
    MenuItem(Res.string.web_mayor_bio, WebIcons.Person, Target.Screen(Routes.MAYOR)),
    MenuItem(Res.string.web_mayor_message, WebIcons.Mail, Target.Page(ExternalSites.MAYOR_MESSAGE)),
    MenuItem(Res.string.web_mayor_photos, WebIcons.Photos, Target.Screen(Routes.MAYOR_PHOTOS)),
)

private val MUNICIPALITY = listOf(
    MenuItem(Res.string.web_item_corporate, WebIcons.Building, Target.Page("${ExternalSites.SITE}/sayfa/kurumsal-yapi")),
    MenuItem(Res.string.web_item_vice_mayors, Art.Deputies, Target.Page("${ExternalSites.SITE}/baskanyardimcilari")),
    MenuItem(Res.string.web_item_council_members, WebIcons.Groups, Target.Page("${ExternalSites.SITE}/meclisuyeleri")),
    MenuItem(Res.string.web_item_council_decisions, WebIcons.Gavel, Target.Page("${ExternalSites.SITE}/mecliskararlari")),
    MenuItem(Res.string.web_item_encumen, WebIcons.Handshake, Target.Page("${ExternalSites.SITE}/encumenler")),
    MenuItem(Res.string.web_item_directorates, WebIcons.Badge, Target.Screen(Routes.DIRECTORATES)),
    MenuItem(Res.string.web_item_former_mayors, WebIcons.History, Target.Page("${ExternalSites.SITE}/eskibaskanlar")),
    MenuItem(Res.string.web_item_org_chart, WebIcons.Tree, Target.Page(ExternalSites.ORG_CHART)),
    MenuItem(Res.string.web_item_mukhtars, Art.Mukhtar, Target.Screen(Routes.MUKHTARS)),
    MenuItem(Res.string.web_item_regulations, WebIcons.Policy, Target.Page("${ExternalSites.SITE}/yonetmelikler")),
    MenuItem(Res.string.web_item_kvkk, WebIcons.Shield, Target.Page(ExternalSites.KVKK)),
    MenuItem(Res.string.web_item_public_spot, WebIcons.Video, Target.Page(ExternalSites.PUBLIC_SPOTS)),
)

private val KESTEL_GROUP = listOf(
    MenuItem(Res.string.web_item_about, WebIcons.City, Target.Page(ExternalSites.ABOUT)),
    MenuItem(Res.string.web_item_mps, WebIcons.Building, Target.Page("${ExternalSites.SITE}/milletvekillerimiz")),
    MenuItem(Res.string.web_item_sister_cities, WebIcons.Handshake, Target.Page("${ExternalSites.SITE}/kardes-sehirlerimiz")),
    MenuItem(Res.string.web_item_martyrs, WebIcons.Flag, Target.Screen(Routes.MARTYRS)),
    MenuItem(Res.string.web_item_tourism_map, WebIcons.Map, Target.Screen(Routes.TOURISM_MAP)),
    MenuItem(Res.string.web_item_tours, WebIcons.Directions, Target.Screen(Routes.TOURS)),
    MenuItem(Res.string.web_item_visited, WebIcons.Checklist, Target.Screen(Routes.VISITED)),
    MenuItem(Res.string.web_item_kestel_guide, WebIcons.Landscape, Target.Page(ExternalSites.PLACES)),
    MenuItem(Res.string.web_item_gallery, WebIcons.Photos, Target.Screen(Routes.GALLERY)),
)

private val CURRENT = listOf(
    MenuItem(Res.string.web_item_pharmacy, WebIcons.Pharmacy, Target.Screen(Routes.PHARMACIES)),
    MenuItem(Res.string.web_tab_news, WebIcons.Newspaper, newsTab(NewsTab.NEWS)),
    MenuItem(Res.string.web_tab_announcements, WebIcons.Campaign, newsTab(NewsTab.ANNOUNCEMENTS)),
    MenuItem(Res.string.web_tab_tenders, WebIcons.Tender, newsTab(NewsTab.TENDERS)),
    MenuItem(Res.string.web_item_events, WebIcons.Event, Target.Page(ExternalSites.EVENTS)),
    MenuItem(Res.string.web_item_guard, WebIcons.Police, Target.Page(ExternalSites.GUARD)),
    MenuItem(Res.string.web_item_afad, WebIcons.Assembly, Target.Screen(Routes.AFAD)),
)
private val PLANS_GROUP = listOf(
    MenuItem(Res.string.web_item_reports, WebIcons.Report, Target.Page("${ExternalSites.SITE}/faaliyet-raporlari")),
    MenuItem(Res.string.web_item_performance, WebIcons.Trend, Target.Page("${ExternalSites.SITE}/sayfa/performans-programi")),
    MenuItem(Res.string.web_item_strategic, WebIcons.Checklist, Target.Page("${ExternalSites.SITE}/sayfa/stratejik-planlar")),
    MenuItem(Res.string.web_tab_plans, WebIcons.Map, newsTab(NewsTab.PLANS)),
    MenuItem(Res.string.web_item_internal_control, WebIcons.Verified, Target.Page("${ExternalSites.SITE}/sayfa/ic-kontrol-uyum-eylem-planlari")),
    MenuItem(Res.string.web_item_quality, WebIcons.Verified, Target.Page("${ExternalSites.SITE}/sayfa/kalite")),
)
private val GUIDE = listOf(
    MenuItem(Res.string.web_bookings, WebIcons.Calendar, Target.Screen(Routes.BOOKINGS)),
    MenuItem(Res.string.web_home_projects, WebIcons.Construction, Target.Page(ExternalSites.PROJECTS)),
    MenuItem(Res.string.web_item_application_guides, WebIcons.Guide, Target.Page("${ExternalSites.SITE}/sayfa/basvuru-klavuzlari")),
    MenuItem(Res.string.web_marriage, Art.Rings, Target.Page(ExternalSites.MARRIAGE)),
    MenuItem(Res.string.web_funeral, WebIcons.Document, Target.Page(ExternalSites.FUNERAL)),
    MenuItem(Res.string.web_grave, WebIcons.Place, Target.Page(ExternalSites.GRAVE)),
    MenuItem(Res.string.web_soldier_aid, WebIcons.Shield, Target.Page(ExternalSites.SOLDIER_AID)),
    MenuItem(Res.string.web_item_hall, Art.Hall, Target.Page(ExternalSites.HALL)),
    MenuItem(Res.string.web_quick_hall, Art.Hall, Target.Page(ExternalSites.HALL_BOOKING)),
    MenuItem(Res.string.web_sports, WebIcons.Ticket, Target.Screen(Routes.SPORTS)),
    MenuItem(Res.string.web_courses, WebIcons.Guide, Target.Screen(Routes.COURSES), Tone.AMBER),
    MenuItem(Res.string.web_item_bus_pass, WebIcons.Bus, Target.Page(ExternalSites.BUS_PASS)),
)
private val CONTACT_GROUP = listOf(
    MenuItem(Res.string.web_nav_contact, WebIcons.Call, Target.Screen(WebTab.CONTACT.route)),
    MenuItem(Res.string.web_item_contact_us, WebIcons.Mail, Target.Page("${ExternalSites.SITE}/iletisim")),
    MenuItem(Res.string.web_item_info_access, WebIcons.InfoAccess, Target.Page(ExternalSites.INFO_ACCESS)),
    MenuItem(Res.string.web_item_request, WebIcons.RequestIcon, Target.Screen(Routes.REQUEST), Tone.BLUE),
    MenuItem(Res.string.web_item_phones, WebIcons.Phonebook, Target.Screen(Routes.PHONES)),
    MenuItem(Res.string.web_item_useful_links, WebIcons.Link, Target.Page("${ExternalSites.SITE}/yararli-linkler")),
    MenuItem(Res.string.web_item_faq, WebIcons.Quiz, Target.Screen(Routes.FAQ)),
)
/** Other municipal services linked from the site's header and home page. */
private val ONLINE = listOf(
    MenuItem(Res.string.web_quick_emunicipality, WebIcons.Document, Target.Payment),
    MenuItem(Res.string.web_item_adopt, WebIcons.Pets, Target.Page(ExternalSites.ADOPT)),
    MenuItem(Res.string.web_item_jobs, WebIcons.Work, Target.Screen(Routes.JOBS)),
    MenuItem(Res.string.web_social_support, WebIcons.Handshake, Target.Screen(Routes.SUPPORT), Tone.RED),
    MenuItem(Res.string.web_item_library, WebIcons.Library, Target.Page(ExternalSites.LIBRARY)),
    MenuItem(Res.string.web_item_zoning_status, WebIcons.Place, Target.Page(ExternalSites.ZONING_STATUS)),
    MenuItem(Res.string.web_item_building_permit, WebIcons.Construction, Target.Page(ExternalSites.BUILDING_PERMIT)),
    MenuItem(Res.string.web_item_drilling, WebIcons.Document, Target.Page(ExternalSites.DRILLING)),
    MenuItem(Res.string.web_item_soil_report, WebIcons.Landscape, Target.Page(ExternalSites.SOIL_REPORT)),
    MenuItem(Res.string.web_form_appraisal, WebIcons.Trend, Target.Page(ExternalSites.APPRAISAL)),
    MenuItem(Res.string.web_form_inspector, WebIcons.Checklist, Target.Page(ExternalSites.INSPECTOR_VISIT)),
    MenuItem(Res.string.web_form_completion, WebIcons.Verified, Target.Page(ExternalSites.COMPLETION_VISIT)),
    MenuItem(Res.string.web_form_house_number, WebIcons.Signpost, Target.Page(ExternalSites.HOUSE_NUMBER)),
    MenuItem(Res.string.web_form_business, WebIcons.Work, Target.Page(ExternalSites.BUSINESS_LICENCE)),
    MenuItem(Res.string.web_item_bank_accounts, WebIcons.Payment, Target.Page(ExternalSites.BANK_ACCOUNTS)),
)

/**
 * The eight boxes of the home page, most needed first (K-214): the order rests on the municipality's 2025 activity report
 * (online payments, 4,504 library users a month) and on what other municipalities' apps put first. Requests have the button
 * in the middle of the bar (K-285).
 */
private val QUICK = listOf(
    MenuItem(Res.string.web_quick_payment, WebIcons.Payment, Target.Payment, Tone.AMBER),
    MenuItem(Res.string.web_item_pharmacy, WebIcons.Pharmacy, Target.Screen(Routes.PHARMACIES), Tone.RED),
    MenuItem(Res.string.web_city_map, WebIcons.Map, Target.Screen(Routes.CITY_MAP), Tone.BLUE),
    MenuItem(Res.string.web_item_library, WebIcons.Library, Target.Screen(Routes.LIBRARY)),
    MenuItem(Res.string.web_bookings, WebIcons.Calendar, Target.Screen(Routes.BOOKINGS), Tone.GREEN),
    MenuItem(Res.string.web_item_events, WebIcons.Event, Target.Page(ExternalSites.EVENTS), Tone.AMBER),
    MenuItem(Res.string.web_transport, WebIcons.Bus, Target.Screen(Routes.TRANSPORT), Tone.BLUE),
    MenuItem(Res.string.web_quick_zoning, WebIcons.Place, Target.Page(ExternalSites.ZONING_STATUS), Tone.GREEN),
)

/** "Hızlı Menü" of the site's search panel. Not the home page's "Hızlı İşlemler". */
private val SEARCH_MENU = listOf(
    MenuItem(Res.string.web_tab_news, WebIcons.Newspaper, newsTab(NewsTab.NEWS)),
    MenuItem(Res.string.web_tab_announcements, WebIcons.Campaign, newsTab(NewsTab.ANNOUNCEMENTS)),
    MenuItem(Res.string.web_item_pharmacy, WebIcons.Pharmacy, Target.Screen(Routes.PHARMACIES)),
    MenuItem(Res.string.web_quick_payment, WebIcons.Payment, Target.Payment),
    MenuItem(Res.string.web_item_library, WebIcons.Library, Target.Screen(Routes.LIBRARY)),
    MenuItem(Res.string.web_bookings, WebIcons.Calendar, Target.Screen(Routes.BOOKINGS)),
)

/** The villages and what there is to see in them, also by the other names people know them by (K-222). */
private fun placeEntries(open: (Target) -> Unit): List<MenuEntry> = TourismMap.ALL.flatMap { p ->
    val go = { open(Target.Screen(Routes.place(p))) }
    MapGuide.sights(p).map { MenuEntry("${it.name}, ${p.name}", WebIcons.Place, false, place = p, photo = PlacePhotos.of(p, it) ?: PlacePhotos.of(p).firstOrNull(), onClick = go) } +
        MenuEntry(p.name, WebIcons.Place, false, "${p.name} ${MapGuide.of(p)?.alias.orEmpty()}", p, PlacePhotos.of(p).firstOrNull(), go)
}

/** A number that is not broken at the end of a line. */
private fun whole(phone: String) = readable(phone).replace(' ', '\u00A0')

/** The directorates open their page; the headmen and the numbers of the directory are called. */
@Composable
internal fun contactEntries(offices: List<LinkItem>, heads: List<MukhtarItem>, numbers: List<PhoneEntry>): List<MenuEntry> {
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    fun call(number: String) { runCatching { uri.openUri(ExternalLinks.tel(number)) } }
    return offices.map { o -> MenuEntry(o.title, directorateIcon(o.title), false) { actions.open(o.url, o.title, null) } } +
        heads.mapNotNull { m -> m.phone?.let { p -> MenuEntry("${m.name} · ${m.neighborhood} · ${whole(p)}", Art.Mukhtar, false, "${m.name} ${m.neighborhood} muhtarı") { call(p) } } } +
        // The directory lists the headmen once more.
        numbers.filter { "Muhtar" !in it.name }.mapNotNull { n -> n.phones.firstOrNull()?.let { p -> MenuEntry("${n.name} · ${whole(p)}", WebIcons.Phonebook, false, n.name + " telefon") { call(p) } } } +
        // Not in the directory, but what people look for first.
        MenuEntry("$HOSPITAL · ${stringResource(Res.string.web_directions)}", WebIcons.Directions, false, "$HOSPITAL doktor acil servis") { runCatching { uri.openUri(ExternalLinks.directionsTo("$HOSPITAL, Bursa")) } }
}

private const val HOSPITAL = "Kestel Devlet Hastanesi"

/** The quick menu alone, for tests and previews. */
@Composable
internal fun SearchQuickMenu() = MenuGroup(SEARCH_MENU) {}

private val SITE_GROUPS = listOf(
    Res.string.web_group_mayor to MAYOR,
    Res.string.web_group_municipality to MUNICIPALITY,
    Res.string.web_group_kestel to KESTEL_GROUP,
    Res.string.web_group_current to CURRENT,
    Res.string.web_group_plans to PLANS_GROUP,
    Res.string.web_group_guide to GUIDE,
    Res.string.web_group_contact to CONTACT_GROUP,
    Res.string.web_group_online to ONLINE,
)
/** The menu's own entry for [title], so the two tabs repeat neither addresses nor icons. */
private fun item(title: StringResource) = (QUICK + SITE_GROUPS.flatMap { it.second }).first { it.title == title }
private fun items(vararg titles: StringResource) = titles.map(::item)

private val GUIDES = listOf(
    MenuItem(Res.string.web_ask, WebIcons.Chat, Target.Screen(Routes.ASK), Tone.BLUE),
    MenuItem(Res.string.web_life, WebIcons.Guide, Target.Screen(Routes.LIFE), Tone.GREEN),
)
private val EMERGENCY = MenuItem(Res.string.web_emergency, WebIcons.Emergency, Target.Screen(Routes.EMERGENCY), Tone.RED)

/** What changes by the day; not on the municipality's site (K-216, K-217, K-230). */
private val NEAR = NEAR_KINDS.map { MenuItem(it.title, it.icon, Target.Screen(Routes.near(it.kind)), it.tone) }
private val DAILY = listOf(
    MenuItem(Res.string.web_transport, WebIcons.Bus, Target.Screen(Routes.TRANSPORT), Tone.BLUE),
    MenuItem(Res.string.web_markets, WebIcons.Market, Target.Screen(Routes.MARKETS), Tone.GREEN),
    MenuItem(Res.string.web_days, WebIcons.Calendar, Target.Screen(Routes.DAYS), Tone.AMBER),
    MenuItem(Res.string.web_weather, WebIcons.Sun, Target.Screen(Routes.WEATHER), Tone.BLUE),
    MenuItem(Res.string.web_prayers, WebIcons.Mosque, Target.Screen(Routes.PRAYERS), Tone.GREEN),
    MenuItem(Res.string.web_quakes, WebIcons.Quake, Target.Screen(Routes.QUAKES), Tone.AMBER),
)

/** The box that led to the state's web page until the app had its own map (K-253); a home page arranged before then still names it. */
private const val OLD_CITY_GUIDE = "web_quick_city_guide"

/** Everything the menus hold, each once. */
private val ALL_ITEMS get() = (QUICK + GUIDES + DAILY + NEAR + EMERGENCY + SITE_GROUPS.flatMap { it.second }).distinctBy { it.title }

/** The user's own boxes; an entry a later version no longer has is passed over. */
private fun quickItems(keys: List<String>?): List<MenuItem> =
    keys?.mapNotNull { k -> ALL_ITEMS.firstOrNull { it.title.key == if (k == OLD_CITY_GUIDE) Res.string.web_city_map.key else k } }?.distinct()?.ifEmpty { null } ?: QUICK

/** Choosing and ordering the boxes of the home page (K-217). Every touch is kept at once. */
@Composable
internal fun QuickEditScreen(choice: QuickChoice, modifier: Modifier = Modifier) {
    val keys by choice.keys.collectAsStateWithLifecycle()
    val mine = quickItems(keys)
    fun keep(items: List<MenuItem>) = choice.set(items.map { it.title.key })
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_quick_edit_title)) }
        padded("about") { Text(stringResource(Res.string.web_quick_edit_about, QuickChoice.MIN.toString(), QuickChoice.MAX.toString()), style = MaterialTheme.typography.bodyMedium, color = Grey) }
        padded("mineTitle") { SectionTitle(stringResource(Res.string.web_quick_mine, mine.size.toString(), QuickChoice.MAX.toString())) }
        padded("mine") {
            RowGroup(mine) { m ->
                val i = mine.indexOf(m)
                QuickRow(m) {
                    if (i > 0) IconButton(modifier = Modifier.size(Sizes.minTouchTarget), onClick = { keep((mine - m).toMutableList().apply { add(i - 1, m) }) }) { Icon(WebIcons.Up, stringResource(Res.string.web_quick_up, stringResource(m.title)), tint = KestelWebColors.Main) }
                    if (mine.size > QuickChoice.MIN) IconButton(modifier = Modifier.size(Sizes.minTouchTarget), onClick = { keep(mine - m) }) { Icon(WebIcons.Remove, stringResource(Res.string.web_quick_remove, stringResource(m.title)), tint = Color(0xFFB3261E)) }
                }
            }
        }
        if (keys != null) padded("reset") { NavyButton(stringResource(Res.string.web_quick_reset), onClick = choice::clear) }
        padded("moreTitle") { SectionTitle(stringResource(Res.string.web_quick_more)) }
        val full = mine.size >= QuickChoice.MAX
        if (full) padded("full") { Text(stringResource(Res.string.web_quick_full), style = MaterialTheme.typography.bodyMedium, color = Grey) }
        padded("more") {
            RowGroup(ALL_ITEMS - mine.toSet()) { m ->
                QuickRow(m) { if (!full) IconButton(modifier = Modifier.size(Sizes.minTouchTarget), onClick = { keep(mine + m) }) { Icon(WebIcons.Add, stringResource(Res.string.web_quick_add, stringResource(m.title)), tint = Color(0xFF0B6B5C)) } }
            }
        }
    }
}

@Composable
private fun QuickRow(item: MenuItem, buttons: @Composable () -> Unit) {
    Row(Modifier.fillMaxWidth().heightIn(min = 62.dp).padding(start = 14.dp, end = Spacing.xs), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        IconBadge(item.icon, container = item.tone.container, tint = item.tone.tint)
        Box(Modifier.weight(1f)) { CappedFontScale(1.1f) { Text(stringResource(item.title), style = MaterialTheme.typography.bodyLarge, color = KestelWebColors.Text) } }
        Row { buttons() }
    }
}

/** The Services tab, by what people come for (K-214). News and announcements have a tab of their own. The first group is shown as boxes. */
private val SERVICE_GROUPS = listOf<Pair<StringResource?, List<MenuItem>>>(
    null to items(
        Res.string.web_quick_payment, Res.string.web_item_pharmacy, Res.string.web_item_library,
        Res.string.web_item_request, Res.string.web_bookings, Res.string.web_city_map,
    ),
    Res.string.web_group_help to GUIDES,
    Res.string.web_group_life to items(
        Res.string.web_item_events, Res.string.web_courses, Res.string.web_quick_hall, Res.string.web_sports, Res.string.web_item_adopt,
        Res.string.web_item_jobs, Res.string.web_item_bus_pass, Res.string.web_quick_zoning,
    ),
    Res.string.web_group_family to items(Res.string.web_social_support, Res.string.web_marriage, Res.string.web_funeral, Res.string.web_grave, Res.string.web_soldier_aid),
    Res.string.web_group_daily to DAILY,
    Res.string.web_group_library to listOf(
        MenuItem(Res.string.web_library_desk, WebIcons.Calendar, Target.Page(ExternalSites.LIBRARY_BOOKING)),
        MenuItem(Res.string.web_library_search_title, WebIcons.Search, Target.Screen(Routes.LIBRARY)),
        MenuItem(Res.string.web_library_account, WebIcons.Person, Target.Page(ExternalSites.LIBRARY_ACCOUNT)),
        MenuItem(Res.string.web_library_rules, WebIcons.Checklist, Target.Page(ExternalSites.LIBRARY_RULES)),
    ),
    Res.string.web_group_safety to listOf(EMERGENCY) + items(Res.string.web_item_phones, Res.string.web_item_afad, Res.string.web_item_guard),
    Res.string.web_group_zoning to items(
        Res.string.web_form_house_number, Res.string.web_form_business, Res.string.web_item_building_permit, Res.string.web_form_appraisal,
        Res.string.web_form_inspector, Res.string.web_form_completion, Res.string.web_item_drilling, Res.string.web_item_soil_report,
    ),
    Res.string.web_group_info to items(
        Res.string.web_item_faq, Res.string.web_item_application_guides, Res.string.web_item_hall, Res.string.web_item_bank_accounts,
        Res.string.web_quick_emunicipality, Res.string.web_item_info_access, Res.string.web_item_useful_links,
    ),
)

/** The Municipality tab, people first, documents last (K-214). */
private val MUNICIPALITY_GROUPS = listOf<Pair<StringResource?, List<MenuItem>>>(
    null to items(
        Res.string.web_item_vice_mayors, Res.string.web_item_directorates, Res.string.web_item_mukhtars,
        Res.string.web_item_council_members, Res.string.web_home_projects, Res.string.web_nav_contact,
    ),
    Res.string.web_group_management to items(
        Res.string.web_mayor_photos, Res.string.web_item_council_decisions,
        Res.string.web_item_encumen, Res.string.web_item_corporate, Res.string.web_item_org_chart, Res.string.web_item_former_mayors,
    ),
    Res.string.web_group_discover to items(
        Res.string.web_item_tourism_map, Res.string.web_item_tours, Res.string.web_item_visited, Res.string.web_item_kestel_guide, Res.string.web_item_about, Res.string.web_item_gallery,
        Res.string.web_item_sister_cities, Res.string.web_item_martyrs, Res.string.web_item_mps,
    ),
    Res.string.web_group_documents to items(
        Res.string.web_item_reports, Res.string.web_tab_plans, Res.string.web_item_strategic, Res.string.web_item_performance,
        Res.string.web_item_internal_control, Res.string.web_item_quality, Res.string.web_item_regulations, Res.string.web_item_kvkk, Res.string.web_item_public_spot,
    ),
)

/** What people type for an entry instead of its name (K-230). */
private val OTHER_WORDS = mapOf(
    Res.string.web_life to "evlilik doğum cenaze taşınma inşaat iş yeri belgeler evrak adım adım rehber",
    Res.string.web_ask to "soru sor chatbot asistan yardım",
    Res.string.web_marriage to "nikah düğün evlenme nikah günü",
    Res.string.web_transport to "otopark park yeri katlı otopark toplu taşıma otobüs minibüs metro bursaray durak hat sefer saatleri bursakart burulaş ${BusLines.WORDS}",
    Res.string.web_item_visited to "gezdim gittim köyler pasaport",
    Res.string.web_item_tours to "gezi rota tur gezilecek yerler hafta sonu piknik doğa yürüyüş",
    Res.string.web_funeral to "defin ölüm vefat mezar mezarlık",
    Res.string.web_grave to "mezarlık kabir defin vefat ölüm e-devlet",
    Res.string.web_soldier_aid to "asker maaşı aile yardımı",
    Res.string.web_social_support to "sosyal yardım yoksul gıda erzak alışveriş kartı market kartı ücretsiz ekmek sıcak yemek aşevi hasta nakil ambulansı evde bakım evde sağlık pansuman serum iğne tansiyon psikolog hoş geldin bebek doğum çölyak glütensiz kırtasiye okul kıyafeti engelli yaşlı yaralı hayvan sokak köpeği",
    Res.string.web_markets to "pazar yeri kurulur salı cuma çarşamba",
    Res.string.web_days to "takvim resmi tatil dini gün kandil bayram ramazan oruç arife kurban miraç berat kadir gecesi mevlid regaib aşure emlak vergisi taksit son ödeme",
    Res.string.web_emergency to "su kesintisi elektrik kesintisi arıza ambulans polis itfaiye jandarma 112 buski uedaş doğalgaz",
    Res.string.web_quick_payment to "emlak vergisi çöp vergisi çtv ödeme su faturası",
    Res.string.web_item_request to "şikayet şikâyet çöp yol asfalt kaldırım park ilaçlama talep",
    Res.string.web_item_pharmacy to "ilaç",
    Res.string.web_item_adopt to "kedi köpek barınak hayvan veteriner",
    Res.string.web_item_jobs to "iş ilanı iş arama iş başvurusu kariyer personel alımı staj stajyer eleman arıyorum işveren başvuru sorgula istihdam merkezi",
    Res.string.web_item_afad to "deprem güvenli alan",
    Res.string.web_item_guard to "zabıta",
    Res.string.web_prayers to "ezan imsak iftar sahur imsakiye ramazan oruç cuma namazı cami",
    Res.string.web_sports to "spor salonu yüzme havuz halı saha fitness tenis futbol basketbol voleybol jimnastik pilates zumba kick boks karate okçuluk halk dansları diyetisyen spor okulu üyelik paket",
    Res.string.web_courses to "kagem kadın aile çocuk gelişim merkezi dahi çocuk akademisi halk eğitim ücretsiz kurs dikiş tezhip tel kırma el sanatları ingilizce resim drama mental aritmetik atölye",
    Res.string.web_bookings to "tenis kort salon masa rezervasyon",
    Res.string.web_item_bank_accounts to "iban",
    Res.string.web_item_library to "kitap ders çalışma",
    Res.string.web_city_map to "kent rehberi cbs harita mahalle sınırı parsel park okul cami toplanma",
    Res.string.web_quick_zoning to "arsa parsel ada",
    Res.string.web_item_bus_pass to "öğrenci otobüs kart abonman ulaşım",
    Res.string.web_item_events to "konser tiyatro sinema",
    Res.string.web_weather to "yağmur sıcaklık",
)

/** Every entry of the menus with its name, so the search box finds "Muhtarlıklar" or "Borç Ödeme" at once and offline (K-200). */
@Composable
internal fun menuEntries(open: (Target) -> Unit): List<MenuEntry> =
    ALL_ITEMS.map { item ->
        val target = item.titled()
        val title = stringResource(item.title)
        MenuEntry(title, item.icon, item.external, words = "$title ${OTHER_WORDS[item.title].orEmpty()}") { open(target) }
    } + listOf(
        // The app's own screens, which the site's menu does not have.
        Triple(Res.string.web_saved_title, WebIcons.BookmarkOn, Routes.SAVED), Triple(Res.string.web_my_place, WebIcons.Home, Routes.MY_PLACE),
        Triple(Res.string.web_sent_title, WebIcons.RequestIcon, Routes.SENT), Triple(Res.string.web_alerts, WebIcons.Bell, Routes.ALERTS),
        Triple(Res.string.web_quick_edit_title, WebIcons.Edit, Routes.QUICK_EDIT), Triple(Res.string.web_about_title, WebIcons.InfoAccess, Routes.ABOUT),
    ).map { (title, icon, route) -> MenuEntry(stringResource(title), icon, false) { open(Target.Screen(route)) } }

/** Side menu with the site's whole menu; each group opens and closes like the site's own phone menu. */
@Composable
internal fun WebDrawer(hasAlerts: Boolean = false, onOpen: (Target) -> Unit) {
    // "Belediyemiz", the group used most, starts open.
    var expanded by rememberSaveable { mutableStateOf(1) }
    ModalDrawerSheet(drawerContainerColor = Color.White, windowInsets = WindowInsets(0)) {
        Column(Modifier.verticalScroll(rememberScrollState())) {
            Row(
                Modifier.fillMaxWidth().background(LocalOccasion.current?.look.bar()).windowInsetsPadding(WindowInsets.statusBars).padding(Spacing.l),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                BrandAssets.Logo(size = 52.dp)
                Column {
                    Text("KESTELİM", style = MaterialTheme.typography.titleLarge, color = Color.White)
                    Text(stringResource(Res.string.web_brand_line), style = MaterialTheme.typography.bodySmall, color = Color.White)
                }
            }
            val saved = Target.Screen(Routes.SAVED)
            DrawerLine(stringResource(Res.string.web_saved_title), WebIcons.Bookmark) { onOpen(saved) }
            val sent = Target.Screen(Routes.SENT)
            DrawerLine(stringResource(Res.string.web_sent_title), WebIcons.RequestIcon) { onOpen(sent) }
            if (hasAlerts) DrawerLine(stringResource(Res.string.web_alerts), WebIcons.Bell) { onOpen(Target.Screen(Routes.ALERTS)) }
            HorizontalDivider(color = Color(0xFFE6EBF0))
            SITE_GROUPS.forEachIndexed { i, (title, items) ->
                val isOpen = expanded == i
                ExpandRow(stringResource(title), isOpen) { expanded = if (isOpen) -1 else i }
                AnimatedVisibility(isOpen) {
                    Column(Modifier.background(KestelWebColors.Page).padding(vertical = Spacing.xs)) {
                        items.forEach { item ->
                            val target = item.titled()
                            DrawerLine(stringResource(item.title), item.icon) { onOpen(target) }
                        }
                    }
                }
                HorizontalDivider(color = Color(0xFFE6EBF0))
            }
            val about = Target.Screen(Routes.ABOUT)
            DrawerLine(stringResource(Res.string.web_about_title), WebIcons.InfoAccess) { onOpen(about) }
            Spacer(Modifier.height(Spacing.xxl))
        }
    }
}

@Composable
private fun ExpandRow(title: String, isOpen: Boolean, onClick: () -> Unit) {
    val state = stringResource(if (isOpen) Res.string.web_expanded else Res.string.web_collapsed)
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).semantics { stateDescription = state }.heightIn(min = 56.dp).padding(horizontal = Spacing.l),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Main, modifier = Modifier.weight(1f))
        Icon(WebIcons.ExpandMore, null, tint = KestelWebColors.Main, modifier = Modifier.rotate(if (isOpen) 180f else 0f))
    }
}

@Composable
private fun DrawerLine(title: String, icon: ImageVector, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).heightIn(min = 50.dp).padding(horizontal = Spacing.l, vertical = Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        ArtIcon(icon, 28.dp, KestelWebColors.Main)
        Text(title, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
    }
}

/** Accents of the boxes at the top of a menu page. */
private val GROUP_TONES = listOf(Tone.NAVY, Tone.GREEN, Tone.AMBER, Tone.BLUE)

@Composable
private fun MenuPage(title: StringResource, groups: List<Pair<StringResource?, List<MenuItem>>>, open: (Target) -> Unit, modifier: Modifier = Modifier, mayor: MayorProfile? = null) {
    Column(modifier.fillMaxSize()) {
    TabHead(stringResource(title), stringResource(if (groups === MUNICIPALITY_GROUPS) Res.string.web_municipality_eyebrow else Res.string.web_services_eyebrow))
    LazyColumn(Modifier.weight(1f), state = rememberScreenListState(), contentPadding = PaddingValues(top = Spacing.m, bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        // The mayor first, with the photo (K-218).
        if (groups === MUNICIPALITY_GROUPS) padded("mayor") { MayorBanner(mayor, modifier = Modifier.padding(top = Spacing.xs, bottom = Spacing.xs), onOpen = { open(Target.Screen(Routes.MAYOR)) }, onMessage = { open(Target.Page(ExternalSites.MAYOR_MESSAGE)) }) }
        groups.forEachIndexed { g, (name, items) ->
            padded {
                // The boxes stand right under the page's title and need none of their own (K-215).
                if (name != null) SectionTitle(stringResource(name), Modifier.padding(bottom = Spacing.s))
                // What most people come for as boxes; the rest as rows, so the page stays short.
                if (g > 0) MenuGroup(items, open)
                else TileGrid(items, inset = 0.dp) { item, m ->
                    val target = item.titled()
                    QuickTile(stringResource(item.title), item.icon, onClick = { open(target) }, modifier = m, tone = item.tone.takeIf { it != Tone.NAVY } ?: GROUP_TONES[items.indexOf(item) % GROUP_TONES.size])
                }
            }
        }
        padded { IndependentNotice(Modifier.padding(top = Spacing.m)) }
    }
    }
}

@Composable
private fun MenuGroup(items: List<MenuItem>, open: (Target) -> Unit) =
    RowGroup(items) { item ->
        val target = item.titled()
        MenuRow(stringResource(item.title), item.icon, external = item.external, onClick = { open(target) })
    }

/** Turns menu targets into the plain callbacks that tests and previews pass in. */
private fun opener(go: (String) -> Unit, browser: InAppBrowser): (Target) -> Unit = { t ->
    when (t) {
        is Target.Screen -> go(t.route)
        is Target.Page -> browser.open(t.url)
        Target.Payment -> browser.open(ExternalSites.SITE)
    }
}

@Composable
fun WebServicesScreen(go: (String) -> Unit, modifier: Modifier = Modifier) =
    MenuPage(Res.string.web_nav_services, SERVICE_GROUPS, opener(go, LocalInAppBrowser.current), modifier)

@Composable
fun WebMunicipalityScreen(go: (String) -> Unit, modifier: Modifier = Modifier, mayor: MayorProfile? = null) =
    MenuPage(Res.string.web_nav_municipality, MUNICIPALITY_GROUPS, opener(go, LocalInAppBrowser.current), modifier, mayor)

@Composable
fun WebHomeScreen(
    news: WebContentViewModel<List<NewsItem>>,
    announcements: WebContentViewModel<List<LinkItem>>,
    events: WebContentViewModel<List<EventItem>>,
    day: LocalDate,
    onOpen: (String) -> Unit,
    modifier: Modifier = Modifier,
    today: @Composable () -> Unit = {},
) = HomeContent(news, announcements, events, day, opener(onOpen, LocalInAppBrowser.current), paying = false, modifier = modifier, today = today)

/** Home (K-285): the day and its weather, who is on duty, the quick boxes, announcements, events, news, then what else there is. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HomeContent(
    news: WebContentViewModel<List<NewsItem>>,
    announcements: WebContentViewModel<List<LinkItem>>,
    events: WebContentViewModel<List<EventItem>>,
    day: LocalDate,
    open: (Target) -> Unit,
    paying: Boolean,
    modifier: Modifier = Modifier,
    quick: List<MenuItem> = QUICK,
    mine: MapPlace? = null,
    onRefresh: () -> Unit = {},
    occasion: Occasion? = null,
    onEndTrial: (() -> Unit)? = null,
    market: @Composable () -> Unit = {},
    today: @Composable () -> Unit = {},
) {
    val actions = LocalWebActions.current
    val newsState by news.state.collectAsStateWithLifecycle()
    val annState by announcements.state.collectAsStateWithLifecycle()
    RetryOnReturn(news)
    RetryOnReturn(announcements)
    val latest = newsState.content.orEmpty()
    val eventList = events.state.collectAsStateWithLifecycle().value.content.orEmpty()
    // What is still to come; between two programmes, the latest ones.
    val coming = remember(eventList, day) { EventDates.coming(eventList, day).map { it.first } }
    val shownEvents = coming.ifEmpty { eventList }.take(6)
    PullToRefreshBox(
        isRefreshing = newsState.isLoading && newsState.content != null,
        onRefresh = { news.refresh(); announcements.refresh(); onRefresh() },
        modifier = modifier.fillMaxSize(),
    ) {
        val list = rememberScreenListState()
        // Kept with the page's place in the list: coming back, the head has its room at once.
        var headHeight by rememberSaveable { mutableIntStateOf(0) }
        LazyColumn(Modifier.fillMaxSize().occasionBackground(occasion?.look), state = list, contentPadding = PaddingValues(bottom = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            item(key = "hero") { Spacer(Modifier.height(with(LocalDensity.current) { if (headHeight > 0) headHeight.toDp() else 300.dp })) }
            newsState.offlineSavedAt?.let { at -> padded("offline") { OfflineNotice(at) } }
            padded("today") { today() }
            item { SectionHeader(stringResource(Res.string.web_home_quick), Modifier.padding(top = 2.dp), action = stringResource(Res.string.web_quick_edit), onSeeAll = { open(Target.Screen(Routes.QUICK_EDIT)) }) }
            item {
                TileGrid(quick, wide = 4, word = 58.dp, below = 12.dp) { q, m ->
                    val target = q.titled()
                    HomeTile(stringResource(q.title), q.icon, onClick = { open(target) }, modifier = m, busy = paying && q.target == Target.Payment, tone = q.tone)
                }
            }
            item(key = "annTitle") { SectionHeader(stringResource(Res.string.web_home_announcements), Modifier.padding(top = 2.dp), onSeeAll = { open(newsTab(NewsTab.ANNOUNCEMENTS)) }) }
            item(key = "ann") {
                val notices = annState.content?.take(8).orEmpty()
                if (notices.isNotEmpty()) AnnouncementCarousel(notices) else if (annState.isLoading) SkeletonCard(Modifier.pageSide())
            }
            padded("market") {  market() }
            padded("mine") {
                MyPlaceCard(
                    mine, annState.content.orEmpty().filter { a -> mine != null && MyPlace.isAbout(a.title, mine) }.take(2),
                    onOpen = { open(Target.Screen(if (mine == null) Routes.MY_PLACE else Routes.place(mine))) },
                    onChange = { open(Target.Screen(Routes.MY_PLACE)) },
                    onTransport = { open(Target.Screen(Routes.TRANSPORT)) },
                )
            }
            if (shownEvents.isNotEmpty()) {
                item(key = "eventsTitle") {
                    SectionHeader(
                        stringResource(Res.string.web_item_events), Modifier.padding(top = 8.dp),
                        stringResource(if (coming.isEmpty()) Res.string.web_events_past else Res.string.web_events_coming), onSeeAll = { open(newsTab(NewsTab.EVENTS)) },
                    )
                }
                item(key = "events") { EventCarousel(shownEvents) }
            }
            item {
                SectionHeader(
                    stringResource(Res.string.web_home_latest),
                    Modifier.padding(top = 8.dp),
                    stringResource(Res.string.web_home_news_sub),
                    onSeeAll = { open(newsTab(NewsTab.NEWS)) },
                )
            }
            item {
                when {
                    latest.isNotEmpty() -> NewsCarousel(latest.take(10))
                    newsState.isLoading -> SkeletonCard(Modifier.pageSide(), 240.dp)
                    else -> WebCard(onClick = null, modifier = Modifier.pageSide()) {
                        Text(stringResource(Res.string.web_home_news_unavailable), style = MaterialTheme.typography.bodyMedium)
                        Spacer(Modifier.height(Spacing.m))
                        NavyButton(stringResource(Res.string.action_retry), onClick = { news.refresh(); announcements.refresh() })
                    }
                }
            }
            padded("photoOfDay") { PhotoOfDay(day.toEpochDays().toLong(), onClick = { open(Target.Screen(Routes.GALLERY)) }, Modifier.padding(top = 8.dp)) }
            item(key = "exploreTitle") {
                SectionHeader(stringResource(Res.string.web_explore), Modifier.padding(top = 8.dp), stringResource(Res.string.web_home_map_sub), onSeeAll = { open(Target.Screen(WebTab.EXPLORE.route)) })
            }
            item(key = "explore") { ExploreGrid { open(Target.Screen(Routes.place(it))) } }
            padded {
                Column(Modifier.padding(top = Spacing.m, bottom = Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    PromoCard(
                        stringResource(Res.string.web_item_library), stringResource(Res.string.web_home_library_sub), WebIcons.Library,
                        onClick = { open(Target.Screen(Routes.LIBRARY)) }, colors = listOf(Color(0xFF6B3410), Color(0xFF9A5A1E)), external = false,
                    )
                    PromoCard(
                        stringResource(Res.string.web_item_adopt), stringResource(Res.string.web_home_adopt_sub), WebIcons.Pets,
                        onClick = { open(Target.Screen(Routes.ANIMALS)) }, colors = listOf(Color(0xFF7A2442), Color(0xFFA63F5F)), external = false,
                    )
                    PromoCard(
                        stringResource(Res.string.web_home_projects), stringResource(Res.string.web_home_projects_sub), WebIcons.Construction,
                        onClick = { open(Target.Page(ExternalSites.PROJECTS)) },
                        colors = listOf(Color(0xFF0B6B5C), Color(0xFF1A3F6A)), external = false,
                    )
                }
            }
            item { SiteFooter() }
        }
        HomeHero(
            day, occasion, onEndTrial, gone = { if (list.firstVisibleItemIndex == 0) list.firstVisibleItemScrollOffset.toFloat() else Float.MAX_VALUE / 2 },
            height = { headHeight }, onHeight = { headHeight = it },
            // Over the list, yet read first; a finger that starts here moves the page as well.
            modifier = Modifier.semantics { isTraversalGroup = true; traversalIndex = -1f }.scrollable(list, Orientation.Vertical, reverseDirection = true),
        )
    }
}

/** Under a news item: the latest others, already read for the home page. */
private fun LazyListScope.otherNews(news: WebContentViewModel<List<NewsItem>>, url: String) {
    item(key = "others") {
        val others = news.state.collectAsStateWithLifecycle().value.content.orEmpty().filter { it.url != url }.take(6)
        if (others.isNotEmpty()) {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                SectionHeader(stringResource(Res.string.web_other_news), Modifier.padding(top = Spacing.m))
                NewsCarousel(others)
            }
        }
    }
}

@Composable
private fun AnnouncementCarousel(list: List<LinkItem>) {
    val actions = LocalWebActions.current
    LazyRow(Modifier.sideScroll(), contentPadding = PaddingValues(horizontal = PageSide, vertical = Spacing.xs), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        rows(list, key = { it.url }) { a ->
            WebCard(onClick = { actions.open(a.url, a.title, a.dateText) }, modifier = Modifier.width(264.dp).height(156.dp), padding = PaddingValues(Spacing.l)) {
                Column(Modifier.fillMaxHeight()) {
                    if (isNewItem(a.url)) NewBadge(Modifier.padding(bottom = 10.dp))
                    Text(a.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = KestelWebColors.Navy, maxLines = 3, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                    a.dateText?.let { Text(it, style = MaterialTheme.typography.labelMedium, color = Grey) }
                }
            }
        }
    }
}

@Composable
private fun NewsCarousel(news: List<NewsItem>) {
    val actions = LocalWebActions.current
    LazyRow(Modifier.sideScroll(), contentPadding = PaddingValues(horizontal = PageSide, vertical = Spacing.xs), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        rows(news, key = { it.url }) { n ->
            NewsCard(n.title, null, n.dateText, n.imageUrl, onClick = { actions.open(n.url, n.title, n.dateText) }, modifier = Modifier.width(276.dp), titleLines = 2, isNew = isNewItem(n.url))
        }
    }
}

/** The site's navy footer: contact centre, WhatsApp, e-mail, address, fax and social accounts, then the independence notice. */
@Composable
private fun SiteFooter(modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    Column(
        modifier.fillMaxWidth().background(KestelWebColors.Main).pageSide().padding(vertical = Spacing.xl),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        FooterAction(WebIcons.Support, stringResource(Res.string.web_contact_center), KestelContact.PHONE) { runCatching { uri.openUri(ExternalLinks.tel(KestelContact.PHONE)) } }
        FooterAction(WebIcons.Chat, stringResource(Res.string.web_contact_whatsapp), KestelContact.PHONE) { runCatching { uri.openUri(KestelContact.WHATSAPP) } }
        Spacer(Modifier.height(Spacing.xs))
        FooterLine(stringResource(Res.string.web_contact_email), KestelContact.EMAIL)
        FooterLine(stringResource(Res.string.web_contact_address), KestelContact.ADDRESS)
        FooterLine(stringResource(Res.string.web_contact_fax), KestelContact.FAX)
        HorizontalDivider(Modifier.padding(vertical = Spacing.s), color = Color.White.copy(alpha = 0.25f))
        Text(stringResource(Res.string.web_independent_title), style = MaterialTheme.typography.titleSmall, color = Color.White)
        Text(stringResource(Res.string.web_independent_body), style = MaterialTheme.typography.bodySmall, color = Color.White, textAlign = TextAlign.Center)
    }
}

@Composable
private fun FooterAction(icon: ImageVector, label: String, value: String, onClick: () -> Unit) {
    Surface(onClick = onClick, color = Color.White.copy(alpha = 0.10f), contentColor = Color.White, shape = RoundedCornerShape(15.dp), modifier = Modifier.fillMaxWidth()) {
        Row(Modifier.padding(horizontal = Spacing.l, vertical = Spacing.m), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.l)) {
            Icon(icon, null, modifier = Modifier.size(32.dp))
            Column {
                Text(label, style = MaterialTheme.typography.bodySmall)
                Text(value, style = MaterialTheme.typography.titleLarge)
            }
        }
    }
}

@Composable
private fun FooterLine(label: String, value: String) {
    Text(
        buildAnnotatedString {
            withStyle(SpanStyle(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)) { append("$label: ") }
            append(value)
        },
        style = MaterialTheme.typography.bodyMedium,
        color = Color.White,
        textAlign = TextAlign.Center,
    )
}

/** "İletişim": one row per way to reach the municipality, the site's own contact menu, then its social accounts. */
@Composable
fun WebContactScreen(go: (String) -> Unit, modifier: Modifier = Modifier) = ContactContent(opener(go, LocalInAppBrowser.current), modifier)

@Composable
private fun ContactContent(open: (Target) -> Unit, modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    val browser = LocalInAppBrowser.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_nav_contact)) }
        padded {
            RowGroup(
                listOf<@Composable () -> Unit>(
                    { ContactRow(WebIcons.Support, stringResource(Res.string.web_contact_center), KestelContact.PHONE) { runCatching { uri.openUri(ExternalLinks.tel(KestelContact.PHONE)) } } },
                    { ContactRow(WebIcons.Chat, stringResource(Res.string.web_contact_whatsapp), KestelContact.PHONE) { runCatching { uri.openUri(KestelContact.WHATSAPP) } } },
                    // The zero-width space lets a large font break the address after the @ sign, not in the middle of a word.
                    { ContactRow(WebIcons.Mail, stringResource(Res.string.web_contact_email), KestelContact.EMAIL.replace("@", "@\u200B"), wrap = true) { runCatching { uri.openUri("mailto:" + KestelContact.EMAIL) } } },
                    { ContactRow(WebIcons.Place, stringResource(Res.string.web_contact_address), KestelContact.ADDRESS, wrap = true) { runCatching { uri.openUri(ExternalLinks.mapSearch(KestelContact.MAP_QUERY)) } } },
                    { ContactRow(WebIcons.Fax, stringResource(Res.string.web_contact_fax), KestelContact.FAX, onClick = null) },
                ),
                inset = 78.dp,
            ) { it() }
        }
        padded { MenuGroup(CONTACT_GROUP.drop(1), open) }
        padded { SectionTitle(stringResource(Res.string.web_social)) }
        padded {
            RowGroup(listOf("Facebook" to ExternalSites.FACEBOOK, "Instagram" to ExternalSites.INSTAGRAM, "X (Twitter)" to ExternalSites.X, "YouTube" to ExternalSites.YOUTUBE)) { (name, url) ->
                MenuRow(name, when (url) { ExternalSites.FACEBOOK -> Art.Facebook; ExternalSites.INSTAGRAM -> Art.Instagram; ExternalSites.X -> Art.X; else -> Art.YouTube }, external = true, onClick = { browser.open(url) })
            }
        }
        padded { IndependentNotice() }
    }
}

@Composable
private fun ContactRow(icon: ImageVector, label: String, value: String, wrap: Boolean = false, onClick: (() -> Unit)?) {
    Row(
        Modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
            .semantics(mergeDescendants = true) {}
            .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        IconBadge(icon, size = 50.dp)
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.bodySmall, color = Color(0xFF56616C))
            val style = MaterialTheme.typography.titleMedium
            if (wrap) {
                Text(value, style = style, color = KestelWebColors.Navy)
            } else {
                // A number broken over two lines is hard to read out: shrink it to fit instead.
                FitLine(value, style, KestelWebColors.Navy)
            }
        }
        if (onClick != null) Icon(WebIcons.Chevron, null, tint = Color(0xFF8796A6))
    }
}

@Composable
internal fun EmergencyStrip(onCall: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().background(Color(0xFFFDECEC), RoundedCornerShape(15.dp)).padding(14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Icon(WebIcons.Emergency, null, tint = Color(0xFFB3121E), modifier = Modifier.size(28.dp))
        Text(stringResource(Res.string.web_request_emergency), style = MaterialTheme.typography.titleSmall, color = Color(0xFF7A0C15), modifier = Modifier.weight(1f))
        RoundAction(WebIcons.Call, stringResource(Res.string.web_call_112), onCall, container = Color(0xFFB3121E))
    }
}

/** "Resmî uygulama değildir" (CLAUDE.md §12): at the foot of the menu, contact and request screens. */
@Composable
fun IndependentNotice(modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().background(KestelWebColors.Tint, RoundedCornerShape(15.dp)).padding(Spacing.l),
        horizontalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Icon(WebIcons.InfoAccess, null, tint = KestelWebColors.Main)
        Column(Modifier.weight(1f)) {
            Text(stringResource(Res.string.web_independent_title), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            Text(stringResource(Res.string.web_independent_body), style = MaterialTheme.typography.bodySmall, color = KestelWebColors.Text)
        }
    }
}
