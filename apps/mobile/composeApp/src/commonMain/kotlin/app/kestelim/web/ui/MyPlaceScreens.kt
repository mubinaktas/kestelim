package app.kestelim.web.ui

import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.*
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.LinkItem
import app.kestelim.web.source.MapGuide
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.BusLines
import app.kestelim.web.source.MyPlace
import app.kestelim.ui.components.EmptyState
import org.jetbrains.compose.resources.stringResource

/** On the home page: the user's own neighbourhood with the municipality's announcements about it, or the offer to choose one (K-226). */
@Composable
internal fun MyPlaceCard(place: MapPlace?, about: List<LinkItem>, onOpen: () -> Unit, onChange: () -> Unit, onTransport: () -> Unit = {}) {
    val actions = LocalWebActions.current
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        Row(
            Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onOpen).heightIn(min = 76.dp).padding(horizontal = 14.dp, vertical = Spacing.s),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            if (place == null) ArtIcon(WebIcons.Home, 48.dp, KestelWebColors.Main)
            else PlacePicture(place, Modifier.size(70.dp, 56.dp).clip(RoundedCornerShape(10.dp)))
            Column(Modifier.weight(1f)) {
                Text(stringResource(if (place == null) Res.string.web_my_place_choose else Res.string.web_my_place), style = if (place == null) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodySmall, color = if (place == null) KestelWebColors.Navy else Color(0xFF4A5560))
                if (place != null) Text(place.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                Text(stringResource(if (place == null) Res.string.web_my_place_choose_sub else Res.string.web_my_place_sub), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560))
            }
            if (place == null) Icon(WebIcons.Chevron, null, tint = KestelWebColors.Teal)
            else TextButton(onClick = onChange, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) { Text(stringResource(Res.string.web_my_place_change), style = MaterialTheme.typography.labelLarge) }
        }
        val lines = place?.let { BusLines.of(it) }.orEmpty()
        if (lines.isNotEmpty()) {
            HorizontalDivider(color = Color(0xFFE6EBF0))
            Row(
                Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onTransport).heightIn(min = Sizes.minTouchTarget).padding(horizontal = 14.dp, vertical = Spacing.s),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                Icon(WebIcons.Bus, stringResource(Res.string.web_transport_here), tint = KestelWebColors.Teal, modifier = Modifier.size(24.dp))
                LineBadges(lines, Modifier.weight(1f))
                Icon(WebIcons.Chevron, null, tint = KestelWebColors.Teal)
            }
        }
        about.forEach { a ->
            HorizontalDivider(color = Color(0xFFE6EBF0))
            Row(
                Modifier.fillMaxWidth().clickable(role = Role.Button) { actions.open(a.url, a.title, a.dateText) }.heightIn(min = Sizes.minTouchTarget).padding(horizontal = 14.dp, vertical = Spacing.s),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                Icon(WebIcons.Campaign, null, tint = KestelWebColors.Teal, modifier = Modifier.size(22.dp))
                Text(a.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
            }
        }
    }
}

/** The list to choose the neighbourhood from. */
@Composable
internal fun MyPlaceScreen(mine: MyPlace, modifier: Modifier = Modifier, onDone: () -> Unit = {}) {
    var query by rememberSaveable { mutableStateOf("") }
    val now by mine.place.collectAsStateWithLifecycle()
    val shown = MyPlace.CHOICES.sortedBy { SearchText.fold(it.name) }.filter { query.isBlank() || SearchText.matches("${it.name} ${MapGuide.of(it)?.alias.orEmpty()}", query) }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_my_place_choose)) }
        padded("about") { Text(stringResource(Res.string.web_my_place_about), style = MaterialTheme.typography.bodyMedium, color = Color(0xFF4A5560)) }
        padded("field") { SearchField(query, { query = it }, stringResource(Res.string.web_my_place_search)) }
        if (shown.isEmpty()) item(key = "none") { EmptyState(stringResource(Res.string.web_search_none)) }
        else padded("list") { RowGroup(shown, inset = 98.dp) { p -> PlaceRow(p, onClick = { mine.set(p); onDone() }) } }
        if (now != null) padded("clear") { NavyButton(stringResource(Res.string.web_my_place_clear), onClick = { mine.set(null); onDone() }, icon = WebIcons.Remove) }
    }
}
