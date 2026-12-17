package app.kestelim.feature.home

import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.ui.semantics.clearAndSetSemantics
import app.kestelim.resources.home_library_title
import app.kestelim.resources.home_outages_more
import app.kestelim.resources.home_outages_title
import app.kestelim.feature.outage.timeRange
import app.kestelim.resources.lib_occupancy
import androidx.compose.material3.Button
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Refresh
import app.kestelim.core.time.KestelTime
import app.kestelim.feature.market.MarketStatus
import app.kestelim.resources.action_retry
import app.kestelim.resources.cd_loading
import app.kestelim.resources.home_details
import app.kestelim.resources.home_market_changed
import app.kestelim.resources.home_section_unavailable
import app.kestelim.resources.market_hours
import app.kestelim.resources.market_none_today
import app.kestelim.resources.market_not_configured_title
import app.kestelim.resources.market_open_now
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_data_time
import app.kestelim.resources.pharmacy_data_time_unknown
import app.kestelim.resources.pharmacy_empty_short
import app.kestelim.resources.pharmacy_on_duty_now
import app.kestelim.resources.pharmacy_stale_title
import app.kestelim.resources.pharmacy_starts_at
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.relativeDateTime
import kotlin.time.Instant
import kotlinx.coroutines.delay
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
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
 * Home (CLAUDE.md §6.2): urgent notices, the "today" card (market, duty pharmacies) and quick
 * actions. Works without login. Each section fails on its own; nothing is invented (§0.2).
 */
@Composable
fun HomeScreen(
    viewModel: HomeViewModel,
    onQuickAction: (QuickAction) -> Unit,
    onOpenAnnouncement: (String) -> Unit,
    modifier: Modifier = Modifier,
    onOpenLibrary: () -> Unit = {},
    onOpenOutages: () -> Unit = {},
    /** "Yaşlı modu" (CLAUDE.md §9, K-092): four large buttons first, no photo gallery or small tiles. */
    seniorMode: Boolean = false,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LaunchedEffect(viewModel) {
        while (true) {
            delay(60_000)
            viewModel.tick()
        }
    }
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
    ) {
        if (!seniorMode) HeroGallery()
        Column(
            modifier = Modifier.padding(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.l),
        ) {
            if (seniorMode) SeniorButtons(onQuickAction)
            state.urgent.forEach { a ->
                InfoBanner(
                    title = a.title,
                    body = stringResource(a.type.label),
                    tone = a.type.tone,
                    actionLabel = stringResource(Res.string.home_details),
                    onAction = { onOpenAnnouncement(a.id) },
                )
            }
            SectionHeader(stringResource(Res.string.home_today_title))
            val now = state.now
            if (state.offlineSavedAt != null && now != null) {
                InfoBanner(
                    title = stringResource(Res.string.offline_saved_title),
                    body = stringResource(Res.string.offline_saved_body, relativeDateTime(state.offlineSavedAt!!, now)),
                    tone = StatusTone.INFO,
                )
            }
            TodayCard(Res.string.home_today_market, onClick = { onQuickAction(QuickAction.MARKET) }) {
                MarketSection(state.markets, now)
            }
            TodayCard(Res.string.home_today_pharmacy, onClick = { onQuickAction(QuickAction.PHARMACY) }) {
                PharmacySection(state.pharmacies, now)
            }
            if (state.outages.isNotEmpty() && now != null) {
                TodayCard(Res.string.home_outages_title, onClick = onOpenOutages) {
                    state.outages.take(OUTAGES_ON_HOME).forEach { o ->
                        val status = o.statusAt(now)
                        StatusBadge(stringResource(status.label) + " · " + stringResource(o.utility.label), status.tone)
                        Text(o.title, style = MaterialTheme.typography.bodyLarge)
                        Text(timeRange(o, now), style = MaterialTheme.typography.bodyMedium)
                    }
                    if (state.outages.size > OUTAGES_ON_HOME) {
                        Muted(stringResource(Res.string.home_outages_more, state.outages.size - OUTAGES_ON_HOME))
                    }
                }
            }
            state.library?.let { lib ->
                TodayCard(Res.string.home_library_title, onClick = onOpenLibrary) {
                    Text(lib.unitName, style = MaterialTheme.typography.bodyLarge)
                    Text(stringResource(Res.string.lib_occupancy, lib.occupied, lib.total), style = MaterialTheme.typography.bodyLarge)
                    LinearProgressIndicator(
                        progress = { (lib.occupied.toFloat() / lib.total).coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().clearAndSetSemantics { },
                    )
                }
            }
            state.failed?.let {
                SecondaryButton(
                    text = stringResource(Res.string.action_retry),
                    onClick = viewModel::refresh,
                    icon = Icons.Filled.Refresh,
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            if (!seniorMode) {
                SectionHeader(stringResource(Res.string.home_quick_actions))
                QuickActionGrid(onQuickAction)
            }
        }
    }
}

@Composable
private fun MarketSection(section: Section<TodayMarkets>, now: Instant?) {
    when (section) {
        Section.Loading -> Muted(stringResource(Res.string.cd_loading))
        Section.Unavailable -> Muted(stringResource(Res.string.home_section_unavailable))
        is Section.Ready -> {
            val today = section.value
            when {
                !today.configured -> Muted(stringResource(Res.string.market_not_configured_title))
                today.markets.isEmpty() -> Muted(stringResource(Res.string.market_none_today))
                else -> today.markets.forEach { m ->
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                        Text(
                            listOfNotNull(m.name, m.neighborhoodName).joinToString(" · "),
                            style = MaterialTheme.typography.bodyLarge,
                        )
                        if (m.status.isNotice) {
                            StatusBadge(
                                stringResource(Res.string.home_market_changed),
                                if (m.status == MarketStatus.CANCELLED) StatusTone.ERROR else StatusTone.WARNING,
                            )
                        } else if (now != null && m.isOpenAt(now)) {
                            StatusBadge(stringResource(Res.string.market_open_now), StatusTone.SUCCESS)
                        }
                        if (m.opensAtLocal != null && m.closesAtLocal != null && m.status != MarketStatus.CANCELLED) {
                            Muted(stringResource(Res.string.market_hours, m.opensAtLocal, m.closesAtLocal))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PharmacySection(section: Section<TodayPharmacies>, now: Instant?) {
    when (section) {
        Section.Loading -> Muted(stringResource(Res.string.cd_loading))
        Section.Unavailable -> Muted(stringResource(Res.string.home_section_unavailable))
        is Section.Ready -> {
            val p = section.value
            if (p.isStale) StatusBadge(stringResource(Res.string.pharmacy_stale_title), StatusTone.WARNING)
            if (p.first.isEmpty()) Muted(stringResource(Res.string.pharmacy_empty_short))
            p.first.forEach { ph ->
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    Text(ph.name, style = MaterialTheme.typography.bodyLarge)
                    if (now != null && ph.isOnDutyAt(now)) {
                        StatusBadge(stringResource(Res.string.pharmacy_on_duty_now), StatusTone.SUCCESS)
                    } else {
                        Muted(stringResource(Res.string.pharmacy_starts_at, KestelTime.hhmm(ph.startsAt)))
                    }
                }
            }
            if (now != null) {
                Muted(
                    p.updatedAt?.let { stringResource(Res.string.pharmacy_data_time, relativeDateTime(it, now)) }
                        ?: stringResource(Res.string.pharmacy_data_time_unknown),
                )
            }
        }
    }
}

@Composable
private fun Muted(text: String) {
    Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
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

/** More would push the market and pharmacies below the fold. */
private const val OUTAGES_ON_HOME = 2

/** Whole card opens the full screen; the title says where it leads (screen readers read it first). */
@Composable
private fun TodayCard(titleRes: StringResource, onClick: () -> Unit, content: @Composable () -> Unit) {
    ElevatedCard(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(titleRes), style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null)
            }
            content()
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

/** The four things most people come for, as full-width buttons with large text and icons. */
internal val SENIOR_ACTIONS = listOf(QuickAction.APPOINTMENT, QuickAction.COMPLAINT, QuickAction.PHARMACY, QuickAction.MARKET)

@Composable
private fun SeniorButtons(onQuickAction: (QuickAction) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        SENIOR_ACTIONS.forEach { action ->
            Button(
                onClick = { onQuickAction(action) },
                modifier = Modifier.fillMaxWidth().heightIn(min = SENIOR_BUTTON_HEIGHT),
                shape = MaterialTheme.shapes.large,
            ) {
                Icon(action.icon, contentDescription = null, modifier = Modifier.size(Sizes.iconLarge))
                Text(
                    text = stringResource(action.label),
                    style = MaterialTheme.typography.headlineSmall,
                    modifier = Modifier.padding(start = Spacing.m),
                )
            }
        }
    }
}

private val SENIOR_BUTTON_HEIGHT = 88.dp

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
