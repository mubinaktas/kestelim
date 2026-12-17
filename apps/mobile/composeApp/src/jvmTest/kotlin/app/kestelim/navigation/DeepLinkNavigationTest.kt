package app.kestelim.navigation

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import androidx.navigation.NavHostController
import androidx.navigation.compose.rememberNavController
import app.kestelim.a11y.A11yHost
import app.kestelim.core.PlatformInfo
import app.kestelim.core.deeplink.AppLink
import app.kestelim.core.deeplink.DeepLinks
import app.kestelim.core.deeplink.LinkScreen
import app.kestelim.di.AppContainer
import app.kestelim.di.LocalAppContainer
import app.kestelim.testing.InMemoryBlobStore
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.ui.navigation.KestelimApp
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respondError
import io.ktor.http.HttpStatusCode
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

/**
 * Notification taps and kestelim:// links open the right screen in the real navigation graph (K-152), with the
 * list (or tab) underneath so "back" goes where the user expects. The API answers 503: screens show their error
 * state, which is enough here.
 */
@OptIn(ExperimentalTestApi::class)
class DeepLinkNavigationTest {

    private fun container() = AppContainer(
        apiBaseUrl = "http://localhost/",
        httpEngine = MockEngine { respondError(HttpStatusCode.ServiceUnavailable) },
        secureStore = InMemoryKeyValueStore(),
        prefsStore = InMemoryKeyValueStore(),
        platformInfo = PlatformInfo("ANDROID", "test", "test"),
        complaintPhotoStore = InMemoryBlobStore(),
    )

    /** Offers [link] (before or after the UI exists) and returns (current route, route below it, id argument). */
    private fun open(link: AppLink?, beforeUi: Boolean = false): Triple<String?, String?, String?> {
        var result: Triple<String?, String?, String?> = Triple(null, null, null)
        runComposeUiTest {
            val c = container()
            lateinit var nav: NavHostController
            if (beforeUi) c.deepLinks.offer(link)
            setContent {
                CompositionLocalProvider(LocalAppContainer provides c) {
                    nav = rememberNavController()
                    A11yHost { KestelimApp(nav) }
                }
            }
            waitForIdle()
            if (!beforeUi) {
                c.deepLinks.offer(link)
                waitForIdle()
            }
            val current = nav.currentBackStackEntry
            result = Triple(
                current?.destination?.route,
                nav.previousBackStackEntry?.destination?.route,
                current?.savedStateHandle?.get<String>("id"),
            )
            assertNull(c.deepLinks.link.value, "a link is opened once and then cleared")
        }
        return result
    }

    @Test
    fun complaintPushOpensTheReportOnTopOfMyReports() {
        val link = DeepLinks.fromPush(mapOf("type" to "complaint", "id" to "x", "trackingNo" to "KST-2026-000123"))
        assertEquals(Triple("complaints/{id}", "complaints", "KST-2026-000123"), open(link))
    }

    @Test
    fun appointmentReminderOpensTheAppointmentCard() {
        assertEquals(Triple("appointment/{id}", "appointments", "a1"), open(AppLink.Appointment("a1")))
    }

    @Test
    fun linkOfferedBeforeTheUiExistsIsOpenedOnColdStart() {
        assertEquals(Triple("event/{id}", "events", "e1"), open(AppLink.Event("e1"), beforeUi = true))
    }

    @Test
    fun outageAnnouncementSurveyLostFoundAndPlace() {
        assertEquals(Triple("outage/{id}", "outages", "o1"), open(AppLink.Outage("o1")))
        assertEquals(Triple("announcement/{id}", "announcements", "n1"), open(AppLink.Announcement("n1")))
        assertEquals(Triple("survey/{id}", "surveys", "s1"), open(AppLink.Survey("s1")))
        assertEquals(Triple("lost-found/item/{id}", "lost-found", "l1"), open(AppLink.LostFound("l1")))
        assertEquals(Triple("place/{id}", "places", "p1"), open(AppLink.Place("p1")))
    }

    @Test
    fun listScreensSitDirectlyOnHome() {
        assertEquals("pharmacies" to "home", open(AppLink.Screen(LinkScreen.PHARMACIES)).let { it.first to it.second })
        assertEquals("library" to "home", open(AppLink.Screen(LinkScreen.LIBRARY)).let { it.first to it.second })
        assertEquals("appointments" to "home", open(AppLink.Screen(LinkScreen.MY_APPOINTMENTS)).let { it.first to it.second })
    }

    @Test
    fun noLinkLeavesTheAppOnHome() {
        assertEquals("home", open(null).first)
        assertEquals("home", open(DeepLinks.fromUri("kestelim://admin")).first)
    }
}
