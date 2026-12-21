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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.time.KestelTime
import app.kestelim.feature.announcement.Announcement
import app.kestelim.feature.market.MarketStatus
import app.kestelim.resources.Res
import app.kestelim.resources.cd_loading
import app.kestelim.resources.home_details
import app.kestelim.resources.home_hero_caption
import app.kestelim.resources.home_hero_title
import app.kestelim.resources.home_market_changed
import app.kestelim.resources.home_news_title
import app.kestelim.resources.home_quick_actions
import app.kestelim.resources.home_section_unavailable
import app.kestelim.resources.home_see_all
import app.kestelim.resources.home_see_all_cd
import app.kestelim.resources.home_today_market
import app.kestelim.resources.home_today_pharmacy
import app.kestelim.resources.home_today_title
import app.kestelim.resources.market_hours
import app.kestelim.resources.market_none_today
import app.kestelim.resources.market_not_configured_title
import app.kestelim.resources.market_open_now
import app.kestelim.resources.pharmacy_data_time
import app.kestelim.resources.pharmacy_data_time_unknown
import app.kestelim.resources.pharmacy_empty_short
import app.kestelim.resources.pharmacy_on_duty_now
import app.kestelim.resources.pharmacy_stale_title
import app.kestelim.resources.pharmacy_starts_at
import app.kestelim.resources.qa_announcements
import app.kestelim.resources.qa_appointment
import app.kestelim.resources.qa_complaint
import app.kestelim.resources.qa_emergency
import app.kestelim.resources.qa_market
import app.kestelim.resources.qa_pharmacy
import app.kestelim.ui.components.AboutCard
import app.kestelim.ui.components.ActionGrid
import app.kestelim.ui.components.ActionTile
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.KestelLogo
import app.kestelim.ui.components.OfflineSavedBanner
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.dayLabel
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.HeroBottom
import app.kestelim.ui.theme.HeroTop
import app.kestelim.ui.theme.OnHero
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import kotlinx.coroutines.delay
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
    onCallAlternative: (() -> Unit)? = null,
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
        HeroGallery(state.now)
        Column(
            modifier = Modifier.padding(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.l),
        ) {
            state.urgent.forEach { a ->
                InfoBanner(
                    title = a.title,
                    body = stringResource(a.type.label),
                    tone = a.type.tone,
                    actionLabel = stringResource(Res.string.home_details),
                    onAction = { onOpenAnnouncement(a.id) },
                )
            }
            val now = state.now
            if (state.recent.isNotEmpty() && now != null) {
                NewsCarousel(
                    items = state.recent,
                    now = now,
                    onOpen = onOpenAnnouncement,
                    onSeeAll = { onQuickAction(QuickAction.ANNOUNCEMENTS) },
                )
            }
            SectionHeader(stringResource(Res.string.home_today_title))
            if (state.offlineSavedAt != null && now != null) {
                OfflineSavedBanner(state.offlineSavedAt!!, now)
            }
            TodayCard(Res.string.home_today_market, onClick = { onQuickAction(QuickAction.MARKET) }) {
                MarketSection(state.markets, now)
            }
            TodayCard(Res.string.home_today_pharmacy, onClick = { onQuickAction(QuickAction.PHARMACY) }) {
                PharmacySection(state.pharmacies, now)
            }
            // Same "try again" + phone alternative as every other error (CLAUDE.md §9).
            state.failed?.let { error ->
                ErrorState(
                    message = apiErrorMessage(error),
                    onRetry = viewModel::refresh,
                    onCallAlternative = onCallAlternative,
                )
            }

            SectionHeader(stringResource(Res.string.home_quick_actions))
            QuickActionGrid(onQuickAction)

            AboutCard()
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
 * Gradient header with the date. Real landscape photos come from `gallery_photos` with a named
 * photographer and licence (CLAUDE.md §7); until the media CDN exists the header stays a gradient.
 */
@Composable
private fun HeroGallery(now: Instant?) {
    // Fixed dark colours in both themes: the text on the hero is always white (≥ 4.5:1).
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = Sizes.heroMinHeight)
            .background(
                Brush.verticalGradient(listOf(HeroTop, HeroBottom)),
                RoundedCornerShape(bottomStart = Spacing.xl, bottomEnd = Spacing.xl),
            ),
        contentAlignment = Alignment.BottomStart,
    ) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            KestelLogo(size = 72.dp)
            Spacer(Modifier.height(Spacing.s))
            Text(
                text = stringResource(Res.string.home_hero_title),
                style = MaterialTheme.typography.headlineMedium,
                color = OnHero,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                text = if (now != null) dayLabel(KestelTime.date(now)) else stringResource(Res.string.home_hero_caption),
                style = MaterialTheme.typography.bodyMedium,
                color = OnHero,
            )
        }
    }
}

/** Horizontal strip of the newest announcements; each card opens its detail. */
@Composable
private fun NewsCarousel(
    items: List<Announcement>,
    now: Instant,
    onOpen: (String) -> Unit,
    onSeeAll: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            SectionHeader(stringResource(Res.string.home_news_title), modifier = Modifier.weight(1f))
            val cd = stringResource(Res.string.home_see_all_cd)
            TextButton(
                onClick = onSeeAll,
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget).semantics { contentDescription = cd },
            ) { Text(stringResource(Res.string.home_see_all), style = MaterialTheme.typography.labelLarge) }
        }
        LazyRow(horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            items(items, key = { it.id }) { a ->
                ElevatedCard(onClick = { onOpen(a.id) }, modifier = Modifier.width(Sizes.carouselCardWidth)) {
                    Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        StatusBadge(stringResource(a.type.label), a.type.tone)
                        Text(a.title, style = MaterialTheme.typography.titleMedium, maxLines = 3, overflow = TextOverflow.Ellipsis)
                        Text(
                            relativeDateTime(a.publishStartAt, now),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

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
    ActionGrid(items = QuickAction.entries, normalColumns = 3) { action, tileModifier ->
        ActionTile(
            title = stringResource(action.label),
            icon = action.icon,
            onClick = { onQuickAction(action) },
            modifier = tileModifier,
        )
    }
}
