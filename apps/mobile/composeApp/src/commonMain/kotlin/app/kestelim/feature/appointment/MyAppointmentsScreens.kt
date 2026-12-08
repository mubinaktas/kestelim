package app.kestelim.feature.appointment

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import app.kestelim.core.calendar.rememberCalendarLauncher
import app.kestelim.resources.appt_calendar_add
import app.kestelim.resources.appt_calendar_code
import app.kestelim.resources.appt_calendar_failed
import app.kestelim.resources.appt_calendar_title
import kotlinx.coroutines.launch
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.resources.Res
import app.kestelim.resources.action_cancel
import app.kestelim.resources.appt_call_unit
import app.kestelim.resources.appt_cancel
import app.kestelim.resources.appt_cancel_confirm
import app.kestelim.resources.appt_cancel_dialog_body
import app.kestelim.resources.appt_cancel_dialog_title
import app.kestelim.resources.appt_cancel_not_active
import app.kestelim.resources.appt_cancel_too_late
import app.kestelim.resources.appt_cancel_until
import app.kestelim.resources.appt_cancelled
import app.kestelim.resources.appt_detail_title
import app.kestelim.resources.appt_login_to_see
import app.kestelim.resources.appt_mine_title
import app.kestelim.resources.appt_none_past
import app.kestelim.resources.appt_none_upcoming
import app.kestelim.resources.appt_note
import app.kestelim.resources.appt_tab_past
import app.kestelim.resources.appt_tab_upcoming
import app.kestelim.resources.booking_documents
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.booking_when
import app.kestelim.resources.pharmacy_directions
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.dayLabel
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

@Composable
private fun whenText(startsAt: Instant): String =
    stringResource(Res.string.booking_when, dayLabel(KestelTime.date(startsAt)), KestelTime.hhmm(startsAt))

/** "Randevularım" inside the Randevu tab: upcoming / past, each opens the detail. */
@Composable
fun MyAppointmentsSection(viewModel: MyAppointmentsViewModel, onOpen: (String) -> Unit, onLogin: () -> Unit) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    SectionHeader(stringResource(Res.string.appt_mine_title))
    if (!state.loggedIn) {
        Text(stringResource(Res.string.appt_login_to_see), style = MaterialTheme.typography.bodyLarge)
        SecondaryButton(text = stringResource(Res.string.booking_go_login), onClick = onLogin, modifier = Modifier.fillMaxWidth())
        return
    }
    val labels = listOf(stringResource(Res.string.appt_tab_upcoming), stringResource(Res.string.appt_tab_past))
    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
        labels.forEachIndexed { index, label ->
            SegmentedButton(
                selected = state.showPast == (index == 1),
                onClick = { viewModel.showPast(index == 1) },
                shape = SegmentedButtonDefaults.itemShape(index, labels.size),
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
            ) { Text(label) }
        }
    }
    val items = state.items
    when {
        items != null -> {
            if (items.isEmpty()) {
                EmptyState(stringResource(if (state.showPast) Res.string.appt_none_past else Res.string.appt_none_upcoming))
            }
            items.forEach { a -> AppointmentRow(a, onClick = { onOpen(a.id) }) }
        }
        state.isLoading -> LoadingState(Modifier.heightIn(max = Sizes.buttonHeight * 2))
        else -> state.error?.let { ErrorState(message = apiErrorMessage(it), onRetry = viewModel::refresh) }
    }
}

@Composable
private fun AppointmentRow(a: Appointment, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            a.status?.let { StatusBadge(stringResource(it.label), it.tone) }
            Text(a.serviceName, style = MaterialTheme.typography.titleMedium)
            Text(a.unitName, style = MaterialTheme.typography.bodyMedium)
            Text(whenText(a.startsAt), style = MaterialTheme.typography.bodyLarge)
        }
    }
}

/** Appointment card (CLAUDE.md §6.3): code, place, documents, directions, call, cancel. */
@Composable
fun AppointmentDetailScreen(
    viewModel: AppointmentDetailViewModel,
    onBack: () -> Unit,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.appt_detail_title), onBack = onBack) { padding ->
        val a = state.appointment
        val now = state.now
        when {
            a != null && now != null -> Column(
                modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                if (state.cancelled) InfoBanner(title = stringResource(Res.string.appt_cancelled), tone = StatusTone.SUCCESS)
                state.cancelProblem?.let { problem ->
                    InfoBanner(
                        title = when (problem) {
                            CancelProblem.TOO_LATE -> stringResource(Res.string.appt_cancel_too_late)
                            CancelProblem.NOT_ACTIVE -> stringResource(Res.string.appt_cancel_not_active)
                            CancelProblem.OTHER -> state.cancelError?.let { apiErrorMessage(it) }.orEmpty()
                        },
                        tone = StatusTone.ERROR,
                    )
                }
                a.status?.let { StatusBadge(stringResource(it.label), it.tone) }
                if (a.status == AppointmentStatus.BOOKED) {
                    AppointmentCodeCard(a.code)
                    AppointmentQr(a.qrPayload)
                    AddToCalendar(a)
                }
                Text(a.serviceName, style = MaterialTheme.typography.headlineSmall)
                Text(whenText(a.startsAt), style = MaterialTheme.typography.titleMedium)
                Text(a.unitName, style = MaterialTheme.typography.bodyLarge)
                a.unitAddress?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    if (a.lat != null && a.lng != null) {
                        SecondaryButton(
                            text = stringResource(Res.string.pharmacy_directions),
                            icon = Icons.Filled.LocationOn,
                            onClick = { runCatching { uriHandler.openUri(ExternalLinks.directions(a.lat, a.lng, a.unitName)) } },
                        )
                    }
                    a.unitPhone?.let { phone ->
                        SecondaryButton(
                            text = stringResource(Res.string.appt_call_unit),
                            icon = Icons.Filled.Call,
                            onClick = { runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } },
                        )
                    }
                }
                if (a.requiredDocuments.isNotEmpty() && a.status == AppointmentStatus.BOOKED) {
                    InfoBanner(
                        title = stringResource(Res.string.booking_documents),
                        body = a.requiredDocuments.joinToString("\n") { "• $it" },
                        tone = StatusTone.INFO,
                    )
                }
                a.note?.let { Text(stringResource(Res.string.appt_note, it), style = MaterialTheme.typography.bodyMedium) }
                if (a.canCancelAt(now)) {
                    a.changeableUntil?.let {
                        Text(
                            stringResource(Res.string.appt_cancel_until, relativeDateTime(it, now)),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    OutlinedButton(
                        onClick = viewModel::askCancel,
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                        modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight),
                    ) { Text(stringResource(Res.string.appt_cancel), style = MaterialTheme.typography.labelLarge) }
                }
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let {
                ErrorState(message = apiErrorMessage(it), onRetry = viewModel::load, onCallAlternative = onCallAlternative, modifier = Modifier.padding(padding))
            }
        }
    }
    if (state.confirmCancel) {
        AlertDialog(
            onDismissRequest = viewModel::dismissCancel,
            title = { Text(stringResource(Res.string.appt_cancel_dialog_title)) },
            text = { Text(stringResource(Res.string.appt_cancel_dialog_body)) },
            confirmButton = {
                TextButton(
                    onClick = viewModel::confirmCancel,
                    enabled = !state.isCancelling,
                    colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                ) { Text(stringResource(Res.string.appt_cancel_confirm)) }
            },
            dismissButton = {
                TextButton(onClick = viewModel::dismissCancel, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                    Text(stringResource(Res.string.action_cancel))
                }
            },
        )
    }
}

/** "Takvime ekle" (CLAUDE.md §6.3): the system calendar's own screen, filled in (K-066). */
@Composable
private fun AddToCalendar(a: Appointment) {
    val launcher = rememberCalendarLauncher()
    val scope = rememberCoroutineScope()
    var failed by remember { mutableStateOf(false) }
    val title = stringResource(Res.string.appt_calendar_title, a.serviceName)
    val codeLine = stringResource(Res.string.appt_calendar_code, a.code)
    val documents = stringResource(Res.string.booking_documents)
    SecondaryButton(
        text = stringResource(Res.string.appt_calendar_add),
        icon = Icons.Filled.DateRange,
        onClick = { scope.launch { failed = !launcher.add(a.toCalendarEvent(title, codeLine, documents)) } },
        modifier = Modifier.fillMaxWidth(),
    )
    if (failed) InfoBanner(title = stringResource(Res.string.appt_calendar_failed), tone = StatusTone.WARNING)
}
