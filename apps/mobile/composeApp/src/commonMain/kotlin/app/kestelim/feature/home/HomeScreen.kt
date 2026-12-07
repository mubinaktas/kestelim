package app.kestelim.feature.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.home_data_pending
import app.kestelim.resources.home_hero_caption
import app.kestelim.resources.home_hero_title
import app.kestelim.resources.home_quick_actions
import app.kestelim.resources.home_today_market
import app.kestelim.resources.home_today_pharmacy
import app.kestelim.resources.home_today_title
import app.kestelim.resources.qa_announcements
import app.kestelim.resources.qa_appointment
import app.kestelim.resources.qa_complaint
import app.kestelim.resources.qa_emergency
import app.kestelim.resources.qa_market
import app.kestelim.resources.qa_pharmacy
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.theme.HeroBottom
import app.kestelim.ui.theme.HeroTop
import app.kestelim.ui.theme.OnHero
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

enum class QuickAction(val label: StringResource, val icon: ImageVector) {
    APPOINTMENT(Res.string.qa_appointment, Icons.Filled.DateRange),
    COMPLAINT(Res.string.qa_complaint, Icons.Filled.Edit),
    PHARMACY(Res.string.qa_pharmacy, Icons.Filled.LocationOn),
    MARKET(Res.string.qa_market, Icons.Filled.ShoppingCart),
    EMERGENCY(Res.string.qa_emergency, Icons.Filled.Phone),
    ANNOUNCEMENTS(Res.string.qa_announcements, Icons.AutoMirrored.Filled.List),
}

/**
 * Home skeleton (CLAUDE.md §6.2). The "today" cards deliberately show an honest
 * "not connected yet" state — no invented pharmacy or market data (CLAUDE.md §0.2).
 */
@Composable
fun HomeScreen(onQuickAction: (QuickAction) -> Unit, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
    ) {
        HeroGallery()
        Column(
            modifier = Modifier.padding(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.l),
        ) {
            SectionHeader(stringResource(Res.string.home_today_title))
            TodayCard(Res.string.home_today_market)
            TodayCard(Res.string.home_today_pharmacy)

            SectionHeader(stringResource(Res.string.home_quick_actions))
            QuickActionGrid(onQuickAction)
        }
    }
}

/**
 * Placeholder for the landscape gallery. Real photos come from `gallery_photos` with a named
 * photographer and licence (CLAUDE.md §7); 3–4 licensed fallback images will be bundled later.
 */
@Composable
private fun HeroGallery() {
    // Fixed dark colours in both themes: the text on the hero is always white (≥ 4.5:1).
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(220.dp)
            .background(Brush.verticalGradient(listOf(HeroTop, HeroBottom))),
        contentAlignment = Alignment.BottomStart,
    ) {
        Column(modifier = Modifier.padding(Spacing.xl)) {
            Text(
                text = stringResource(Res.string.home_hero_title),
                style = MaterialTheme.typography.headlineMedium,
                color = OnHero,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                text = stringResource(Res.string.home_hero_caption),
                style = MaterialTheme.typography.bodyMedium,
                color = OnHero,
            )
        }
    }
}

@Composable
private fun TodayCard(titleRes: StringResource) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Text(stringResource(titleRes), style = MaterialTheme.typography.titleMedium)
            Text(
                stringResource(Res.string.home_data_pending),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun QuickActionGrid(onQuickAction: (QuickAction) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        QuickAction.entries.chunked(3).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                row.forEach { action ->
                    QuickActionTile(action, onClick = { onQuickAction(action) }, modifier = Modifier.weight(1f))
                }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun QuickActionTile(action: QuickAction, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Card(
        onClick = onClick,
        modifier = modifier.heightIn(min = 96.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(Spacing.m),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(Spacing.s),
        ) {
            // Label text describes the action; the icon is decorative for TalkBack / VoiceOver.
            Icon(action.icon, contentDescription = null, modifier = Modifier.size(Sizes.iconLarge))
            Text(
                text = stringResource(action.label),
                style = MaterialTheme.typography.labelLarge,
                textAlign = TextAlign.Center,
            )
        }
    }
}
