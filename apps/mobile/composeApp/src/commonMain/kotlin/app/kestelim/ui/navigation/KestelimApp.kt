package app.kestelim.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import app.kestelim.core.deeplink.AppLink
import app.kestelim.core.deeplink.LinkScreen
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import app.kestelim.di.LocalAppContainer
import app.kestelim.feature.event.EventDetailScreen
import app.kestelim.feature.event.EventDetailViewModel
import app.kestelim.feature.event.EventReminderViewModel
import app.kestelim.feature.event.EventsScreen
import app.kestelim.feature.event.EventsViewModel
import app.kestelim.feature.places.PlaceDetailScreen
import app.kestelim.feature.places.PlaceDetailViewModel
import app.kestelim.feature.places.PlacesScreen
import app.kestelim.feature.places.PlacesViewModel
import app.kestelim.feature.outage.OutageDetailScreen
import app.kestelim.feature.outage.OutageDetailViewModel
import app.kestelim.feature.outage.OutagesScreen
import app.kestelim.feature.outage.OutagesViewModel
import app.kestelim.feature.lostfound.LostFoundDetailScreen
import app.kestelim.feature.lostfound.LostFoundDetailViewModel
import app.kestelim.feature.lostfound.LostFoundFormScreen
import app.kestelim.feature.lostfound.LostFoundFormViewModel
import app.kestelim.feature.lostfound.LostFoundListScreen
import app.kestelim.feature.lostfound.LostFoundListViewModel
import app.kestelim.feature.lostfound.MyLostFoundScreen
import app.kestelim.feature.lostfound.MyLostFoundViewModel
import app.kestelim.feature.survey.SurveyDetailScreen
import app.kestelim.feature.survey.SurveyDetailViewModel
import app.kestelim.feature.survey.SurveysScreen
import app.kestelim.feature.survey.SurveysViewModel
import app.kestelim.feature.waste.WasteScreen
import app.kestelim.feature.waste.WasteViewModel
import app.kestelim.feature.auth.LoginScreen
import app.kestelim.feature.auth.LoginViewModel
import app.kestelim.feature.home.HomeScreen
import app.kestelim.feature.home.HomeViewModel
import app.kestelim.feature.home.QuickAction
import app.kestelim.feature.announcement.AnnouncementDetailScreen
import app.kestelim.feature.appointment.AppointmentDetailScreen
import app.kestelim.feature.appointment.AppointmentDetailViewModel
import app.kestelim.feature.appointment.AppointmentsHomeScreen
import app.kestelim.feature.appointment.MyAppointmentsSection
import app.kestelim.feature.appointment.MyAppointmentsViewModel
import app.kestelim.feature.appointment.BookingScreen
import app.kestelim.feature.appointment.BookingViewModel
import app.kestelim.feature.announcement.AnnouncementDetailViewModel
import app.kestelim.feature.announcement.AnnouncementsScreen
import app.kestelim.feature.announcement.AnnouncementsViewModel
import app.kestelim.feature.complaint.ComplaintDetailScreen
import app.kestelim.feature.complaint.ComplaintDetailViewModel
import app.kestelim.feature.complaint.ComplaintFormScreen
import app.kestelim.feature.complaint.MyComplaintsSection
import app.kestelim.feature.complaint.MyComplaintsViewModel
import app.kestelim.feature.complaint.ComplaintFormViewModel
import app.kestelim.feature.complaint.ComplaintsHomeScreen
import app.kestelim.feature.complaint.ComplaintsHomeViewModel
import app.kestelim.feature.emergency.EmergencyContactsScreen
import app.kestelim.feature.emergency.EmergencyContactsViewModel
import app.kestelim.feature.library.LibraryScreen
import app.kestelim.feature.library.LibraryViewModel
import app.kestelim.feature.market.MarketScreen
import app.kestelim.feature.neighborhood.NeighborhoodsScreen
import app.kestelim.feature.neighborhood.NeighborhoodsViewModel
import app.kestelim.feature.market.MarketViewModel
import app.kestelim.feature.pharmacy.PharmacyScreen
import app.kestelim.feature.pharmacy.PharmacyViewModel
import app.kestelim.feature.services.ServiceEntry
import app.kestelim.feature.services.ServicesScreen
import app.kestelim.feature.profile.ProfileScreen
import app.kestelim.feature.profile.ProfileViewModel
import app.kestelim.resources.Res
import app.kestelim.resources.nav_appointments
import app.kestelim.resources.nav_complaints
import app.kestelim.resources.nav_home
import app.kestelim.resources.nav_profile
import app.kestelim.resources.nav_services
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** The five bottom tabs (CLAUDE.md §6.1). */
enum class TopLevelDestination(val route: String, val label: StringResource, val icon: ImageVector) {
    HOME("home", Res.string.nav_home, Icons.Filled.Home),
    APPOINTMENTS("appointments", Res.string.nav_appointments, Icons.Filled.DateRange),
    COMPLAINTS("complaints", Res.string.nav_complaints, Icons.Filled.Edit),
    SERVICES("services", Res.string.nav_services, Icons.AutoMirrored.Filled.List),
    PROFILE("profile", Res.string.nav_profile, Icons.Filled.Person),
}

private const val LOGIN_ROUTE = "login"
private const val BOOKING_ROUTE = "booking"
private const val COMPLAINT_FORM_ROUTE = "complaint/new"
private const val ROUTE_ID = "id"
private const val APPOINTMENT_DETAIL_ROUTE = "appointment/{$ROUTE_ID}"
private const val COMPLAINT_DETAIL_ROUTE = "complaints/{$ROUTE_ID}"

/** Screens opened from the Services tab or a home quick action. */
private val ServiceEntry.route: String
    get() = when (this) {
        ServiceEntry.PHARMACIES -> "pharmacies"
        ServiceEntry.MARKETS -> "markets"
        ServiceEntry.LIBRARY -> "library"
        ServiceEntry.ANNOUNCEMENTS -> "announcements"
        ServiceEntry.EVENTS -> "events"
        ServiceEntry.PLACES -> "places"
        ServiceEntry.WASTE -> "waste"
        ServiceEntry.OUTAGES -> "outages"
        ServiceEntry.SURVEYS -> "surveys"
        ServiceEntry.LOST_FOUND -> "lost-found"
        ServiceEntry.CONTACTS -> "contacts"
        ServiceEntry.NEIGHBORHOODS -> "neighborhoods"
    }

private const val ANNOUNCEMENT_ID = "id"
private const val ANNOUNCEMENT_DETAIL_ROUTE = "announcement/{$ANNOUNCEMENT_ID}"
private const val EVENT_DETAIL_ROUTE = "event/{$ANNOUNCEMENT_ID}"
private const val OUTAGE_DETAIL_ROUTE = "outage/{$ANNOUNCEMENT_ID}"
private const val SURVEY_DETAIL_ROUTE = "survey/{$ANNOUNCEMENT_ID}"
private const val LOST_FOUND_DETAIL_ROUTE = "lost-found/item/{$ANNOUNCEMENT_ID}"
private const val LOST_FOUND_NEW_ROUTE = "lost-found/new"
private const val LOST_FOUND_MINE_ROUTE = "lost-found/mine"
private const val PLACE_DETAIL_ROUTE = "place/{$ANNOUNCEMENT_ID}"

@Composable
fun KestelimApp(navController: NavHostController = rememberNavController()) {
    val container = LocalAppContainer.current
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route
    val showBottomBar = currentRoute != LOGIN_ROUTE
    // "Telefonla ulaşın" on error screens: the verified numbers list (CLAUDE.md §9).
    val callAlternative: () -> Unit = { navController.navigate(ServiceEntry.CONTACTS.route) { launchSingleTop = true } }

    // Notification taps and kestelim:// links (K-152): opened once, after the graph exists (cold start too).
    val pendingLink by container.deepLinks.link.collectAsState()
    // Wait for the first back-stack entry: before NavHost has set its graph, navigate() throws (cold start).
    val graphReady = backStackEntry != null
    LaunchedEffect(pendingLink, graphReady) {
        if (pendingLink != null && graphReady) container.deepLinks.take()?.let { navController.openLink(it) }
    }

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    TopLevelDestination.entries.forEach { dest ->
                        NavigationBarItem(
                            selected = currentRoute == dest.route,
                            onClick = { navController.navigateToTab(dest) },
                            icon = { Icon(dest.icon, contentDescription = null) },
                            label = { Text(stringResource(dest.label)) },
                        )
                    }
                }
            }
        },
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = TopLevelDestination.HOME.route,
            modifier = Modifier.padding(innerPadding),
        ) {
            composable(TopLevelDestination.HOME.route) {
                val display by container.displaySettings.state.collectAsStateWithLifecycle()
                HomeScreen(
                    seniorMode = display.seniorMode,
                    viewModel = viewModel {
                        HomeViewModel(
                            repository = container.homeRepository,
                            clock = container.clock,
                            libraryRepository = container.libraryRepository,
                            outageRepository = container.outageRepository,
                            neighborhoodId = { container.myNeighborhood.state.value?.id },
                        )
                    },
                    onQuickAction = { action -> navController.openQuickAction(action) },
                    onOpenAnnouncement = { id -> navController.navigate("announcement/$id") },
                    onOpenLibrary = { navController.navigate(ServiceEntry.LIBRARY.route) },
                    onOpenOutages = { navController.navigate(ServiceEntry.OUTAGES.route) },
                )
            }
            composable(TopLevelDestination.APPOINTMENTS.route) {
                val mine = viewModel { MyAppointmentsViewModel(container.tokenStore, container.appointmentRepository, container.clock) }
                // Back from booking or a cancelled appointment: show the fresh list.
                LaunchedEffect(mine) { mine.refresh() }
                AppointmentsHomeScreen(
                    onNew = { navController.navigate(BOOKING_ROUTE) },
                    onCallAlternative = callAlternative,
                    mine = {
                        MyAppointmentsSection(
                            viewModel = mine,
                            onOpen = { id -> navController.navigate("appointment/$id") },
                            onLogin = { navController.navigate(LOGIN_ROUTE) },
                        )
                    },
                )
            }
            composable(APPOINTMENT_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ROUTE_ID).orEmpty()
                AppointmentDetailScreen(
                    viewModel = viewModel(key = "appointment-$id") {
                        AppointmentDetailViewModel(container.appointmentRepository, id, container.clock)
                    },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(BOOKING_ROUTE) {
                BookingScreen(
                    viewModel = viewModel { BookingViewModel(container.appointmentRepository, container.clock) },
                    onExit = { navController.popBackStack() },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onOpenProfile = { navController.navigateToTab(TopLevelDestination.PROFILE) },
                    onOpenMine = { navController.navigateToTab(TopLevelDestination.APPOINTMENTS) },
                    onCallAlternative = callAlternative,
                )
            }
            // The 112 callout is real, verified content (K-024), so it is shown before the features exist.
            composable(TopLevelDestination.COMPLAINTS.route) {
                val home = viewModel { ComplaintsHomeViewModel(container.complaintRepository) }
                // Each visit retries complaints that were saved offline (K-064).
                LaunchedEffect(home) { home.sendPending() }
                val mineComplaints = viewModel { MyComplaintsViewModel(container.tokenStore, container.complaintRepository) }
                LaunchedEffect(mineComplaints) { mineComplaints.refresh() }
                ComplaintsHomeScreen(
                    viewModel = home,
                    onNew = { navController.navigate(COMPLAINT_FORM_ROUTE) },
                    mine = {
                        MyComplaintsSection(
                            viewModel = mineComplaints,
                            onOpen = { trackingNo -> navController.navigate("complaints/$trackingNo") },
                            onLogin = { navController.navigate(LOGIN_ROUTE) },
                        )
                    },
                )
            }
            composable(COMPLAINT_DETAIL_ROUTE) { entry ->
                val trackingNo = entry.savedStateHandle.get<String>(ROUTE_ID).orEmpty()
                ComplaintDetailScreen(
                    viewModel = viewModel(key = "complaint-$trackingNo") { ComplaintDetailViewModel(container.complaintRepository, trackingNo) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(COMPLAINT_FORM_ROUTE) {
                ComplaintFormScreen(
                    viewModel = viewModel { ComplaintFormViewModel(container.complaintRepository) },
                    onBack = { navController.popBackStack() },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onOpenProfile = { navController.navigateToTab(TopLevelDestination.PROFILE) },
                    onCallAlternative = callAlternative,
                )
            }
            composable(TopLevelDestination.SERVICES.route) {
                ServicesScreen(onOpen = { navController.navigate(it.route) })
            }
            composable(ServiceEntry.PHARMACIES.route) {
                PharmacyScreen(
                    viewModel = viewModel { PharmacyViewModel(container.pharmacyRepository, container.clock) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.CONTACTS.route) {
                EmergencyContactsScreen(
                    viewModel = viewModel { EmergencyContactsViewModel(container.localInfoRepository, container.clock) },
                    onBack = { navController.popBackStack() },
                )
            }
            composable(ServiceEntry.NEIGHBORHOODS.route) {
                NeighborhoodsScreen(
                    viewModel = viewModel { NeighborhoodsViewModel(container.localInfoRepository, container.clock) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.ANNOUNCEMENTS.route) {
                AnnouncementsScreen(
                    viewModel = viewModel { AnnouncementsViewModel(container.localInfoRepository, container.clock) },
                    onOpen = { id -> navController.navigate("announcement/$id") },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ANNOUNCEMENT_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ANNOUNCEMENT_ID).orEmpty()
                AnnouncementDetailScreen(
                    viewModel = viewModel(key = "announcement-$id") {
                        AnnouncementDetailViewModel(container.localInfoRepository, container.clock, id)
                    },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.LIBRARY.route) {
                LibraryScreen(
                    viewModel = viewModel { LibraryViewModel(container.tokenStore, container.libraryRepository, container.clock) },
                    onBack = { navController.popBackStack() },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onOpenProfile = { navController.navigateToTab(TopLevelDestination.PROFILE) },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.EVENTS.route) {
                EventsScreen(
                    viewModel = viewModel { EventsViewModel(container.eventRepository, container.clock) },
                    onOpen = { id -> navController.navigate("event/$id") },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(EVENT_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ANNOUNCEMENT_ID).orEmpty()
                EventDetailScreen(
                    viewModel = viewModel(key = "event-$id") { EventDetailViewModel(container.eventRepository, container.clock, id) },
                    reminder = viewModel(key = "event-reminder-$id") {
                        EventReminderViewModel(container.tokenStore, container.eventRepository, id)
                    },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.LOST_FOUND.route) {
                LostFoundListScreen(
                    viewModel = viewModel { LostFoundListViewModel(container.lostFoundRepository, container.clock) },
                    onOpen = { id -> navController.navigate("lost-found/item/$id") },
                    onNew = { navController.navigate(LOST_FOUND_NEW_ROUTE) },
                    onMine = { navController.navigate(LOST_FOUND_MINE_ROUTE) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(LOST_FOUND_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ANNOUNCEMENT_ID).orEmpty()
                LostFoundDetailScreen(
                    viewModel = viewModel(key = "lost-found-$id") { LostFoundDetailViewModel(container.lostFoundRepository, container.tokenStore, id) },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(LOST_FOUND_NEW_ROUTE) {
                LostFoundFormScreen(
                    viewModel = viewModel {
                        LostFoundFormViewModel(
                            repository = container.lostFoundRepository,
                            tokenStore = container.tokenStore,
                            loadNeighborhoods = container.localInfoRepository::neighborhoods,
                            myNeighborhood = container.myNeighborhood.state.value,
                            clock = container.clock,
                        )
                    },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onDone = {
                        navController.navigate(LOST_FOUND_MINE_ROUTE) { popUpTo(LOST_FOUND_NEW_ROUTE) { inclusive = true } }
                    },
                    onBack = { navController.popBackStack() },
                )
            }
            composable(LOST_FOUND_MINE_ROUTE) {
                val mine = viewModel { MyLostFoundViewModel(container.lostFoundRepository, container.tokenStore) }
                MyLostFoundScreen(
                    viewModel = mine,
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                    now = container.clock.now(),
                )
            }
            composable(ServiceEntry.SURVEYS.route) {
                val surveys = viewModel { SurveysViewModel(container.surveyRepository, container.tokenStore, container.myNeighborhood, container.clock) }
                // Back from voting: show the "Oy verdiniz" mark.
                LaunchedEffect(surveys) { surveys.refresh() }
                SurveysScreen(
                    viewModel = surveys,
                    onOpen = { id -> navController.navigate("survey/$id") },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(SURVEY_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ANNOUNCEMENT_ID).orEmpty()
                SurveyDetailScreen(
                    viewModel = viewModel(key = "survey-$id") {
                        SurveyDetailViewModel(container.surveyRepository, container.tokenStore, id, container.clock)
                    },
                    onLogin = { navController.navigate(LOGIN_ROUTE) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.OUTAGES.route) {
                OutagesScreen(
                    viewModel = viewModel { OutagesViewModel(container.outageRepository, container.myNeighborhood, container.localInfoRepository::neighborhoods, container.clock) },
                    onOpen = { id -> navController.navigate("outage/$id") },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(OUTAGE_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ANNOUNCEMENT_ID).orEmpty()
                OutageDetailScreen(
                    viewModel = viewModel(key = "outage-$id") { OutageDetailViewModel(container.outageRepository, container.clock, id) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.WASTE.route) {
                WasteScreen(
                    viewModel = viewModel {
                        WasteViewModel(
                            repository = container.wasteRepository,
                            myNeighborhood = container.myNeighborhood,
                            loadNeighborhoods = container.localInfoRepository::neighborhoods,
                            profileNeighborhood = container::profileNeighborhood,
                            clock = container.clock,
                        )
                    },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.PLACES.route) {
                PlacesScreen(
                    viewModel = viewModel { PlacesViewModel(container.poiRepository, container.clock) },
                    onOpen = { id -> navController.navigate("place/$id") },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(PLACE_DETAIL_ROUTE) { entry ->
                val id = entry.savedStateHandle.get<String>(ANNOUNCEMENT_ID).orEmpty()
                PlaceDetailScreen(
                    viewModel = viewModel(key = "place-$id") { PlaceDetailViewModel(container.poiRepository, container.clock, id) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(ServiceEntry.MARKETS.route) {
                MarketScreen(
                    viewModel = viewModel { MarketViewModel(container.marketRepository, container.clock) },
                    onBack = { navController.popBackStack() },
                    onCallAlternative = callAlternative,
                )
            }
            composable(TopLevelDestination.PROFILE.route) {
                val display by container.displaySettings.state.collectAsStateWithLifecycle()
                val language by container.languageSettings.state.collectAsStateWithLifecycle()
                ProfileScreen(
                    display = display,
                    onLargeText = container.displaySettings::setLargeText,
                    onSeniorMode = container.displaySettings::setSeniorMode,
                    language = language,
                    onLanguage = container.languageSettings::set,
                    viewModel = viewModel {
                        ProfileViewModel(
                            tokenStore = container.tokenStore,
                            authRepository = container.authRepository,
                            repository = container.profileRepository,
                            pushConfigured = container.pushTokens.isConfigured,
                            onPushChanged = container.deviceRegistrar::refresh,
                            loadNeighborhoods = container.localInfoRepository::neighborhoods,
                            clock = container.clock,
                        )
                    },
                    onLoginClick = { navController.navigate(LOGIN_ROUTE) },
                    onCallAlternative = callAlternative,
                )
            }
            composable(LOGIN_ROUTE) {
                LoginScreen(
                    viewModel = viewModel { LoginViewModel(container.authRepository) },
                    onBack = { navController.popBackStack() },
                    onLoggedIn = { navController.popBackStack() },
                )
            }
        }
    }
}

/**
 * Quick actions open the feature screen when it exists, otherwise the tab that will host it.
 * Feature screens are pushed on top of the Services tab so "back" lands somewhere sensible.
 */
private fun NavHostController.openQuickAction(action: QuickAction) {
    val service = when (action) {
        QuickAction.PHARMACY -> ServiceEntry.PHARMACIES
        QuickAction.MARKET -> ServiceEntry.MARKETS
        QuickAction.EMERGENCY -> ServiceEntry.CONTACTS
        QuickAction.ANNOUNCEMENTS -> ServiceEntry.ANNOUNCEMENTS
        else -> null
    }
    when {
        service != null -> navigate(service.route)
        action == QuickAction.APPOINTMENT -> navigateToTab(TopLevelDestination.APPOINTMENTS)
        action == QuickAction.COMPLAINT -> navigateToTab(TopLevelDestination.COMPLAINTS)
        else -> navigateToTab(TopLevelDestination.SERVICES)
    }
}

private fun NavHostController.navigateToTab(dest: TopLevelDestination) {
    navigate(dest.route) {
        // Home is the start destination: tabs never stack on top of each other.
        popUpTo(TopLevelDestination.HOME.route) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}

/**
 * Opens a deep link (K-152). Detail screens are pushed on top of their list or tab, so "back" leads to the list
 * and then home, as if the user had walked there.
 */
internal fun NavHostController.openLink(link: AppLink) {
    fun service(entry: ServiceEntry) = navigate(entry.route) {
        popUpTo(TopLevelDestination.HOME.route)
        launchSingleTop = true
    }
    fun detail(route: String) = navigate(route) { launchSingleTop = true }
    when (link) {
        is AppLink.Appointment -> { navigateToTab(TopLevelDestination.APPOINTMENTS); detail("appointment/${link.id}") }
        is AppLink.Complaint -> { navigateToTab(TopLevelDestination.COMPLAINTS); detail("complaints/${link.trackingNo}") }
        is AppLink.Event -> { service(ServiceEntry.EVENTS); detail("event/${link.id}") }
        is AppLink.Outage -> { service(ServiceEntry.OUTAGES); detail("outage/${link.id}") }
        is AppLink.Announcement -> { service(ServiceEntry.ANNOUNCEMENTS); detail("announcement/${link.id}") }
        is AppLink.Survey -> { service(ServiceEntry.SURVEYS); detail("survey/${link.id}") }
        is AppLink.LostFound -> { service(ServiceEntry.LOST_FOUND); detail("lost-found/item/${link.id}") }
        is AppLink.SitePage -> service(ServiceEntry.ANNOUNCEMENTS)
        is AppLink.Place -> { service(ServiceEntry.PLACES); detail("place/${link.id}") }
        is AppLink.Screen -> when (link.screen) {
            LinkScreen.HOME, LinkScreen.WEATHER, LinkScreen.DAYS -> navigateToTab(TopLevelDestination.HOME)
            LinkScreen.MY_APPOINTMENTS -> navigateToTab(TopLevelDestination.APPOINTMENTS)
            LinkScreen.MY_COMPLAINTS -> navigateToTab(TopLevelDestination.COMPLAINTS)
            LinkScreen.PROFILE -> navigateToTab(TopLevelDestination.PROFILE)
            LinkScreen.PHARMACIES -> service(ServiceEntry.PHARMACIES)
            LinkScreen.MARKETS -> service(ServiceEntry.MARKETS)
            LinkScreen.ANNOUNCEMENTS -> service(ServiceEntry.ANNOUNCEMENTS)
            LinkScreen.EVENTS -> service(ServiceEntry.EVENTS)
            LinkScreen.OUTAGES -> service(ServiceEntry.OUTAGES)
            LinkScreen.SURVEYS -> service(ServiceEntry.SURVEYS)
            LinkScreen.LOST_FOUND -> service(ServiceEntry.LOST_FOUND)
            LinkScreen.PLACES -> service(ServiceEntry.PLACES)
            LinkScreen.WASTE -> service(ServiceEntry.WASTE)
            LinkScreen.LIBRARY -> service(ServiceEntry.LIBRARY)
            LinkScreen.CONTACTS -> service(ServiceEntry.CONTACTS)
            LinkScreen.NEIGHBORHOODS -> service(ServiceEntry.NEIGHBORHOODS)
        }
    }
}
