package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.Papers
import org.jetbrains.compose.resources.stringResource

/** "Ne Yapmam Gerekiyor?": the guide by what happens in life (K-271). */
@Composable
internal fun LifeScreen(onTopic: (LifeTopic) -> Unit, modifier: Modifier = Modifier, onAsk: () -> Unit = {}) {
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_life)) }
        padded("about") { Text(stringResource(Res.string.web_life_about), style = MaterialTheme.typography.bodyLarge) }
        padded("topics") {
            RowGroup(LifeGuide.ALL) { t ->
                Row(
                    Modifier.fillMaxWidth().clickable(role = Role.Button) { onTopic(t) }.heightIn(min = 72.dp).padding(horizontal = 14.dp, vertical = Spacing.m),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    IconBadge(t.icon, size = 46.dp)
                    Column(Modifier.weight(1f)) {
                        Text(t.title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        Text(t.about, style = MaterialTheme.typography.bodySmall, color = Grey)
                    }
                    Icon(WebIcons.Chevron, null, tint = KestelWebColors.Main)
                }
            }
        }
        padded("ask") { PromoCard(stringResource(Res.string.web_ask), stringResource(Res.string.web_ask_sub), WebIcons.Chat, onClick = onAsk, external = false) }
    }
}

@Composable
internal fun LifeTopicScreen(topic: LifeTopic, papers: Papers, onLink: (GuideLink) -> Unit, modifier: Modifier = Modifier) {
    val ready by papers.ready.collectAsStateWithLifecycle()
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(topic.title) }
        padded("about") { Text(topic.about, style = MaterialTheme.typography.bodyLarge) }
        padded("stepsTitle") { SectionTitle(stringResource(Res.string.web_life_steps)) }
        topic.steps.forEachIndexed { i, s -> padded("step-$i") { StepCard(i + 1, s, onLink) } }
        if (topic.papers.isNotEmpty()) {
            padded("papersTitle") { SectionTitle(stringResource(Res.string.web_life_papers)) }
            padded("papers") {
                WebCard(onClick = null, padding = PaddingValues(Spacing.l)) {
                    val mine = topic.papers.count { "${topic.key}|$it" in ready }
                    Text(stringResource(Res.string.web_life_ready, mine.toString(), topic.papers.size.toString()), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Teal)
                    Text(stringResource(Res.string.web_life_papers_about), style = MaterialTheme.typography.bodySmall, color = Grey, modifier = Modifier.padding(bottom = Spacing.s))
                    topic.papers.forEach { p ->
                        val key = "${topic.key}|$p"
                        Row(
                            Modifier.fillMaxWidth().toggleable(key in ready, role = Role.Checkbox) { papers.toggle(key) }.heightIn(min = 48.dp).padding(vertical = Spacing.xs),
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                        ) {
                            Checkbox(key in ready, onCheckedChange = null, colors = CheckboxDefaults.colors(checkedColor = Color(0xFF0B6B5C)))
                            Text(p, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        }
                    }
                }
            }
        }
        if (topic.links.isNotEmpty()) {
            padded("linksTitle") { SectionTitle(stringResource(Res.string.web_life_links)) }
            padded("links") { Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) { topic.links.forEach { LinkButton(it, first = false, onLink) } } }
        }
        padded("note") { Text(stringResource(Res.string.web_life_note), style = MaterialTheme.typography.bodySmall, color = Grey) }
    }
}

@Composable
private fun StepCard(number: Int, step: GuideStep, onLink: (GuideLink) -> Unit) = WebCard(onClick = null) {
    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Box(Modifier.size(32.dp).background(KestelWebColors.Main, CircleShape), contentAlignment = Alignment.Center) {
            CappedFontScale(1.1f) { Text("$number", style = MaterialTheme.typography.titleSmall, color = Color.White) }
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(step.title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.semantics(mergeDescendants = true) {})
            Text(step.text, style = MaterialTheme.typography.bodyMedium)
            step.link?.let { LinkButton(it, first = false, onLink) }
        }
    }
}
