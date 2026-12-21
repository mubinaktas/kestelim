package app.kestelim.feature.appointment

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Card
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.time.KestelTime
import app.kestelim.data.appointment.AppointmentDto
import app.kestelim.data.appointment.ServiceDto
import app.kestelim.data.appointment.UnitDto
import app.kestelim.resources.Res
import app.kestelim.resources.booking_choose_day
import app.kestelim.resources.booking_choose_service
import app.kestelim.resources.booking_choose_time
import app.kestelim.resources.booking_choose_unit
import app.kestelim.resources.booking_code
import app.kestelim.resources.booking_code_cd
import app.kestelim.resources.booking_confirm
import app.kestelim.resources.booking_day_closed
import app.kestelim.resources.booking_day_full
import app.kestelim.resources.booking_day_open
import app.kestelim.resources.booking_documents
import app.kestelim.resources.booking_done_title
import app.kestelim.resources.booking_duration
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.booking_go_mine
import app.kestelim.resources.booking_go_profile
import app.kestelim.resources.booking_no_days
import app.kestelim.resources.booking_no_services
import app.kestelim.resources.booking_no_units
import app.kestelim.resources.booking_note_label
import app.kestelim.resources.booking_problem_blocked
import app.kestelim.resources.booking_problem_kvkk
import app.kestelim.resources.booking_problem_limit
import app.kestelim.resources.booking_problem_login
import app.kestelim.resources.booking_problem_slot_taken
import app.kestelim.resources.booking_summary
import app.kestelim.resources.booking_time_full
import app.kestelim.resources.booking_title
import app.kestelim.resources.booking_when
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
import app.kestelim.ui.components.dayLabel
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/** Appointment booking flow (CLAUDE.md §6.3). Browsing is public; the last step needs login. */
@Composable
fun BookingScreen(
    viewModel: BookingViewModel,
    onExit: () -> Unit,
    onLogin: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenMine: () -> Unit,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(
        title = stringResource(Res.string.booking_title),
        onBack = { if (!viewModel.back()) onExit() },
    ) { padding ->
        val modifier = Modifier.fillMaxSize().padding(padding)
        when {
            state.isLoading -> LoadingState(modifier)
            state.loadError != null -> ErrorState(
                message = apiErrorMessage(state.loadError!!),
                onRetry = viewModel::retry,
                onCallAlternative = onCallAlternative,
                modifier = modifier,
                fullScreen = true,
            )
            else -> LazyColumn(
                modifier = modifier,
                contentPadding = PaddingValues(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                when (state.step) {
                    BookingStep.UNIT -> {
                        item { SectionHeader(stringResource(Res.string.booking_choose_unit)) }
                        if (state.units.isEmpty()) item { EmptyState(stringResource(Res.string.booking_no_units)) }
                        items(state.units, key = { it.id }) { UnitRow(it, onClick = { viewModel.selectUnit(it) }) }
                    }
                    BookingStep.SERVICE -> {
                        item { SectionHeader(stringResource(Res.string.booking_choose_service)) }
                        if (state.services.isEmpty()) item { EmptyState(stringResource(Res.string.booking_no_services)) }
                        items(state.services, key = { it.id }) { ServiceRow(it, onClick = { viewModel.selectService(it) }) }
                    }
                    BookingStep.DAY -> {
                        state.service?.let { item { Documents(it.requiredDocuments) } }
                        item { SectionHeader(stringResource(Res.string.booking_choose_day)) }
                        if (state.days.none { it.status == DayStatus.OPEN }) {
                            item { EmptyState(stringResource(Res.string.booking_no_days)) }
                        }
                        items(state.days, key = { it.date.toString() }) { day ->
                            DayRow(day, onClick = { viewModel.selectDay(day.date) })
                        }
                    }
                    BookingStep.TIME -> {
                        state.problem?.let { item { Problem(it, state, onLogin, onOpenProfile) } }
                        item { SectionHeader(stringResource(Res.string.booking_choose_time)) }
                        state.date?.let { item { Text(dayLabel(it), style = MaterialTheme.typography.titleMedium) } }
                        item { TimeGrid(state, onPick = viewModel::selectSlot) }
                    }
                    BookingStep.CONFIRM -> {
                        item { Summary(state) }
                        state.service?.let { item { Documents(it.requiredDocuments) } }
                        item {
                            OutlinedTextField(
                                value = state.note,
                                onValueChange = viewModel::onNoteChange,
                                label = { Text(stringResource(Res.string.booking_note_label)) },
                                modifier = Modifier.fillMaxWidth(),
                                minLines = 2,
                            )
                        }
                        state.problem?.let { item { Problem(it, state, onLogin, onOpenProfile) } }
                        item {
                            PrimaryButton(
                                text = stringResource(Res.string.booking_confirm),
                                onClick = viewModel::confirm,
                                enabled = !state.isBooking,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                        if (state.isBooking) item { LoadingState() }
                    }
                    BookingStep.DONE -> state.booked?.let { booked ->
                        item { Done(booked, onOpenMine) }
                    }
                }
            }
        }
    }
}

@Composable
private fun UnitRow(unit: UnitDto, onClick: () -> Unit) {
    ChoiceCard(title = unit.name, subtitle = unit.address ?: unit.description, onClick = onClick)
}

@Composable
private fun ServiceRow(service: ServiceDto, onClick: () -> Unit) {
    ChoiceCard(
        title = service.name,
        subtitle = listOfNotNull(service.description, stringResource(Res.string.booking_duration, service.durationMinutes))
            .joinToString("\n"),
        onClick = onClick,
    )
}

@Composable
private fun ChoiceCard(title: String, subtitle: String?, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight)) {
        Row(modifier = Modifier.padding(Spacing.l), verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(title, style = MaterialTheme.typography.titleMedium)
                subtitle?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null)
        }
    }
}

/** Avoids a wasted trip: what to bring, shown before choosing a day and again on the summary. */
@Composable
private fun Documents(documents: List<String>) {
    if (documents.isEmpty()) return
    InfoBanner(
        title = stringResource(Res.string.booking_documents),
        body = documents.joinToString("\n") { "• $it" },
        tone = StatusTone.INFO,
    )
}

@Composable
private fun DayRow(day: BookingDay, onClick: () -> Unit) {
    val (label, tone) = when (day.status) {
        DayStatus.OPEN -> stringResource(Res.string.booking_day_open) to StatusTone.SUCCESS
        DayStatus.FULL -> stringResource(Res.string.booking_day_full) to StatusTone.WARNING
        DayStatus.CLOSED -> stringResource(Res.string.booking_day_closed) to StatusTone.NEUTRAL
    }
    OutlinedButton(
        onClick = onClick,
        enabled = day.status == DayStatus.OPEN,
        modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight),
    ) {
        Text(dayLabel(day.date), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        StatusBadge(label, tone)
    }
}

@Composable
private fun TimeGrid(state: BookingUiState, onPick: (Slot) -> Unit) {
    val now = state.now ?: return
    val fullLabel = stringResource(Res.string.booking_time_full)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        state.daySlots.forEach { slot ->
            val time = KestelTime.hhmm(slot.startsAt)
            val bookable = slot.isBookableAt(now)
            val label = if (bookable) time else "$time · $fullLabel"
            OutlinedButton(
                onClick = { onPick(slot) },
                enabled = bookable,
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget).semantics { contentDescription = label },
            ) { Text(label, style = MaterialTheme.typography.labelLarge) }
        }
    }
}

@Composable
private fun Summary(state: BookingUiState) {
    val slot = state.slot ?: return
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            SectionHeader(stringResource(Res.string.booking_summary))
            state.unit?.let { Text(it.name, style = MaterialTheme.typography.titleMedium) }
            state.service?.let { Text(it.name, style = MaterialTheme.typography.bodyLarge) }
            Text(
                stringResource(Res.string.booking_when, dayLabel(KestelTime.date(slot.startsAt)), KestelTime.hhmm(slot.startsAt)),
                style = MaterialTheme.typography.bodyLarge,
            )
            state.unit?.address?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
        }
    }
}

@Composable
private fun Problem(problem: BookingProblem, state: BookingUiState, onLogin: () -> Unit, onOpenProfile: () -> Unit) {
    val text = when (problem) {
        BookingProblem.SLOT_TAKEN -> stringResource(Res.string.booking_problem_slot_taken)
        BookingProblem.LIMIT -> stringResource(Res.string.booking_problem_limit)
        BookingProblem.BLOCKED -> stringResource(Res.string.booking_problem_blocked)
        BookingProblem.KVKK -> stringResource(Res.string.booking_problem_kvkk)
        BookingProblem.LOGIN -> stringResource(Res.string.booking_problem_login)
        BookingProblem.OTHER -> state.problemError?.let { apiErrorMessage(it) } ?: ""
    }
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        InfoBanner(title = text, tone = if (problem == BookingProblem.SLOT_TAKEN) StatusTone.WARNING else StatusTone.ERROR)
        when (problem) {
            BookingProblem.LOGIN -> PrimaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
            BookingProblem.KVKK -> PrimaryButton(stringResource(Res.string.booking_go_profile), onOpenProfile, Modifier.fillMaxWidth())
            else -> Unit
        }
    }
}

@Composable
private fun Done(booked: AppointmentDto, onOpenMine: () -> Unit) {
    val startsAt = runCatching { kotlin.time.Instant.parse(booked.startsAt) }.getOrNull()
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        InfoBanner(title = stringResource(Res.string.booking_done_title), tone = StatusTone.SUCCESS)
        AppointmentCodeCard(booked.code)
        AppointmentQr(booked.qrPayload)
        Text(booked.unit.name, style = MaterialTheme.typography.titleMedium)
        Text(booked.service.name, style = MaterialTheme.typography.bodyLarge)
        startsAt?.let {
            Text(
                stringResource(Res.string.booking_when, dayLabel(KestelTime.date(it)), KestelTime.hhmm(it)),
                style = MaterialTheme.typography.bodyLarge,
            )
        }
        booked.unit.address?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
        SecondaryButton(text = stringResource(Res.string.booking_go_mine), onClick = onOpenMine, modifier = Modifier.fillMaxWidth())
    }
}

/** The short code the desk asks for; large and read out character by character. */
@Composable
fun AppointmentCodeCard(code: String, modifier: Modifier = Modifier) {
    val spoken = stringResource(Res.string.booking_code_cd, code.toList().joinToString(" "))
    ElevatedCard(modifier = modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(Spacing.l).semantics(mergeDescendants = true) { contentDescription = spoken },
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(Spacing.xs),
        ) {
            Icon(Icons.Filled.CheckCircle, contentDescription = null, modifier = Modifier.size(Sizes.iconLarge))
            Text(stringResource(Res.string.booking_code), style = MaterialTheme.typography.titleSmall)
            Text(code, style = MaterialTheme.typography.displaySmall)
        }
    }
}
