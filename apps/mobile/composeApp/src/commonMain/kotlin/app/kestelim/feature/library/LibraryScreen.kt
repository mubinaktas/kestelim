package app.kestelim.feature.library

import androidx.compose.runtime.LaunchedEffect
import kotlinx.coroutines.delay
import app.kestelim.resources.lib_checkin_done_at
import app.kestelim.resources.lib_checkin_missed
import app.kestelim.resources.lib_checkin_open
import app.kestelim.resources.lib_checkin_open_until
import app.kestelim.resources.lib_checkin_upcoming
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.time.KestelTime
import app.kestelim.data.library.AvailableResourceDto
import app.kestelim.data.library.LibraryReservationDto
import app.kestelim.feature.appointment.AppointmentCodeCard
import app.kestelim.feature.appointment.AppointmentQr
import app.kestelim.resources.Res
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.booking_go_profile
import app.kestelim.resources.lib_best_desk
import app.kestelim.resources.lib_booked
import app.kestelim.resources.lib_checkin_rule
import app.kestelim.resources.lib_day
import app.kestelim.resources.lib_duration
import app.kestelim.resources.lib_duration_hours
import app.kestelim.resources.lib_free_count
import app.kestelim.resources.lib_leave
import app.kestelim.resources.lib_map_title
import app.kestelim.resources.lib_mine
import app.kestelim.resources.lib_no_library
import app.kestelim.resources.lib_no_times
import app.kestelim.resources.lib_occupancy
import app.kestelim.resources.lib_ok
import app.kestelim.resources.lib_taken_mark
import app.kestelim.resources.lib_power
import app.kestelim.resources.lib_problem_blocked
import app.kestelim.resources.lib_problem_daily
import app.kestelim.resources.lib_problem_kvkk
import app.kestelim.resources.lib_problem_login
import app.kestelim.resources.lib_problem_no_free
import app.kestelim.resources.lib_problem_not_open
import app.kestelim.resources.lib_problem_overlap
import app.kestelim.resources.lib_problem_taken
import app.kestelim.resources.lib_problem_window
import app.kestelim.resources.lib_reserve
import app.kestelim.resources.lib_seat_free
import app.kestelim.resources.lib_seat_selected
import app.kestelim.resources.lib_seat_taken
import app.kestelim.resources.lib_start
import app.kestelim.resources.lib_status_booked
import app.kestelim.resources.lib_status_checked_in
import app.kestelim.resources.lib_title
import app.kestelim.resources.lib_unplaced
import app.kestelim.resources.lib_when
import app.kestelim.resources.lib_cancel
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.colors
import app.kestelim.ui.components.dayLabel
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

@Composable
fun LibraryScreen(
    viewModel: LibraryViewModel,
    onBack: (() -> Unit)?,
    onLogin: () -> Unit,
    onOpenProfile: () -> Unit,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LaunchedEffect(viewModel) {
        while (true) {
            delay(LibraryViewModel.TICK_MS)
            viewModel.tick()
        }
    }
    ScreenScaffold(title = stringResource(Res.string.lib_title), onBack = onBack) { padding ->
        when {
            state.isLoading -> LoadingState(Modifier.padding(padding))
            state.loadError != null -> ErrorState(
                message = apiErrorMessage(state.loadError!!),
                onRetry = viewModel::load,
                onCallAlternative = onCallAlternative,
                modifier = Modifier.padding(padding),
            )
            state.unit == null -> Column(Modifier.padding(padding).padding(Spacing.l)) {
                EmptyState(stringResource(Res.string.lib_no_library))
            }
            else -> Column(
                modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                Header(state, viewModel)
                state.booked?.let { Booked(it, viewModel::dismissBooked) }
                Mine(state, viewModel)
                Picker(state, viewModel)
                SeatMap(state, viewModel)
                Reserve(state, viewModel, onLogin, onOpenProfile)
                Text(
                    stringResource(Res.string.lib_checkin_rule),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun Header(state: LibraryUiState, viewModel: LibraryViewModel) {
    if (state.libraries.size > 1) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            state.libraries.forEach { u ->
                FilterChip(selected = u.id == state.unit?.id, onClick = { viewModel.selectUnit(u) }, label = { Text(u.name) })
            }
        }
    }
    state.unit?.let { Text(it.name, style = MaterialTheme.typography.titleLarge) }
    state.unit?.address?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
    state.occupancy?.let {
        StatusBadge(stringResource(Res.string.lib_occupancy, it.occupiedDesks, it.totalDesks), StatusTone.INFO)
    }
}

@Composable
private fun whenText(r: LibraryReservationDto): String? {
    val start = runCatching { Instant.parse(r.startsAt) }.getOrNull() ?: return null
    val end = runCatching { Instant.parse(r.endsAt) }.getOrNull() ?: return null
    return stringResource(Res.string.lib_when, dayLabel(KestelTime.date(start)), KestelTime.hhmm(start), KestelTime.hhmm(end))
}

/** "Girişte karekodunuzu okutun" with the exact times, so nobody loses the seat by surprise (K-069). */
@Composable
private fun CheckInHint(phase: CheckInPhase) {
    when (phase) {
        is CheckInPhase.Upcoming -> InfoBanner(
            title = stringResource(Res.string.lib_checkin_upcoming, KestelTime.hhmm(phase.opensAt)),
            tone = StatusTone.INFO,
        )
        is CheckInPhase.Open -> InfoBanner(
            title = stringResource(Res.string.lib_checkin_open),
            body = stringResource(Res.string.lib_checkin_open_until, KestelTime.hhmm(phase.closesAt)),
            tone = StatusTone.WARNING,
        )
        CheckInPhase.Missed -> InfoBanner(
            title = stringResource(Res.string.lib_checkin_missed),
            tone = StatusTone.ERROR,
        )
        is CheckInPhase.Done -> phase.at?.let {
            Text(stringResource(Res.string.lib_checkin_done_at, KestelTime.hhmm(it)), style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun Booked(r: LibraryReservationDto, onDismiss: () -> Unit) {
    InfoBanner(
        title = stringResource(Res.string.lib_booked, r.resource.name),
        body = whenText(r),
        tone = StatusTone.SUCCESS,
        actionLabel = stringResource(Res.string.lib_ok),
        onAction = onDismiss,
    )
}

@Composable
private fun Mine(state: LibraryUiState, viewModel: LibraryViewModel) {
    val active = state.mine.filter { ReservationStatus.from(it.status).isActive }
    if (active.isEmpty()) return
    SectionHeader(stringResource(Res.string.lib_mine))
    active.forEach { r ->
        val status = ReservationStatus.from(r.status)
        val started = state.now?.let { now -> runCatching { Instant.parse(r.startsAt) }.getOrNull()?.let { now >= it } } == true
        ElevatedCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                StatusBadge(
                    stringResource(if (status == ReservationStatus.CHECKED_IN) Res.string.lib_status_checked_in else Res.string.lib_status_booked),
                    if (status == ReservationStatus.CHECKED_IN) StatusTone.SUCCESS else StatusTone.INFO,
                )
                Text(listOfNotNull(r.resource.name, r.resource.zone).joinToString(" · "), style = MaterialTheme.typography.titleMedium)
                whenText(r)?.let { Text(it, style = MaterialTheme.typography.bodyLarge) }
                state.checkInPhase(r)?.let { CheckInHint(it) }
                if (status == ReservationStatus.BOOKED) {
                    AppointmentCodeCard(r.code)
                    AppointmentQr(r.qrPayload)
                }
                SecondaryButton(
                    text = stringResource(if (started) Res.string.lib_leave else Res.string.lib_cancel),
                    onClick = { viewModel.release(r.id) },
                    enabled = state.releasingId == null,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

@Composable
private fun Picker(state: LibraryUiState, viewModel: LibraryViewModel) {
    SectionHeader(stringResource(Res.string.lib_day))
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        state.days.forEach { d ->
            FilterChip(
                selected = d == state.date,
                onClick = { viewModel.selectDate(d) },
                label = { Text(dayLabel(d)) },
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
            )
        }
    }
    SectionHeader(stringResource(Res.string.lib_start))
    if (state.startOptions.isEmpty()) EmptyState(stringResource(Res.string.lib_no_times))
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        state.startOptions.forEach { m ->
            FilterChip(
                selected = m == state.startMinute,
                onClick = { viewModel.selectStart(m) },
                label = { Text(LibraryTimes.label(m)) },
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
            )
        }
    }
    if (state.durationOptions.isNotEmpty()) {
        SectionHeader(stringResource(Res.string.lib_duration))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            state.durationOptions.forEach { d ->
                FilterChip(
                    selected = d == state.durationMinutes,
                    onClick = { viewModel.selectDuration(d) },
                    label = { Text(stringResource(Res.string.lib_duration_hours, d / 60)) },
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                )
            }
        }
    }
}

/**
 * Seat map (CLAUDE.md §6.3.1): desks at their layout positions (0–1000 on both axes). Each tile is
 * a 48dp button read out as "Masa 12, boş"; free/taken differ by icon text, not only colour.
 */
@Composable
private fun SeatMap(state: LibraryUiState, viewModel: LibraryViewModel) {
    val resources = state.resources ?: return if (state.isLoadingMap) LoadingState() else Unit
    state.mapError?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR); return }
    SectionHeader(stringResource(Res.string.lib_map_title))
    Text(stringResource(Res.string.lib_free_count, state.freeCount, resources.size), style = MaterialTheme.typography.bodyLarge)

    // "Bana en uygun masa": the server picks; optional power socket.
    FilterChip(
        selected = state.selectedId == null,
        onClick = { viewModel.select(null) },
        label = { Text(stringResource(Res.string.lib_best_desk)) },
        modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
    )
    if (state.selectedId == null) {
        Row(
            modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.minTouchTarget)
                .toggleable(value = state.needsPower, role = Role.Switch, onValueChange = viewModel::setNeedsPower),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(stringResource(Res.string.lib_power), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            Switch(checked = state.needsPower, onCheckedChange = null)
        }
    }

    val placed = resources.filter { it.layoutX != null && it.layoutY != null }
    if (placed.isNotEmpty()) {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(1f)
                .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), MaterialTheme.shapes.medium),
        ) {
            val tile = Sizes.minTouchTarget
            placed.forEach { r ->
                val x = (maxWidth - tile) * (r.layoutX!!.coerceIn(0, 1000) / 1000f)
                val y = (maxHeight - tile) * (r.layoutY!!.coerceIn(0, 1000) / 1000f)
                Seat(r, selected = r.id == state.selectedId, onClick = { viewModel.select(r.id) }, modifier = Modifier.offset(x, y))
            }
        }
    }
    val unplaced = resources.filter { it.layoutX == null || it.layoutY == null }
    if (unplaced.isNotEmpty()) {
        if (placed.isNotEmpty()) Text(stringResource(Res.string.lib_unplaced), style = MaterialTheme.typography.titleSmall)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            unplaced.forEach { r -> Seat(r, selected = r.id == state.selectedId, onClick = { viewModel.select(r.id) }, wide = true) }
        }
    }
}

@Composable
private fun Seat(r: AvailableResourceDto, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier, wide: Boolean = false) {
    val tone = when {
        selected -> StatusTone.INFO
        r.free -> StatusTone.SUCCESS
        else -> StatusTone.NEUTRAL
    }
    val colors = tone.colors()
    val stateText = stringResource(
        when {
            selected -> Res.string.lib_seat_selected
            r.free -> Res.string.lib_seat_free
            else -> Res.string.lib_seat_taken
        },
    )
    val label = r.name + ", " + stateText
    val takenMark = stringResource(Res.string.lib_taken_mark)
    Box(
        modifier = modifier
            .then(if (wide) Modifier.heightIn(min = Sizes.minTouchTarget) else Modifier.size(Sizes.minTouchTarget))
            .background(colors.container, MaterialTheme.shapes.small)
            .then(if (selected) Modifier.border(2.dp, colors.onContainer, MaterialTheme.shapes.small) else Modifier)
            .clickable(enabled = r.free, role = Role.RadioButton, onClick = onClick)
            .semantics(mergeDescendants = true) {
                contentDescription = label
                this.selected = selected
            }
            .padding(horizontal = Spacing.xs),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = if (wide) label else r.name.filter { it.isDigit() }.ifEmpty { r.name.take(3) } + if (r.free) "" else takenMark,
            style = MaterialTheme.typography.labelSmall,
            color = colors.onContainer,
            textAlign = TextAlign.Center,
            maxLines = if (wide) 2 else 1,
        )
    }
}

@Composable
private fun Reserve(state: LibraryUiState, viewModel: LibraryViewModel, onLogin: () -> Unit, onOpenProfile: () -> Unit) {
    if (state.startMinute == null || state.resources == null) return
    state.problem?.let { p ->
        val text = when (p) {
            LibraryProblem.TAKEN -> stringResource(Res.string.lib_problem_taken)
            LibraryProblem.NO_FREE -> stringResource(Res.string.lib_problem_no_free)
            LibraryProblem.DAILY_LIMIT -> stringResource(Res.string.lib_problem_daily)
            LibraryProblem.OVERLAP -> stringResource(Res.string.lib_problem_overlap)
            LibraryProblem.BLOCKED -> stringResource(Res.string.lib_problem_blocked)
            LibraryProblem.NOT_OPEN -> stringResource(Res.string.lib_problem_not_open)
            LibraryProblem.WINDOW -> stringResource(Res.string.lib_problem_window)
            LibraryProblem.LOGIN -> stringResource(Res.string.lib_problem_login)
            LibraryProblem.KVKK -> stringResource(Res.string.lib_problem_kvkk)
            LibraryProblem.OTHER -> state.problemError?.let { apiErrorMessage(it) }.orEmpty()
        }
        InfoBanner(title = text, tone = if (p == LibraryProblem.TAKEN) StatusTone.WARNING else StatusTone.ERROR)
        when (p) {
            LibraryProblem.LOGIN -> SecondaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
            LibraryProblem.KVKK -> SecondaryButton(stringResource(Res.string.booking_go_profile), onOpenProfile, Modifier.fillMaxWidth())
            else -> Unit
        }
    }
    PrimaryButton(
        text = stringResource(Res.string.lib_reserve),
        onClick = viewModel::reserve,
        enabled = !state.isReserving && (state.selectedId != null || state.freeCount > 0),
        modifier = Modifier.fillMaxWidth(),
    )
    if (state.isReserving) LoadingState()
}
