package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.BursaOpenData
import app.kestelim.web.source.BusLines
import app.kestelim.web.source.MapPlace
import org.jetbrains.compose.resources.stringResource

/** The address the municipality's own "Toplu Taşıma" page gives for the times. */
internal const val BUS_TIMES = "https://www.bursakart.com.tr/howtogo"

private val Metro = Color(0xFFB3261E)
private val Bus = Color(0xFF0B6B5C)

/** "Ulaşım": the metro, the lines of the town and which bus goes to which village (K-237). */
@Composable
fun TransportScreen(modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}) {
    val browser = LocalInAppBrowser.current
    val uri = LocalUriHandler.current
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_transport)) }
        padded("metro") {
            WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                NewsPhoto(METRO_PHOTO, Modifier.cardPhoto(1.9f))
                Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        LineBadge("M2", Metro)
                        Text(stringResource(Res.string.web_transport_metro), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                    }
                    Text(stringResource(Res.string.web_transport_metro_about), style = MaterialTheme.typography.bodyMedium)
                    Text("Fotoğraf: Bursa Büyükşehir Belediyesi", style = MaterialTheme.typography.labelSmall, color = Grey)
                }
            }
        }
        padded("times") { NavyButton(stringResource(Res.string.web_transport_times), onClick = { browser.open(BUS_TIMES) }, icon = WebIcons.OpenInNew) }
        padded("townTitle") { SectionTitle(stringResource(Res.string.web_transport_town)) }
        padded("town") {
            RowGroup(BusLines.TOWN, inset = 92.dp) { (line, to) ->
                Row(Modifier.fillMaxWidth().heightIn(min = 56.dp).padding(horizontal = 14.dp, vertical = Spacing.s), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    LineBadge(line, min = 64.dp)
                    Text(to, style = MaterialTheme.typography.bodyLarge, color = KestelWebColors.Navy, modifier = Modifier.weight(1f))
                }
            }
        }
        padded("villagesTitle") { SectionTitle(stringResource(Res.string.web_transport_villages)) }
        padded("villages") {
            RowGroup(BusLines.PLACES.sortedBy { SearchText.fold(it.name) }, inset = 98.dp) { place ->
                Row(
                    Modifier.fillMaxWidth().clickable(role = Role.Button) { onPlace(place) }.heightIn(min = 72.dp).padding(horizontal = 14.dp, vertical = Spacing.s),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    PlacePicture(place, Modifier.size(70.dp, 56.dp).clip(RoundedCornerShape(10.dp)))
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(place.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        LineBadges(BusLines.of(place))
                    }
                    Icon(WebIcons.Chevron, null, tint = KestelWebColors.Teal)
                }
            }
        }
        padded("parkingTitle") { SectionTitle(stringResource(Res.string.web_parking)) }
        padded("parking") {
            RowGroup(BusLines.PARKING) { (name, address) ->
                Row(
                    Modifier.fillMaxWidth().clickable(role = Role.Button) { runCatching { uri.openUri(parkingLink(address)) } }.heightIn(min = 68.dp).padding(horizontal = 14.dp, vertical = Spacing.s),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    LineBadge("P", KestelWebColors.Main, min = 40.dp)
                    Column(Modifier.weight(1f)) {
                        Text(name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        Text(address, style = MaterialTheme.typography.bodySmall, color = Grey)
                    }
                    Icon(WebIcons.Directions, stringResource(Res.string.web_directions), tint = Bus)
                }
            }
        }
        padded("parkingNote") { Text(stringResource(Res.string.web_parking_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
        padded("note") { Text(stringResource(Res.string.web_transport_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
    }
}

@Composable
private fun LineBadge(line: String, color: Color = Bus, min: Dp = 52.dp) {
    Box(Modifier.background(color, RoundedCornerShape(8.dp)).widthIn(min = min).padding(horizontal = 9.dp, vertical = 5.dp), contentAlignment = Alignment.Center) {
        Text(line, style = MaterialTheme.typography.labelLarge, color = Color.White, maxLines = 1, softWrap = false)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun LineBadges(lines: List<String>, modifier: Modifier = Modifier) {
    FlowRow(modifier, horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { lines.forEach { LineBadge(it) } }
}

internal fun parkingLink(address: String): String =
    if (address == BursaOpenData.VANI_MEHMET) ExternalLinks.googleSearch(BursaOpenData.VANI_MEHMET_ON_GOOGLE) else ExternalLinks.directionsTo("$address, Kestel, Bursa")
