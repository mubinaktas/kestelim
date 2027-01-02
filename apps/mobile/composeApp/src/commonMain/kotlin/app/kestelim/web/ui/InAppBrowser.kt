package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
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
        "bulutkbs.gov.tr", // Kent Rehberi: the state's city guide the site links to since December 2026
        "parselsorgu.tkgm.gov.tr", // the land registry's own parcel map (K-250)
        "www.openstreetmap.org", // the licence of the city map's roads and spots (K-250)
        "cloudless.eox.at", // the satellite pictures of the villages (K-229)
        "acikyesil.bursa.bel.tr", // the licence of the metropolitan municipality's open data (K-230)
        "etkinlik.kestel.bel.tr",
        "canli.belediye.gov.tr", // E-Belediye / Borç Ödeme: the state's municipal payment system linked from the site
        "kesteledeger.com",
        "www.kesteledeger.com",
        "www.kestelbelediyespor.com", // the municipality's sports club
        "iot.bulutgym.com", // the club's members sign in here, linked from its site (K-242)
        "kestelhem.meb.k12.tr", // the adult education centre of the Ministry of Education
        "www.bursakart.com.tr", // bus times (K-237)
        "eczaneadresi.com", // the duty list's reserve (K-210)
        "visitbursa.org.tr", // the Chamber's duty list, named as the source in "Uygulama Hakkında" (K-304)
        "www.cimer.gov.tr", // the state's complaints office, where an answer that never came is asked for (K-273)
        "www.turkiye.gov.tr", // e-Devlet: the state's own list of pharmacies on duty
        "www.buski.gov.tr", // water cuts (K-216)
        "www.uedas.com.tr", // power cuts
        "www.eczaneler.gen.tr", // the site's own "Nöbetçi Eczaneler" page links here (third party; shown in the browser only)
    )

    // The municipality's own social accounts, linked from the site's footer: these exact addresses, not the hosts.
    const val FACEBOOK = "https://www.facebook.com/kestelbelediye/"
    const val INSTAGRAM = "https://www.instagram.com/kestelbelediyesi/"
    const val X = "https://twitter.com/KestelBelediye"
    const val YOUTUBE = "https://www.youtube.com/@kestelbelediyesi16"
    private val social = setOf(FACEBOOK, INSTAGRAM, X, YOUTUBE)

    /** One video, by its id: the site embeds its videos from YouTube (K-198). */
    private val video = Regex("https://www\\.youtube\\.com/watch\\?v=[A-Za-z0-9_-]{11}")

    fun isAllowed(url: String): Boolean = url in social || video.matches(url) || try {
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
    const val EVENTS_CALENDAR = "https://etkinlik.kestel.bel.tr/"
    const val PROJECTS = "https://www.kesteledeger.com/tr/projelerimiz"
    const val CITY_GUIDE = "https://bulutkbs.gov.tr/Rehber/#/app?37598870"
    const val PARCEL = "https://parselsorgu.tkgm.gov.tr/"
    const val OSM_LICENCE = "https://www.openstreetmap.org/copyright"
    const val HALL_BOOKING = "$SITE/rezervasyon"
    const val ORG_CHART = "$SITE/organizasyonsemasi"
    const val PUBLIC_SPOTS = "$SITE/videolar/kamu-spotu/1"
    const val MARTYRS = "$SITE/sehitlerimiz"
    const val ALBUM = "$SITE/fotograflar/kestel/58"
    const val WATER = "https://www.buski.gov.tr/"
    const val POWER = "https://www.uedas.com.tr/"
    /** The town square, from the site's own slider: the municipality's sites have no photo of the town hall. */
    const val SQUARE_PHOTO = "$SITE/upload/slaytlar/7ICXJxAea2.webp"
    /** The municipality's vehicles and their drivers. */
    const val FLEET_PHOTO = "https://kesteledeger.com/storage//images/projects/guclu-arac-filosu-guclu-kestel-6ac791fcc4b63.jpg"
    const val PLACES = "$SITE/tarihi-merkezler/gezilecek-yerler/2"
    /** Kestel's library (Millet Kütüphanesi) from the street and inside, from its own booking page (K-220). */
    private const val LIBRARY_MEDIA = "https://kutuphane.kestel.bel.tr/rezervasyon/content-media"
    const val LIBRARY_BANNER = "$LIBRARY_MEDIA/1000/677/1698319306.jpg"
    /** Kestel's folk music choir on the stage of its culture centre: the picture behind the events. */
    const val EVENTS_PHOTO = "https://kestel.bel.tr/upload/haberler/kestel-belediyesi-turk-halk-muzigi-korosunda-yeni-donem-basliyor.webp"
    /** Mosques of Kestel, from the municipality's own pages. */
    const val VANI_MOSQUE = "$SITE/tarihi-merkez/vani-mehmet-efendi-camisi/2"
    const val VANI_MOSQUE_PHOTO = "$SITE/upload/tarihimerkezler/IlHUz0IoR7i1Bdx.webp"
    const val BABA_SULTAN_MOSQUE = "$SITE/tarihi-merkez/baba-sultan-camisi-ve-turbesi/4"
    const val BABA_SULTAN_MOSQUE_PHOTO = "$SITE/upload/tarihimerkezler/om5nWdLSX9ZocFJ.webp"
    const val AGLASAN_MOSQUE = "https://kesteledeger.com/tr/proje/aglasan-camii-yenileme"
    const val AGLASAN_MOSQUE_PHOTO = "https://kesteledeger.com/storage//images/projects/aglasan-camii-yenileme-6ac7922a4be91.jpg"
    const val MAYOR_MESSAGE = "https://ulakbel.kestel.bel.tr/WebBasvuru/baskana-mesaj"
    const val REPORTS = "$SITE/faaliyet-raporlari"
    const val HALL = "https://ulakbel.kestel.bel.tr/WebBasvuru/salontahsis#/"
    const val BUILDING_PERMIT = "https://ulakbel.kestel.bel.tr/WebBasvuru/imarruhsatbasvuru"
    const val DRILLING = "https://ulakbel.kestel.bel.tr/WebBasvuru/imarsondajbasvuru"
    const val SOIL_REPORT = "https://ulakbel.kestel.bel.tr/WebBasvuru/imarzeminetutbasvuru"
    const val APPRAISAL = "https://ulakbel.kestel.bel.tr/WebBasvuru/degerleme#/"
    const val INSPECTOR_VISIT = "https://ulakbel.kestel.bel.tr/WebBasvuru/kontrolorRandevu#/"
    const val COMPLETION_VISIT = "https://ulakbel.kestel.bel.tr/WebBasvuru/isbitirmerandevu#/"
    const val HOUSE_NUMBER = "https://ulakbel.kestel.bel.tr/WebBasvuru/numarataj#/"
    const val BUSINESS_LICENCE = "https://ulakbel.kestel.bel.tr/WebBasvuru/isyeriruhsat#/"
    const val TOURISM_MAP = "$SITE/sayfa/kestel-tarih-ve-turizm-haritasi"
    const val PHARMACIES_STATE = "https://www.turkiye.gov.tr/saglik-titck-nobetci-eczane-sorgulama"
    /** Social support is asked for at the state's own door; the site links to it from its home page. */
    const val SOCIAL_SUPPORT = "https://www.turkiye.gov.tr/icisleri-sosyal-yardim-talebinde-bulunma-ve-talebi-sorgulama-4671"
    const val MARRIAGE = "$SITE/sayfa/evlilik-islemleri"
    /** The metropolitan municipality's cemetery records, on the state's portal. */
    const val GRAVE = "https://www.turkiye.gov.tr/bursa-buyuksehir-belediyesi-mezar-yeri-sorgulama"
    const val FUNERAL = "$SITE/sayfa/cenaze-islemleri"
    const val SOLDIER_AID = "$SITE/sayfa/asker-ayligi"
    const val SATELLITE = "https://cloudless.eox.at"
    const val OPEN_DATA_LICENCE = "https://acikyesil.bursa.bel.tr/license"
    const val PHARMACIES_SOURCE = "https://visitbursa.org.tr/tr/nobetci-eczaneler"
    const val BANK_ACCOUNTS = "$SITE/sayfa/banka-hesap-numaralarimiz"
    const val ADOPT = "https://sahiplen.kestel.bel.tr/tr"
    const val ZONING_STATUS = "https://keos.kestel.bel.tr:444/imardurumu/"
    const val JOBS = "https://istihdam.kestel.bel.tr"
    const val JOB_SEEK = "$JOBS/is-basvurusu-olustur"
    const val JOB_INTERN = "$JOBS/staj-basvurusu-olustur"
    const val JOB_HIRE = "$JOBS/is-ilani-olustur"
    const val PUBLIC_EDUCATION = "https://kestelhem.meb.k12.tr"
    const val LIBRARY = "https://kutuphane.kestel.bel.tr"
    /** Desk booking: the municipality's own sign-in with identity number stays on its own page. */
    const val LIBRARY_BOOKING = "$LIBRARY/rezervasyon/"
    const val LIBRARY_ACCOUNT = "$LIBRARY/cgi-bin/koha/opac-user.pl"
    const val LIBRARY_RULES = "$LIBRARY/cgi-bin/koha/opac-page.pl?page_id=23"
    const val ADOPT_CONTACT = "https://sahiplen.kestel.bel.tr/tr/iletisim"
    const val BUS_PASS = "https://ulakbel.kestel.bel.tr/WebBasvuru/liseveuniversiteabonman2026#/"
}

/** Opens a page of the official site in a browser sheet over the app (K-186, K-191). */
fun interface InAppBrowser {
    /** Returns false (and opens nothing) when [url] is not an allowed address. */
    fun open(url: String): Boolean
}

val LocalInAppBrowser = compositionLocalOf<InAppBrowser> { InAppBrowser { false } }

/**
 * The platform's own in-app browser: Custom Tabs on Android, SFSafariViewController on iOS. Both show the real
 * address and share nothing with the app, so what the user types on the municipality's forms stays there.
 * Returns false when it could not be shown.
 */
@Composable
internal expect fun rememberPageOpener(toolbarColor: Color): (url: String) -> Boolean

@Composable
fun rememberSystemInAppBrowser(): InAppBrowser {
    val handler = LocalUriHandler.current
    val opener = rememberPageOpener(KestelWebColors.Main)
    return remember(handler, opener) {
        InAppBrowser { url ->
            // Without a browser that can show the sheet, the system browser opens the page instead.
            ExternalSites.isAllowed(url) && (opener(url) || runCatching { handler.openUri(url) }.isSuccess)
        }
    }
}
