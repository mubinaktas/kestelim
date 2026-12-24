package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconToggleButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.Visited
import org.jetbrains.compose.resources.stringResource

private val Seen = Color(0xFF12873A)

@Composable
private fun Bar(part: Float, modifier: Modifier = Modifier) =
    LinearProgressIndicator(progress = { part }, modifier = modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)), color = KestelWebColors.Teal, trackColor = KestelWebColors.Tint, drawStopIndicator = {})

/** "Gezdiğim Yerler": which of Kestel's villages and neighbourhoods the user has seen; marked by hand, no location is read (K-235). */
@Composable
internal fun VisitedScreen(visited: Visited, modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}) {
    val seen by visited.names.collectAsStateWithLifecycle()
    val all = MyPlace.CHOICES
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_visited)) }
        padded("sum") {
            WebCard(onClick = null) {
                Text("${seen.size} / ${all.size}", style = MaterialTheme.typography.displaySmall, color = KestelWebColors.Teal)
                Text(
                    stringResource(when { seen.isEmpty() -> Res.string.web_visited_none; seen.size == all.size -> Res.string.web_visited_all; else -> Res.string.web_visited_some }),
                    style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(bottom = Spacing.m),
                )
                Bar(seen.size.toFloat() / all.size)
            }
        }
        padded("places") {
            RowGroup(all, inset = 98.dp) { place ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        Modifier.weight(1f).clickable(role = Role.Button) { onPlace(place) }.heightIn(min = 72.dp).padding(start = 14.dp, top = Spacing.s, bottom = Spacing.s),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        PlacePicture(place, Modifier.size(70.dp, 56.dp).clip(RoundedCornerShape(10.dp)))
                        Text(place.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                    }
                    val label = stringResource(Res.string.web_visited_mark, place.name)
                    IconToggleButton(place.name in seen, onCheckedChange = { visited.toggle(place) }, modifier = Modifier.padding(horizontal = Spacing.s).size(48.dp).semantics { contentDescription = label }) {
                        val on = place.name in seen
                        Icon(WebIcons.Check, null, tint = if (on) Color.White else Color(0xFF8A97A3), modifier = Modifier.background(if (on) Seen else KestelWebColors.Tint, RoundedCornerShape(50)).padding(7.dp).size(22.dp))
                    }
                }
            }
        }
    }
}
