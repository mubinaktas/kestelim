package app.kestelim.di

import androidx.compose.runtime.staticCompositionLocalOf
import app.kestelim.core.PlatformInfo
import app.kestelim.core.deeplink.PendingDeepLink
import app.kestelim.core.image.createImageHttpClient
import app.kestelim.core.photo.BlobStore
import app.kestelim.core.push.NoPushTokenSource
import app.kestelim.core.push.PushTokenSource
import app.kestelim.data.appointment.AppointmentApi
import app.kestelim.data.appointment.AppointmentRepository
import app.kestelim.data.appointment.NetworkAppointmentRepository
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.InstallationIdProvider
import app.kestelim.data.auth.NetworkAuthRepository
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.TokenStore
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.complaint.ComplaintApi
import app.kestelim.data.complaint.ComplaintOutbox
import app.kestelim.data.complaint.ComplaintRepository
import app.kestelim.data.complaint.NetworkComplaintRepository
import app.kestelim.data.event.EventApi
import app.kestelim.data.event.EventRepository
import app.kestelim.data.event.NetworkEventRepository
import app.kestelim.data.home.HomeApi
import app.kestelim.data.home.HomeRepository
import app.kestelim.data.home.NetworkHomeRepository
import app.kestelim.data.library.LibraryApi
import app.kestelim.data.library.LibraryRepository
import app.kestelim.data.library.NetworkLibraryRepository
import app.kestelim.data.localinfo.LocalInfoApi
import app.kestelim.data.localinfo.LocalInfoRepository
import app.kestelim.data.localinfo.NetworkLocalInfoRepository
import app.kestelim.data.lostfound.LostFoundApi
import app.kestelim.data.lostfound.LostFoundRepository
import app.kestelim.data.lostfound.NetworkLostFoundRepository
import app.kestelim.data.market.MarketApi
import app.kestelim.data.market.MarketRepository
import app.kestelim.data.market.NetworkMarketRepository
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.outage.NetworkOutageRepository
import app.kestelim.data.outage.OutageApi
import app.kestelim.data.outage.OutageRepository
import app.kestelim.data.pharmacy.NetworkPharmacyRepository
import app.kestelim.data.pharmacy.PharmacyApi
import app.kestelim.data.pharmacy.PharmacyRepository
import app.kestelim.data.poi.NetworkPoiRepository
import app.kestelim.data.poi.PoiApi
import app.kestelim.data.poi.PoiRepository
import app.kestelim.data.profile.NetworkProfileRepository
import app.kestelim.data.profile.ProfileApi
import app.kestelim.data.profile.ProfileRepository
import app.kestelim.data.push.DeviceApi
import app.kestelim.data.push.DeviceRegistrar
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.settings.DisplaySettings
import app.kestelim.data.settings.LanguageSettings
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.settings.NeighborhoodRef
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.data.survey.NetworkSurveyRepository
import app.kestelim.data.survey.SurveyApi
import app.kestelim.data.survey.SurveyRepository
import app.kestelim.data.waste.NetworkWasteRepository
import app.kestelim.data.waste.WasteApi
import app.kestelim.data.waste.WasteRepository
import app.kestelim.feature.widget.TodayWidgetRefresher
import app.kestelim.feature.widget.TodayWidgetStore
import app.kestelim.web.source.AlertScheduler
import app.kestelim.web.request.ReportSender
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.KestelWebFetcher
import app.kestelim.web.source.NewsAlerts
import app.kestelim.web.source.NoAlertScheduler
import app.kestelim.web.source.createPageHttpClient
import io.ktor.client.engine.HttpClientEngine
import kotlin.time.Clock
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

/**
 * Manual dependency wiring shared by Android and iOS (docs/KARARLAR.md K-021).
 * Created once per process by the platform entry point.
 */
class AppContainer(
    apiBaseUrl: String,
    httpEngine: HttpClientEngine,
    secureStore: KeyValueStore,
    prefsStore: KeyValueStore,
    platformInfo: PlatformInfo,
    /** App-private, not backed up: photos of complaints waiting to be sent (K-068). */
    complaintPhotoStore: BlobStore,
    /** FCM token source; [NoPushTokenSource] while no Firebase project is configured (K-091). */
    val pushTokens: PushTokenSource = NoPushTokenSource,
    /** Looks for new announcements in the background when the user asked for it (K-203). */
    alertScheduler: AlertScheduler = NoAlertScheduler,
    /** Notification taps and `kestelim://` links waiting for the navigation host (K-152). */
    val deepLinks: PendingDeepLink = PendingDeepLink(),
) {
    /** Shown on "Uygulama Hakkında" (K-201). */
    val appVersion: String? = platformInfo.appVersion

    private val installation = InstallationIdProvider(prefsStore)

    /** Complaints that could not be sent yet; secure store, cleared on logout (K-064). */
    private val complaintOutbox = ComplaintOutbox(secureStore, complaintPhotoStore)

    val tokenStore: TokenStore = SecureTokenStore(secureStore, startFresh = installation.isFreshInstall)

    init {
        installation.get() // mark this install as seen
    }

    private val httpClient = createHttpClient(httpEngine, apiBaseUrl)

    /** Images only (K-137): no base URL, no tokens. */
    val imageHttpClient = createImageHttpClient(httpEngine)

    private val authApi = AuthApi(httpClient)

    val authRepository: AuthRepository = NetworkAuthRepository(
        api = authApi,
        tokenStore = tokenStore,
        installationId = installation::get,
        platform = platformInfo,
        onLogout = complaintOutbox::clear,
    )

    val clock: Clock = Clock.System

    /** "Büyük yazı" and "Yaşlı modu" (K-092); work without login. */
    val displaySettings = DisplaySettings(prefsStore)

    /** First-start introduction of the website-derived app (K-197). */
    val webIntro = app.kestelim.web.ui.IntroState(prefsStore)

    /** App language (K-135); Turkish unless the user picks another in Profil > Dil. */
    val languageSettings = LanguageSettings(prefsStore)

    /** Offline copies of public lists (pharmacies, markets, numbers); see docs/KARARLAR.md K-060. */
    private val cache = JsonCache(prefsStore, clock)

    /** Content read from the official kestel.bel.tr pages, with offline copies (K-180, K-184). */
    val webContent = KestelWebContent(KestelWebFetcher(createPageHttpClient(httpEngine), clock), cache, clock, work = Dispatchers.Default, panelDuty = app.kestelim.web.source.PanelDuty.forServer(apiBaseUrl) { httpClient })

    /** Null while no server is set up for the municipality's panel (K-279). */
    val reportSender = ReportSender.forServer(apiBaseUrl) { httpClient }

    val newsAlerts = NewsAlerts(webContent, prefsStore, clock, alertScheduler)

    val pharmacyRepository: PharmacyRepository = NetworkPharmacyRepository(PharmacyApi(httpClient), cache, clock)

    val marketRepository: MarketRepository = NetworkMarketRepository(MarketApi(httpClient), cache, clock)

    val homeRepository: HomeRepository = NetworkHomeRepository(HomeApi(httpClient), cache, clock)

    /** Home-screen widget data (K-096); the snapshot is stored next to the offline cache. */
    val todayWidget = TodayWidgetRefresher(homeRepository, TodayWidgetStore(prefsStore), clock)

    /** "Mahallem" (K-131): works without login; the profile neighbourhood fills it the first time. */
    val myNeighborhood = MyNeighborhood(prefsStore)

    val outageRepository: OutageRepository = NetworkOutageRepository(OutageApi(httpClient), cache, clock)

    val wasteRepository: WasteRepository = NetworkWasteRepository(WasteApi(httpClient), cache, clock)

    val poiRepository: PoiRepository = NetworkPoiRepository(PoiApi(httpClient), cache, clock)

    val localInfoRepository: LocalInfoRepository = NetworkLocalInfoRepository(LocalInfoApi(httpClient), cache, clock)

    /** Calls that need the citizen's session; refreshes tokens single-flight (docs/API.md). */
    private val authorizedClient = AuthorizedClient(httpClient, authApi, tokenStore)

    val eventRepository: EventRepository = NetworkEventRepository(EventApi(httpClient, authorizedClient), cache, clock)

    val lostFoundRepository: LostFoundRepository =
        NetworkLostFoundRepository(LostFoundApi(httpClient, authorizedClient), cache, clock)

    val surveyRepository: SurveyRepository = NetworkSurveyRepository(SurveyApi(httpClient, authorizedClient), cache, clock)

    val profileRepository: ProfileRepository = NetworkProfileRepository(ProfileApi(authorizedClient), tokenStore)

    /** The logged-in citizen's profile neighbourhood; null for guests or when the profile cannot be read. */
    suspend fun profileNeighborhood(): NeighborhoodRef? {
        if (!tokenStore.isLoggedIn.value) return null
        val profile = (profileRepository.me() as? ApiResult.Success)?.value ?: return null
        return profile.neighborhood?.let { NeighborhoodRef(it.id, it.name) }
    }

    val complaintRepository: ComplaintRepository =
        NetworkComplaintRepository(ComplaintApi(httpClient, authorizedClient), complaintOutbox, cache, clock)

    private val appointmentApi = AppointmentApi(httpClient, authorizedClient)

    val appointmentRepository: AppointmentRepository = NetworkAppointmentRepository(appointmentApi)

    val libraryRepository: LibraryRepository =
        NetworkLibraryRepository(LibraryApi(httpClient, authorizedClient), appointmentApi, cache, clock)

    /** Work that outlives a screen (device registration); lives as long as the process. */
    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    /** POST /devices after login, on token change and after the notification permission answer (K-091). */
    val deviceRegistrar = DeviceRegistrar(
        api = DeviceApi(authorizedClient),
        tokenStore = tokenStore,
        installationId = installation::get,
        platform = platformInfo,
        tokens = pushTokens,
        prefs = prefsStore,
        clock = clock,
        scope = appScope,
    ).also { it.start() }
}

val LocalAppContainer = staticCompositionLocalOf<AppContainer> { error("AppContainer is not provided") }
