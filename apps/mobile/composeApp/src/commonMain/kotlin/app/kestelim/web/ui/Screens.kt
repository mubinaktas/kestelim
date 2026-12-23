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

/** The photo at the top of a page that brings none of its own: what the page is about, not the castle on every one (K-227). */
internal fun bannerOf(route: String, url: String = ""): Banner = when {
    route == Routes.GALLERY || route == Routes.WEATHER -> NATURE_BANNER
    Routes.tabOf(route, url) == WebTab.SERVICES -> FLEET_BANNER
    else -> SQUARE_BANNER
}

/** A screen of the app under its own [bannerOf]. */
internal fun NavGraphBuilder.screen(route: String, arguments: List<NamedNavArgument> = emptyList(), content: @Composable AnimatedContentScope.(NavBackStackEntry) -> Unit) =
    composable(route, arguments = arguments) { entry ->
        val url = entry.arguments?.let { a -> a.read { getStringOrNull("url") } }.orEmpty()
        CompositionLocalProvider(LocalSiteBanner provides bannerOf(route, url)) { content(entry) }
    }
