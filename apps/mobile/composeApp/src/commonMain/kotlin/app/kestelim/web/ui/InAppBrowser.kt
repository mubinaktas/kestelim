package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalUriHandler
import io.ktor.http.Url

/**
 * Where the app may send the user (docs/KESTEL-WEB-ANALIZ.md §6). Only https links on the official site and on the
 * municipality's own services are opened; anything else is refused, so a changed or malicious link in scraped
 * content can never send the user to an unknown address.
 */
object ExternalSites {
    private val hosts = setOf(
        "www.kestel.bel.tr",
        "kestel.bel.tr",
        "ulakbel.kestel.bel.tr", // application forms (İstek ve Öneri, salon tahsis, imar başvuruları)
        "sahiplen.kestel.bel.tr",
        "istihdam.kestel.bel.tr",
        "kutuphane.kestel.bel.tr",
        "keos.kestel.bel.tr",
        "kesteledeger.com",
        "www.kesteledeger.com",
        "www.eczaneler.gen.tr", // the site's own "Nöbetçi Eczaneler" page links here (third party; shown in the browser only)
    )

    fun isAllowed(url: String): Boolean = try {
        val u = Url(url)
        u.protocol.name == "https" && u.host in hosts
    } catch (e: Exception) {
        false
    }

    // Links published on the site, collected once so screens do not repeat addresses.
    const val SITE = "https://www.kestel.bel.tr"
    const val PHARMACIES = "$SITE/sayfa/nobetci-eczaneler"
    const val GUARD = "$SITE/sayfa/nobetci-zabita-listesi"
    const val REQUEST_AND_SUGGESTION = "$SITE/istekveoneri"
    const val ABOUT = "$SITE/sayfa/kestel-hakkinda"
    const val KVKK = "$SITE/sayfa/kvkk"
    const val INFO_ACCESS = "$SITE/bilgiedinme"
    const val EVENTS = "https://kesteledeger.com/tr/etkinlikler/kultur-sanat"
    const val HALL = "https://ulakbel.kestel.bel.tr/WebBasvuru/salontahsis#/"
    const val ADOPT = "https://sahiplen.kestel.bel.tr/tr"
    const val ZONING_STATUS = "https://keos.kestel.bel.tr:444/imardurumu/"
    const val JOBS = "https://istihdam.kestel.bel.tr"
    const val LIBRARY = "https://kutuphane.kestel.bel.tr"
    const val BUS_PASS = "https://ulakbel.kestel.bel.tr/WebBasvuru/liseveuniversiteabonman2026#/"
}

/**
 * Opens a page of the official site. Android uses Custom Tabs and iOS SFSafariViewController once the platform
 * bridges are wired (K-186, remaining); until then [SystemInAppBrowser] hands the https link to the system browser.
 */
fun interface InAppBrowser {
    /** Returns false (and opens nothing) when [url] is not an allowed address. */
    fun open(url: String): Boolean
}

val LocalInAppBrowser = compositionLocalOf<InAppBrowser> { InAppBrowser { false } }

/**
 * The browser itself, for "open on the site" actions. [LocalInAppBrowser] may be wrapped to show news and
 * announcement pages in the app; this one always leaves the app's own screens.
 */
val LocalPageBrowser = compositionLocalOf<InAppBrowser> { InAppBrowser { false } }

@Composable
fun rememberSystemInAppBrowser(): InAppBrowser {
    val handler = LocalUriHandler.current
    return remember(handler) {
        InAppBrowser { url ->
            if (!ExternalSites.isAllowed(url)) {
                false
            } else {
                runCatching { handler.openUri(url) }.isSuccess
            }
        }
    }
}
