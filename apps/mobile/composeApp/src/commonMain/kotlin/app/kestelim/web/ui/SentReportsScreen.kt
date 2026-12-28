package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.remote.ApiResult
import app.kestelim.feature.complaint.ComplaintStatus
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.request.ReportSender
import app.kestelim.web.source.SentReport
import app.kestelim.web.source.SentReports
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate
import org.jetbrains.compose.resources.stringResource

/** "Başvurularım" (K-256): follows what the user wrote to the municipality; of a mail the phone knows only that it was handed over, of one sent straight to the panel also its standing (K-279). */
@Composable
internal fun SentReportsScreen(reports: SentReports, today: LocalDate, modifier: Modifier = Modifier, onNew: () -> Unit = {}, sender: ReportSender? = null) {
    val items by reports.items.collectAsStateWithLifecycle()
    // Those sent straight to the municipality: the newest first, one after the other; without a connection the last answer stays.
    LaunchedEffect(sender) {
        if (sender != null) reports.items.value.filter { it.direct && it.status != "CLOSED" }.take(20).forEach { r -> (sender.standing(r.key) as? ApiResult.Success)?.let { reports.hear(r.id, it.value) } }
    }
    var removing by rememberSaveable { mutableStateOf<Int?>(null) }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_sent_title)) }
        if (items.isEmpty()) {
            padded("empty") {
                WebCard(onClick = null) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.l)) {
                        IconBadge(WebIcons.RequestIcon, size = 52.dp)
                        Text(stringResource(Res.string.web_sent_empty), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                    }
                }
            }
        }
        items.forEach { r -> padded("r${r.id}") { ReportCard(r, today, onDone = { reports.setDone(r.id, it) }, onRemove = { removing = r.id }) } }
        padded("new") { NavyButton(stringResource(Res.string.web_sent_new), onClick = onNew, icon = WebIcons.Edit) }
        padded("note") {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                Icon(WebIcons.Shield, null, tint = KestelWebColors.Teal)
                Text(stringResource(if (sender == null) Res.string.web_sent_note else Res.string.web_sent_note_direct, SentReports.ANSWER_DAYS.toString()), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
            }
        }
    }
    removing?.let { id ->
        AlertDialog(
            onDismissRequest = { removing = null },
            title = { Text(stringResource(Res.string.web_sent_remove_ask)) },
            text = { Text(stringResource(Res.string.web_sent_remove_body)) },
            confirmButton = { TextButton(onClick = { reports.remove(id); removing = null }) { Text(stringResource(Res.string.web_sent_remove)) } },
            dismissButton = { TextButton(onClick = { removing = null }) { Text(stringResource(Res.string.web_sent_keep)) } },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ReportCard(r: SentReport, today: LocalDate, onDone: (Boolean) -> Unit, onRemove: () -> Unit) {
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    val kit = rememberReportFiles()
    val scope = rememberCoroutineScope()
    val day = KestelTime.ddmmyyyy(r.day)
    val waiting = r.daysWaiting(today)
    val late = !r.done && waiting > SentReports.ANSWER_DAYS
    // A browser may have nothing that opens a mail: the message is then shown, to be copied.
    var written by remember(r.id) { mutableStateOf(false) }
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(r.topic, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                if (r.direct) Text("${stringResource(Res.string.web_report_number)}: ${r.trackingNo}", style = MaterialTheme.typography.labelLarge, color = KestelWebColors.Main)
                Text("${r.neighbourhood} · $day", style = MaterialTheme.typography.bodyMedium, color = Grey)
            }
            Row(
                Modifier.background(if (r.done) Color(0xFFDDF1EC) else if (late) Color(0xFFFDECEC) else KestelWebColors.Tint, RoundedCornerShape(10.dp)).padding(horizontal = 12.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s),
            ) {
                val ink = if (r.done) Color(0xFF0B5C50) else if (late) Color(0xFFA31515) else KestelWebColors.Main
                Icon(if (r.done) WebIcons.Check else WebIcons.Calendar, null, tint = ink, modifier = Modifier.size(20.dp))
                Text(
                    when {
                        r.direct -> ComplaintStatus.from(r.status)?.let { stringResource(it.label) } ?: r.status
                        r.done -> stringResource(Res.string.web_sent_done)
                        waiting == 0 -> stringResource(Res.string.web_sent_today)
                        else -> stringResource(Res.string.web_sent_waiting, waiting.toString())
                    },
                    style = MaterialTheme.typography.labelLarge, color = ink,
                )
            }
            Text(r.text, style = MaterialTheme.typography.bodyLarge)
            if (r.where.isNotEmpty()) Text(r.where, style = MaterialTheme.typography.bodyMedium, color = Grey)
            r.answers.forEach { answer ->
                Column(Modifier.fillMaxWidth().background(KestelWebColors.Tint, RoundedCornerShape(12.dp)).padding(14.dp), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    Text(stringResource(Res.string.web_sent_answer), style = MaterialTheme.typography.labelLarge, color = KestelWebColors.Navy)
                    Text(answer, style = MaterialTheme.typography.bodyLarge)
                }
            }
            if (!r.done && !r.direct) {
                NavyButton(
                    stringResource(Res.string.web_sent_ask), icon = WebIcons.Mail,
                    onClick = { scope.launch { written = kit.mail(KestelContact.EMAIL, r.subject, r.reminder(day), emptyList()).let { it == SendResult.WRITTEN || it == SendResult.FAILED } } },
                )
                if (written) WrittenMail(r.subject, r.reminder(day), hasFiles = false)
                NavyButton(stringResource(Res.string.web_call) + ": " + KestelContact.PHONE, onClick = { runCatching { uri.openUri(ExternalLinks.tel(KestelContact.PHONE)) } }, icon = WebIcons.Call, container = Color(0xFF0B6B5C), oneLine = true)
            }
            val at = r.spot.split(',').mapNotNull { it.toDoubleOrNull() }
            if (at.size == 2) MapButton(MapLink.point(at[0], at[1], r.topic))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                if (!r.direct) TextButton(onClick = { onDone(!r.done) }) { Text(stringResource(if (r.done) Res.string.web_sent_reopen else Res.string.web_sent_mark_done)) }
                TextButton(onClick = onRemove) { Text(stringResource(Res.string.web_sent_remove), color = Color(0xFFA31515)) }
            }
        }
    }
}
