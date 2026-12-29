package app.kestelim.web.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.repeatOnLifecycle
import app.kestelim.core.push.NotificationPermission
import app.kestelim.core.push.rememberNotificationPermission
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.web_alerts
import app.kestelim.resources.web_alerts_choose
import app.kestelim.resources.web_alerts_next
import app.kestelim.resources.web_alerts_next_empty
import app.kestelim.resources.web_alerts_note
import app.kestelim.resources.web_alerts_phone_only
import app.kestelim.resources.web_alerts_try
import app.kestelim.resources.web_topic_days
import app.kestelim.resources.web_topic_days_sub
import app.kestelim.resources.web_topic_duty
import app.kestelim.resources.web_topic_duty_sub
import app.kestelim.resources.web_topic_events
import app.kestelim.resources.web_topic_events_sub
import app.kestelim.resources.web_topic_markets
import app.kestelim.resources.web_topic_markets_sub
import app.kestelim.resources.web_topic_news
import app.kestelim.resources.web_topic_news_sub
import app.kestelim.resources.web_topic_weather
import app.kestelim.resources.web_topic_weather_sub
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.AlertTopic
import app.kestelim.web.source.NewsAlerts
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

private class TopicLook(val title: StringResource, val sub: StringResource, val icon: ImageVector)

private fun lookOf(topic: AlertTopic) = when (topic) {
    AlertTopic.NEWS -> TopicLook(Res.string.web_topic_news, Res.string.web_topic_news_sub, WebIcons.Newspaper)
    AlertTopic.DUTY -> TopicLook(Res.string.web_topic_duty, Res.string.web_topic_duty_sub, WebIcons.Pharmacy)
    AlertTopic.MARKETS -> TopicLook(Res.string.web_topic_markets, Res.string.web_topic_markets_sub, WebIcons.Market)
    AlertTopic.EVENTS -> TopicLook(Res.string.web_topic_events, Res.string.web_topic_events_sub, WebIcons.Event)
    AlertTopic.WEATHER -> TopicLook(Res.string.web_topic_weather, Res.string.web_topic_weather_sub, WebIcons.Sun)
    AlertTopic.DAYS -> TopicLook(Res.string.web_topic_days, Res.string.web_topic_days_sub, WebIcons.Calendar)
}

/** Whenever the app comes to the front or the choice changes, the coming days are planned anew (K-297). */
@Composable
internal fun KeepPlanned(alerts: NewsAlerts) {
    val on by alerts.on.collectAsStateWithLifecycle()
    val topics by alerts.topics.collectAsStateWithLifecycle()
    val owner = LocalLifecycleOwner.current
    LaunchedEffect(owner, on, topics) { owner.lifecycle.repeatOnLifecycle(Lifecycle.State.RESUMED) { alerts.replan() } }
}

/** "Bildirimler" (K-297): what to be told about, and what comes next. */
@Composable
internal fun AlertsScreen(alerts: NewsAlerts, clock: Clock, modifier: Modifier = Modifier, permission: NotificationPermission = rememberNotificationPermission()) {
    val on by alerts.on.collectAsStateWithLifecycle()
    val topics by alerts.topics.collectAsStateWithLifecycle()
    val planned by alerts.planned.collectAsStateWithLifecycle()
    val now = rememberNow(clock).value
    val scope = rememberCoroutineScope()
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item { PageHeader(stringResource(Res.string.web_alerts)) }
        padded { WebCard(onClick = null, padding = PaddingValues(0.dp)) { AlertsLine(alerts, permission) } }
        if (!alerts.delivers) padded { Text(stringResource(Res.string.web_alerts_phone_only), style = MaterialTheme.typography.bodyMedium, color = Grey) }
        if (on) {
            padded { SectionTitle(stringResource(Res.string.web_alerts_choose)) }
            padded {
                WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                    AlertTopic.entries.forEachIndexed { i, topic ->
                        if (i > 0) HorizontalDivider(color = Color(0xFFE6EBF0))
                        TopicLine(lookOf(topic), topic in topics) { alerts.choose(topic, it) }
                    }
                }
            }
            val next = planned.filter { it.atMs > now }.take(5)
            padded { SectionTitle(stringResource(Res.string.web_alerts_next)) }
            padded {
                WebCard(onClick = null) {
                    if (next.isEmpty()) Text(stringResource(Res.string.web_alerts_next_empty), style = MaterialTheme.typography.bodyMedium)
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.l)) {
                        next.forEach { p ->
                            val t = KestelTime.local(Instant.fromEpochMilliseconds(p.atMs))
                            Column {
                                Text("${dayName(t.date)} · ${two(t.hour)}.${two(t.minute)}", style = MaterialTheme.typography.titleSmall, color = Color(0xFFB3261E))
                                Text(p.alert.title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                                Text(p.alert.text, style = MaterialTheme.typography.bodyMedium, color = Grey, maxLines = 3, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }
            }
            if (alerts.delivers) padded { NavyButton(stringResource(Res.string.web_alerts_try), onClick = { scope.launch { alerts.tryOut() } }, icon = WebIcons.Bell) }
        }
        padded { Text(stringResource(Res.string.web_alerts_note), style = MaterialTheme.typography.bodyMedium, color = Grey) }
    }
}

private fun two(n: Int) = n.toString().padStart(2, '0')

@Composable
private fun TopicLine(look: TopicLook, wanted: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth().toggleable(wanted, role = Role.Switch, onValueChange = onChange).heightIn(min = 64.dp).padding(horizontal = Spacing.l, vertical = Spacing.m),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        ArtIcon(look.icon, 28.dp, KestelWebColors.Main)
        Column(Modifier.weight(1f)) {
            Text(stringResource(look.title), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            Text(stringResource(look.sub), style = MaterialTheme.typography.bodySmall, color = Grey)
        }
        Switch(wanted, onCheckedChange = null, colors = SwitchDefaults.colors(checkedTrackColor = KestelWebColors.Main))
    }
}
