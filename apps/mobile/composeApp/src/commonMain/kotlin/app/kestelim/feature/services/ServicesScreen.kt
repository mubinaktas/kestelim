package app.kestelim.feature.services

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.ThumbUp
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import app.kestelim.resources.events_title
import app.kestelim.resources.service_events_desc
import app.kestelim.resources.places_title
import app.kestelim.resources.service_places_desc
import app.kestelim.resources.service_waste_desc
import app.kestelim.resources.service_surveys_desc
import app.kestelim.resources.surveys_title
import app.kestelim.resources.lf_title
import app.kestelim.resources.service_lost_found_desc
import app.kestelim.resources.outages_title
import app.kestelim.resources.service_outages_desc
import app.kestelim.resources.waste_title
import app.kestelim.resources.Res
import app.kestelim.resources.announcements_title
import app.kestelim.resources.contacts_title
import app.kestelim.resources.lib_title
import app.kestelim.resources.market_title
import app.kestelim.resources.service_library_desc
import app.kestelim.resources.neighborhoods_title
import app.kestelim.resources.service_announcements_desc
import app.kestelim.resources.service_contacts_desc
import app.kestelim.resources.service_neighborhoods_desc
import app.kestelim.resources.nav_services
import app.kestelim.resources.pharmacy_title
import app.kestelim.resources.service_market_desc
import app.kestelim.resources.service_pharmacy_desc
import app.kestelim.ui.components.EmergencyCallout
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** Information modules reachable without logging in (CLAUDE.md §6.1, §6.2). */
enum class ServiceEntry(val title: StringResource, val description: StringResource, val icon: ImageVector) {
    PHARMACIES(Res.string.pharmacy_title, Res.string.service_pharmacy_desc, Icons.Filled.LocationOn),
    MARKETS(Res.string.market_title, Res.string.service_market_desc, Icons.Filled.ShoppingCart),
    LIBRARY(Res.string.lib_title, Res.string.service_library_desc, Icons.Filled.Star),
    ANNOUNCEMENTS(Res.string.announcements_title, Res.string.service_announcements_desc, Icons.Filled.Notifications),
    EVENTS(Res.string.events_title, Res.string.service_events_desc, Icons.Filled.DateRange),
    PLACES(Res.string.places_title, Res.string.service_places_desc, Icons.Filled.Place),
    OUTAGES(Res.string.outages_title, Res.string.service_outages_desc, Icons.Filled.Warning),
    WASTE(Res.string.waste_title, Res.string.service_waste_desc, Icons.Filled.Delete),
    SURVEYS(Res.string.surveys_title, Res.string.service_surveys_desc, Icons.Filled.ThumbUp),
    LOST_FOUND(Res.string.lf_title, Res.string.service_lost_found_desc, Icons.Filled.Search),
    CONTACTS(Res.string.contacts_title, Res.string.service_contacts_desc, Icons.Filled.Phone),
    NEIGHBORHOODS(Res.string.neighborhoods_title, Res.string.service_neighborhoods_desc, Icons.Filled.Person),
}

@Composable
fun ServicesScreen(onOpen: (ServiceEntry) -> Unit, modifier: Modifier = Modifier) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(Spacing.l),
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        item {
            Text(
                stringResource(Res.string.nav_services),
                style = MaterialTheme.typography.headlineMedium,
                modifier = Modifier.semantics { heading() },
            )
        }
        items(ServiceEntry.entries) { entry -> ServiceRow(entry, onClick = { onOpen(entry) }) }
        // Real, verified content (K-024): shown wherever someone might look for help.
        item { EmergencyCallout() }
    }
}

@Composable
private fun ServiceRow(entry: ServiceEntry, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight)) {
        Row(
            modifier = Modifier.padding(Spacing.l),
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(entry.icon, contentDescription = null, modifier = Modifier.size(Sizes.iconLarge))
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(stringResource(entry.title), style = MaterialTheme.typography.titleMedium)
                Text(
                    stringResource(entry.description),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null)
        }
    }
}
