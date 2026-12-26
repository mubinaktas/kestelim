package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.Market
import app.kestelim.web.source.SpotKind
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.isoDayNumber
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/** Days until the market stands next; 0 is today. */
internal fun Market.daysFrom(today: Int): Int = (day - today + 7) % 7

/** The markets that stand next, all of one day. */
internal fun nextMarkets(all: List<Market>, today: Int): List<Market> = all.minOfOrNull { it.daysFrom(today) }?.let { d -> all.filter { it.daysFrom(today) == d } }.orEmpty()

/** "Bugün", "Yarın" or the day's name. */
@Composable
internal fun marketDay(m: Market, today: Int): String = when (m.daysFrom(today)) {
    0 -> stringResource(Res.string.web_today)
    1 -> stringResource(Res.string.web_tomorrow)
    else -> weekday(m.day)
}

@Composable
private fun weekday(day: Int) = stringArrayResource(Res.array.web_weekdays).getOrElse(day - 1) { "" }

/** "Semt Pazarları" (K-230): the week at a glance, then the markets from today on. */
@Composable
fun MarketsScreen(viewModel: WebContentViewModel<List<Market>>, clock: Clock, modifier: Modifier = Modifier) {
    val now by rememberNow(clock)
    val uri = LocalUriHandler.current
    val today = KestelTime.date(Instant.fromEpochMilliseconds(now)).dayOfWeek.isoDayNumber
    WebContent(viewModel, ExternalSites.SITE, modifier, title = stringResource(Res.string.web_markets)) { markets ->
        val next = nextMarkets(markets, today)
        padded("next") {
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(listOf(Color(0xFF0B6B5C), Color(0xFF1A3F6A)))).padding(Spacing.xl),
                verticalArrangement = Arrangement.spacedBy(Spacing.l),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.l)) {
                    Column(Modifier.weight(1f).semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(stringResource(if (next.first().daysFrom(today) == 0) Res.string.web_market_open else Res.string.web_market_next), style = MaterialTheme.typography.titleSmall, color = Color.White)
                        Text(marketDay(next.first(), today), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Color.White)
                        Text(next.joinToString(" · ") { it.name }, style = MaterialTheme.typography.bodyLarge, color = Color.White)
                    }
                    ArtIcon(WebIcons.Market, 64.dp, Color.White)
                }
                Week(markets.map { it.day }.toSet(), today)
            }
        }
        rows(markets.sortedBy { it.daysFrom(today) }, key = { "${it.day}-${it.name}" }) { m ->
            WebCard(onClick = null, modifier = Modifier.pageSide()) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        IconBadge(WebIcons.Market, size = 52.dp)
                        Column(Modifier.weight(1f)) {
                            Text(m.name, style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy)
                            Text(stringResource(Res.string.web_market_every, weekday(m.day)), style = MaterialTheme.typography.bodyMedium, color = Grey)
                        }
                        if (m.daysFrom(today) == 0) Chip(stringResource(Res.string.web_today), container = Color(0xFFDDF1EC), content = Color(0xFF0B6B5C))
                    }
                    if (m.address.isNotBlank()) Text(m.address, style = MaterialTheme.typography.bodyMedium)
                    if (m.goods.isNotBlank()) Chip(stringResource(Res.string.web_market_goods, m.goods))
                    NavyButton(
                        stringResource(Res.string.web_directions),
                        onClick = { runCatching { uri.openUri(m.mapLink()) } },
                        icon = WebIcons.Directions, container = Color(0xFF0B6B5C),
                    )
                    if (m.lat != null && m.lng != null) MapButton(MapLink.point(m.lat, m.lng, m.name)) else if (m.onGoogle != null) MapButton(MapLink.kind(SpotKind.MARKET))
                }
            }
        }
        padded("advice") { Text(stringResource(Res.string.web_market_advice), style = MaterialTheme.typography.bodyMedium, color = Grey) }
    }
}

internal fun Market.mapLink(): String = when {
    onGoogle != null -> ExternalLinks.googleSearch(onGoogle)
    lat != null && lng != null -> ExternalLinks.directions(lat, lng, name)
    else -> ExternalLinks.directionsTo("$address, Kestel, Bursa")
}

/** Seven days, those with a market filled in. The cards below say the same in words. */
@Composable
private fun Week(days: Set<Int>, today: Int) {
    val names = stringArrayResource(Res.array.web_weekdays_short)
    Row(Modifier.fillMaxWidth().clearAndSetSemantics {}, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        names.forEachIndexed { i, name ->
            val open = i + 1 in days
            // An equal share each: on a 320 dp phone the last day was squeezed into a column of letters.
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(if (open) Color.White else Color.White.copy(alpha = 0.14f)).padding(vertical = 8.dp), contentAlignment = Alignment.Center) {
                    CappedFontScale(1.1f) { Text(name, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, color = if (open) Color(0xFF0B6B5C) else Color.White, maxLines = 1, softWrap = false) }
                }
                Box(Modifier.size(6.dp).background(if (i + 1 == today) Color.White else Color.Transparent, CircleShape))
            }
        }
    }
}
