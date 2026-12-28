package app.kestelim.web.ui

import app.kestelim.resources.web_duty_source
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.AlertDialog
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.web_open_data_source
import app.kestelim.resources.web_transport_source
import app.kestelim.resources.web_weather_source
import app.kestelim.resources.web_photo_source
import app.kestelim.resources.web_prayer_source
import app.kestelim.resources.web_quakes_source
import app.kestelim.resources.web_osm_source
import app.kestelim.resources.web_satellite_source
import app.kestelim.web.source.PrayerPage
import androidx.compose.ui.platform.LocalUriHandler
import app.kestelim.resources.web_about_forget
import app.kestelim.resources.web_about_forget_body
import app.kestelim.resources.web_about_forget_done
import app.kestelim.resources.web_about_forget_no
import app.kestelim.resources.web_about_forget_question
import app.kestelim.resources.web_about_forget_yes
import app.kestelim.resources.web_about_licences
import app.kestelim.resources.web_about_licences_body
import app.kestelim.resources.web_about_photos
import app.kestelim.resources.web_about_photos_body
import app.kestelim.resources.web_about_open_site
import app.kestelim.resources.web_about_privacy
import app.kestelim.resources.web_about_privacy_body
import app.kestelim.resources.web_about_source
import app.kestelim.resources.web_about_source_body
import app.kestelim.resources.web_about_title
import app.kestelim.resources.web_about_version
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import org.jetbrains.compose.resources.stringResource

/** "Uygulama Hakkında" (K-201): who is behind the app, where its content comes from, what stays on the phone. */
@Composable
fun AboutScreen(version: String?, onForget: () -> Unit, modifier: Modifier = Modifier) {
    val browser = LocalInAppBrowser.current
    val uri = LocalUriHandler.current
    var asking by rememberSaveable { mutableStateOf(false) }
    var done by rememberSaveable { mutableStateOf(false) }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_about_title)) }
        padded {
            WebCard(onClick = null) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.l)) {
                    BrandAssets.Logo(size = 64.dp)
                    Column(Modifier.weight(1f)) {
                        Text("KESTELİM", style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Main)
                        if (version != null) Text(stringResource(Res.string.web_about_version, version), style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
        padded { IndependentNotice() }
        padded {
            AboutCard(WebIcons.Link, stringResource(Res.string.web_about_source), stringResource(Res.string.web_about_source_body)) {
                NavyButton(stringResource(Res.string.web_about_open_site), onClick = { browser.open(WebSources.SITE) }, icon = WebIcons.OpenInNew)
            }
        }
        // Every source in one place, none under the screens themselves (K-232). The licences ask for a name with a link.
        padded {
            RowGroup(SOURCES) { (title, icon, url) -> MenuRow(stringResource(title), icon, external = true, onClick = { if (!browser.open(url)) runCatching { uri.openUri(url) } }) }
        }
        padded {
            AboutCard(WebIcons.Shield, stringResource(Res.string.web_about_privacy), stringResource(Res.string.web_about_privacy_body)) {
                if (done) {
                    Text(stringResource(Res.string.web_about_forget_done), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Teal, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                } else {
                    NavyButton(stringResource(Res.string.web_about_forget), onClick = { asking = true })
                }
            }
        }
        padded { AboutCard(WebIcons.Landscape, stringResource(Res.string.web_about_photos), (listOf(stringResource(Res.string.web_about_photos_body)) + PlacePhoto.COMMONS.values).joinToString("\n")) }
        padded { AboutCard(WebIcons.Checklist, stringResource(Res.string.web_about_licences), stringResource(Res.string.web_about_licences_body)) }
    }
    if (asking) {
        AlertDialog(
            onDismissRequest = { asking = false },
            title = { Text(stringResource(Res.string.web_about_forget_question)) },
            text = { Text(stringResource(Res.string.web_about_forget_body)) },
            confirmButton = {
                TextButton(onClick = { onForget(); asking = false; done = true }) { Text(stringResource(Res.string.web_about_forget_yes)) }
            },
            dismissButton = { TextButton(onClick = { asking = false }) { Text(stringResource(Res.string.web_about_forget_no)) } },
        )
    }
}

private val SOURCES = listOf(
    Triple(Res.string.web_transport_source, WebIcons.Bus, "https://otobusnezaman.com/bursa-hatlari/kestel"),
    Triple(Res.string.web_photo_source, WebIcons.Landscape, "https://fotograf.bursa.com.tr/kategori/kestel/"),
    Triple(Res.string.web_duty_source, WebIcons.Pharmacy, ExternalSites.PHARMACIES_SOURCE),
    Triple(Res.string.web_weather_source, WebIcons.Sun, WEATHER_PAGE),
    Triple(Res.string.web_prayer_source, WebIcons.Mosque, PrayerPage.URL),
    Triple(Res.string.web_quakes_source, WebIcons.Quake, AFAD_PAGE),
    Triple(Res.string.web_open_data_source, WebIcons.Market, ExternalSites.OPEN_DATA_LICENCE),
    Triple(Res.string.web_osm_source, WebIcons.Map, ExternalSites.OSM_LICENCE),
    Triple(Res.string.web_satellite_source, WebIcons.Landscape, ExternalSites.SATELLITE),
)

@Composable
private fun AboutCard(icon: ImageVector, title: String, body: String, action: (@Composable () -> Unit)? = null) {
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                IconBadge(icon)
                Text(title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Main, modifier = Modifier.weight(1f).semantics { heading() })
            }
            Text(body, style = MaterialTheme.typography.bodyLarge)
            action?.invoke()
        }
    }
}
