package app.kestelim.web.ui

import androidx.compose.animation.AnimatedContentScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.BiasAlignment
import androidx.navigation.NamedNavArgument
import androidx.navigation.NavBackStackEntry
import androidx.navigation.NavGraphBuilder
import androidx.navigation.compose.composable
import androidx.savedstate.read

internal val SQUARE_BANNER = Banner(ExternalSites.SQUARE_PHOTO, BiasAlignment(0f, 0.7f))
private val FLEET_BANNER = Banner(ExternalSites.FLEET_PHOTO)
private val NATURE_BANNER = Banner("$HISTORY/SIdf2eBe5sjnhen.webp")

private val TOWN_BANNER = Banner(TOWN_PHOTO)
private val COURSES_BANNER = Banner(COURSES_PHOTO)
private val PARK_BANNER = Banner(PARK_PHOTO)
private val VILLAGE_BANNER = Banner(VILLAGE_PHOTO)
private val TREES_BANNER = Banner(PLANE_ROAD_PHOTO)
private val WINTER_BANNER = Banner("https://www.kestel.bel.tr/upload/slaytlar/kZ6QMdHQhX.webp")
private val METRO_BANNER = Banner(METRO_PHOTO)
private val LAKE_BANNER = Banner(LAKE_PHOTO)
private val BAZAAR_BANNER = Banner(VANI_SQUARE_PHOTO)

/** The photo at the top of a page that brings none of its own: what the page is about, not the same one everywhere (K-227, K-233). */
internal fun bannerOf(route: String, url: String = ""): Banner = when (route) {
    Routes.WEATHER, Routes.ALERTS -> NATURE_BANNER
    Routes.GALLERY, Routes.TOURS, WebTab.EXPLORE.route -> LAKE_BANNER
    Routes.QUAKES, Routes.ABOUT -> WINTER_BANNER
    Routes.AFAD, Routes.EMERGENCY, Routes.PHARMACIES, Routes.CITY_MAP, Routes.NEAR -> TOWN_BANNER
    Routes.PROJECTS, Routes.PUBLIC_SPOTS, Routes.SPORTS -> PARK_BANNER
    Routes.TRANSPORT -> METRO_BANNER
    Routes.COURSES, Routes.JOBS -> COURSES_BANNER
    Routes.MARKETS, Routes.DAYS -> BAZAAR_BANNER
    Routes.MUKHTARS, Routes.MY_PLACE, Routes.VISITED -> VILLAGE_BANNER
    Routes.ANIMALS, Routes.SAVED -> TREES_BANNER
    // Of the municipality itself.
    Routes.HALLS, Routes.REQUEST, Routes.SENT, Routes.PHONES, Routes.FAQ, Routes.BOOKINGS, Routes.SUPPORT, Routes.LIFE, Routes.LIFE_TOPIC, Routes.ASK -> SQUARE_BANNER
    else -> when {
        url == ExternalSites.FUNERAL -> TREES_BANNER
        url == ExternalSites.ABOUT -> TOWN_BANNER
        Routes.tabOf(route, url) == WebTab.SERVICES -> FLEET_BANNER
        route == WebTab.CONTACT.route -> PARK_BANNER
        else -> SQUARE_BANNER
    }
}

/** A screen of the app under its own [bannerOf]. */
internal fun NavGraphBuilder.screen(route: String, arguments: List<NamedNavArgument> = emptyList(), content: @Composable AnimatedContentScope.(NavBackStackEntry) -> Unit) =
    composable(route, arguments = arguments) { entry ->
        val url = entry.arguments?.let { a -> a.read { getStringOrNull("url") } }.orEmpty()
        CompositionLocalProvider(LocalSiteBanner provides bannerOf(route, url)) { content(entry) }
    }
