package app.kestelim.core.deeplink

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class DeepLinksTest {
    private val uuid = "3f2b8c1e-0d5a-4c7e-9a61-2b7f0e9d4a10"

    @Test
    fun pushPayloadsFromTheApiOpenTheirDetailScreens() {
        assertEquals(AppLink.Appointment(uuid), DeepLinks.fromPush(mapOf("type" to "appointment", "id" to uuid)))
        assertEquals(
            AppLink.Complaint("KST-2026-000123"),
            DeepLinks.fromPush(mapOf("type" to "complaint", "id" to uuid, "trackingNo" to "KST-2026-000123")),
        )
        assertEquals(AppLink.Event(uuid), DeepLinks.fromPush(mapOf("type" to "event", "id" to uuid)))
        assertEquals(AppLink.Outage(uuid), DeepLinks.fromPush(mapOf("type" to "outage", "id" to uuid)))
        assertEquals(AppLink.Screen(LinkScreen.LIBRARY), DeepLinks.fromPush(mapOf("type" to "library-event", "id" to uuid)))
    }

    @Test
    fun campaignLinksFollowThePanelChoice() {
        fun campaign(link: String?, id: String? = null) =
            DeepLinks.fromPush(buildMap { put("type", "campaign"); put("campaignId", uuid); link?.let { put("link", it) }; id?.let { put("linkId", it) } })
        assertEquals(AppLink.Announcement(uuid), campaign("announcement", uuid))
        assertEquals(AppLink.Screen(LinkScreen.ANNOUNCEMENTS), campaign("announcement"))
        assertEquals(AppLink.Event(uuid), campaign("event", uuid))
        assertEquals(AppLink.Screen(LinkScreen.MARKETS), campaign("market"))
        assertEquals(AppLink.Screen(LinkScreen.PHARMACIES), campaign("pharmacy"))
        assertEquals(AppLink.Screen(LinkScreen.MY_APPOINTMENTS), campaign("appointments"))
        assertEquals(AppLink.Screen(LinkScreen.CONTACTS), campaign("emergency"))
        assertEquals(AppLink.Screen(LinkScreen.HOME), campaign(null))
        assertEquals(AppLink.Screen(LinkScreen.HOME), campaign("something-new"))
    }

    @Test
    fun badOrMissingIdsFallBackToTheListNeverToARoute() {
        assertEquals(AppLink.Screen(LinkScreen.MY_APPOINTMENTS), DeepLinks.fromPush(mapOf("type" to "appointment")))
        assertEquals(AppLink.Screen(LinkScreen.MY_APPOINTMENTS), DeepLinks.fromPush(mapOf("type" to "appointment", "id" to "../profile")))
        assertEquals(AppLink.Screen(LinkScreen.EVENTS), DeepLinks.fromPush(mapOf("type" to "event", "id" to "a/b")))
        assertEquals(AppLink.Screen(LinkScreen.MY_COMPLAINTS), DeepLinks.fromPush(mapOf("type" to "complaint", "trackingNo" to "KST-26-1")))
        assertEquals(AppLink.Screen(LinkScreen.OUTAGES), DeepLinks.fromPush(mapOf("type" to "outage", "id" to "x".repeat(65))))
        assertNull(DeepLinks.fromPush(mapOf("type" to "unknown", "id" to uuid)))
        assertNull(DeepLinks.fromPush(emptyMap()))
        // FCM's own extras on a plain app launch.
        assertNull(DeepLinks.fromPush(mapOf("google.message_id" to "0:1", "from" to "123")))
    }

    @Test
    fun customSchemeUris() {
        assertEquals(AppLink.Complaint("KST-2026-000123"), DeepLinks.fromUri("kestelim://complaint/KST-2026-000123"))
        assertEquals(AppLink.Complaint("KST-2026-000123"), DeepLinks.fromUri("kestelim://complaint/kst-2026-000123"))
        assertEquals(AppLink.Appointment(uuid), DeepLinks.fromUri("KESTELIM://appointment/$uuid/"))
        assertEquals(AppLink.Survey("s1"), DeepLinks.fromUri("kestelim://survey/s1?utm=x#top"))
        assertEquals(AppLink.LostFound("l1"), DeepLinks.fromUri("kestelim://lost-found/l1"))
        assertEquals(AppLink.Place("p1"), DeepLinks.fromUri("kestelim://place/p1"))
        assertEquals(AppLink.Announcement("a1"), DeepLinks.fromUri("kestelim://announcement/a1"))
        assertEquals(AppLink.Screen(LinkScreen.PHARMACIES), DeepLinks.fromUri("kestelim://pharmacy"))
        assertEquals(AppLink.Screen(LinkScreen.PHARMACIES), DeepLinks.fromUri("kestelim://pharmacies"))
        assertEquals(AppLink.Screen(LinkScreen.WASTE), DeepLinks.fromUri("kestelim://waste"))
        assertEquals(AppLink.Screen(LinkScreen.HOME), DeepLinks.fromUri("kestelim://"))
    }

    @Test
    fun foreignOrMalformedUrisAreIgnored() {
        assertNull(DeepLinks.fromUri("https://example.com/complaint/KST-2026-000123"))
        assertNull(DeepLinks.fromUri("kestelim://complaint/123"))
        assertNull(DeepLinks.fromUri("kestelim://appointment/a%2F..%2Fprofile"))
        assertNull(DeepLinks.fromUri("kestelim://appointment/<script>"))
        assertNull(DeepLinks.fromUri("kestelim://admin"))
        assertNull(DeepLinks.fromUri("kestelim://booking/confirm"))
    }

    @Test
    fun pendingLinkIsTakenOnce() {
        val pending = PendingDeepLink()
        pending.offer(null)
        assertNull(pending.take())
        pending.offer(AppLink.Event("e1"))
        pending.offer(AppLink.Event("e2")) // the newest tap wins
        assertEquals(AppLink.Event("e2"), pending.take())
        assertNull(pending.take())
    }
}
