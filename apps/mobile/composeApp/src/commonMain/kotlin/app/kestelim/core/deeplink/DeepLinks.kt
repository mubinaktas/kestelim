package app.kestelim.core.deeplink

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Where a notification tap or a `kestelim://` link opens the app (K-152). Only screens: a link never performs an
 * action (no booking, cancelling or voting), so a link from an untrusted app or web page can at worst open a screen
 * that then loads its data with the user's own session and permissions.
 */
sealed interface AppLink {
    data class Appointment(val id: String) : AppLink
    data class Complaint(val trackingNo: String) : AppLink
    data class Event(val id: String) : AppLink
    data class Outage(val id: String) : AppLink
    data class Announcement(val id: String) : AppLink
    data class Survey(val id: String) : AppLink
    data class LostFound(val id: String) : AppLink
    data class Place(val id: String) : AppLink

    /** A news item or announcement of the municipality's site, or their lists (K-203); [path] starts with '/'. */
    data class SitePage(val path: String) : AppLink

    /** A list screen without an id. */
    data class Screen(val screen: LinkScreen) : AppLink
}

enum class LinkScreen(val key: String) {
    HOME("home"),
    MY_APPOINTMENTS("appointments"),
    MY_COMPLAINTS("complaints"),
    PROFILE("profile"),
    PHARMACIES("pharmacy"),
    MARKETS("market"),
    ANNOUNCEMENTS("announcements"),
    EVENTS("events"),
    OUTAGES("outages"),
    SURVEYS("surveys"),
    LOST_FOUND("lost-found"),
    PLACES("places"),
    WASTE("waste"),
    LIBRARY("library"),
    CONTACTS("emergency"),
    NEIGHBORHOODS("neighborhoods"),
    WEATHER("weather"),
    DAYS("days"),
    ;

    companion object {
        private val aliases = mapOf("pharmacies" to PHARMACIES, "markets" to MARKETS, "contacts" to CONTACTS)
        fun from(key: String): LinkScreen? = entries.firstOrNull { it.key == key } ?: aliases[key]
    }
}

object DeepLinks {
    const val SCHEME = "kestelim"

    /** UUIDs and other server ids: letters, digits, '-' and '_' only, so an id can never add a route segment. */
    private val ID = Regex("^[A-Za-z0-9_-]{1,64}$")
    private val SITE_PATH = Regex("^(haberler|duyurular)(/[A-Za-z0-9_-]{1,200}){0,2}$")
    private val TRACKING_NO = Regex("^KST-\\d{4}-\\d{6}$")

    /**
     * The `data` of a push message (API `PushMessage.data`): `{ type, id }`, complaints also `trackingNo`,
     * campaigns `{ type: campaign, link?, linkId? }`. Unknown or malformed → null (the app just opens).
     */
    fun fromPush(data: Map<String, String>): AppLink? {
        val id = data["id"]
        return when (data["type"]) {
            "appointment" -> id?.let(::validId)?.let(AppLink::Appointment) ?: AppLink.Screen(LinkScreen.MY_APPOINTMENTS)
            "complaint" -> data["trackingNo"]?.let(::validTrackingNo)?.let(AppLink::Complaint) ?: AppLink.Screen(LinkScreen.MY_COMPLAINTS)
            "event" -> id?.let(::validId)?.let(AppLink::Event) ?: AppLink.Screen(LinkScreen.EVENTS)
            "outage" -> id?.let(::validId)?.let(AppLink::Outage) ?: AppLink.Screen(LinkScreen.OUTAGES)
            // Library events have no screen of their own yet; the library screen lists the user's bookings.
            "library-event" -> AppLink.Screen(LinkScreen.LIBRARY)
            "campaign" -> campaign(data["link"], data["linkId"])
            else -> null
        }
    }

    /** Panel campaign links (API `PUSH_LINK_TYPES`). No link: home. */
    private fun campaign(link: String?, linkId: String?): AppLink = when (link) {
        "announcement" -> linkId?.let(::validId)?.let(AppLink::Announcement) ?: AppLink.Screen(LinkScreen.ANNOUNCEMENTS)
        "event" -> linkId?.let(::validId)?.let(AppLink::Event) ?: AppLink.Screen(LinkScreen.EVENTS)
        "market" -> AppLink.Screen(LinkScreen.MARKETS)
        "pharmacy" -> AppLink.Screen(LinkScreen.PHARMACIES)
        "appointments" -> AppLink.Screen(LinkScreen.MY_APPOINTMENTS)
        "emergency" -> AppLink.Screen(LinkScreen.CONTACTS)
        else -> AppLink.Screen(LinkScreen.HOME)
    }

    /**
     * `kestelim://<type>[/<id>]`, e.g. `kestelim://complaint/KST-2026-000123`, `kestelim://pharmacy`.
     * Query, fragment and extra path segments are ignored; anything malformed → null.
     */
    fun fromUri(uri: String): AppLink? {
        val prefix = "$SCHEME://"
        if (!uri.startsWith(prefix, ignoreCase = true)) return null
        val rest = uri.substring(prefix.length).substringBefore('?').substringBefore('#').trim('/')
        if (rest.isEmpty()) return AppLink.Screen(LinkScreen.HOME)
        val parts = rest.split('/')
        val type = parts[0].lowercase()
        if (type == "page") return rest.substringAfter('/', "").takeIf { SITE_PATH.matches(it) }?.let { AppLink.SitePage("/$it") }
        val id = parts.getOrNull(1)?.takeIf { it.isNotEmpty() }
        if (id == null) return LinkScreen.from(type)?.let(AppLink::Screen)
        return when (type) {
            "appointment" -> validId(id)?.let(AppLink::Appointment)
            "complaint" -> validTrackingNo(id)?.let(AppLink::Complaint)
            "event" -> validId(id)?.let(AppLink::Event)
            "outage" -> validId(id)?.let(AppLink::Outage)
            "announcement" -> validId(id)?.let(AppLink::Announcement)
            "survey" -> validId(id)?.let(AppLink::Survey)
            "lost-found" -> validId(id)?.let(AppLink::LostFound)
            "place" -> validId(id)?.let(AppLink::Place)
            else -> null
        }
    }

    private fun validId(id: String): String? = id.takeIf { ID.matches(it) }
    private fun validTrackingNo(no: String): String? = no.uppercase().takeIf { TRACKING_NO.matches(it) }
}

/**
 * One link waiting to be opened. The platform puts it here (notification tap, URL) even before the UI exists
 * (cold start); the navigation host takes it once it is ready, so a link is opened exactly once.
 */
class PendingDeepLink {
    private val _link = MutableStateFlow<AppLink?>(null)
    val link: StateFlow<AppLink?> = _link.asStateFlow()

    fun offer(link: AppLink?) {
        if (link != null) _link.value = link
    }

    /** Returns the waiting link and clears it. */
    fun take(): AppLink? {
        val l = _link.value
        _link.value = null
        return l
    }
}
