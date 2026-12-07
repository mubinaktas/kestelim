package app.kestelim.ui.navigation

import androidx.annotation.StringRes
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
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import app.kestelim.R
import app.kestelim.feature.auth.LoginScreen
import app.kestelim.feature.home.HomeScreen
import app.kestelim.feature.home.QuickAction
import app.kestelim.feature.profile.ProfileScreen
import app.kestelim.ui.components.ComingSoonScreen

/** The five bottom tabs (CLAUDE.md §6.1). */
enum class TopLevelDestination(val route: String, @StringRes val labelRes: Int, val icon: ImageVector) {
    HOME("home", R.string.nav_home, Icons.Filled.Home),
    APPOINTMENTS("appointments", R.string.nav_appointments, Icons.Filled.DateRange),
    COMPLAINTS("complaints", R.string.nav_complaints, Icons.Filled.Edit),
    SERVICES("services", R.string.nav_services, Icons.AutoMirrored.Filled.List),
    PROFILE("profile", R.string.nav_profile, Icons.Filled.Person),
}

private const val LOGIN_ROUTE = "login"

@Composable
fun KestelimApp(navController: NavHostController = rememberNavController()) {
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = backStackEntry?.destination
    val showBottomBar = currentDestination?.route != LOGIN_ROUTE

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    TopLevelDestination.entries.forEach { dest ->
                        val selected = currentDestination?.hierarchy?.any { it.route == dest.route } == true
                        NavigationBarItem(
                            selected = selected,
                            onClick = { navController.navigateToTab(dest) },
                            icon = { Icon(dest.icon, contentDescription = null) },
                            label = { Text(stringResource(dest.labelRes)) },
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
                HomeScreen(onQuickAction = { action -> navController.navigateToTab(action.destination()) })
            }
            composable(TopLevelDestination.APPOINTMENTS.route) { ComingSoonScreen(R.string.nav_appointments) }
            composable(TopLevelDestination.COMPLAINTS.route) { ComingSoonScreen(R.string.nav_complaints) }
            composable(TopLevelDestination.SERVICES.route) { ComingSoonScreen(R.string.nav_services) }
            composable(TopLevelDestination.PROFILE.route) {
                ProfileScreen(onLoginClick = { navController.navigate(LOGIN_ROUTE) })
            }
            composable(LOGIN_ROUTE) {
                LoginScreen(
                    onBack = { navController.popBackStack() },
                    onLoggedIn = { navController.popBackStack() },
                )
            }
        }
    }
}

/** Quick actions open the tab that will host the feature (pharmacy/market/etc. live under Services). */
private fun QuickAction.destination(): TopLevelDestination = when (this) {
    QuickAction.APPOINTMENT -> TopLevelDestination.APPOINTMENTS
    QuickAction.COMPLAINT -> TopLevelDestination.COMPLAINTS
    QuickAction.PHARMACY,
    QuickAction.MARKET,
    QuickAction.EMERGENCY,
    QuickAction.ANNOUNCEMENTS,
    -> TopLevelDestination.SERVICES
}

private fun NavHostController.navigateToTab(dest: TopLevelDestination) {
    navigate(dest.route) {
        popUpTo(graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}
