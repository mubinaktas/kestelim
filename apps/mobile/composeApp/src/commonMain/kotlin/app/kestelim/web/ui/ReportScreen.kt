package app.kestelim.web.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.backhandler.BackHandler
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.viewModelScope
import app.kestelim.core.ExternalLinks
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.request.Attachment
import app.kestelim.web.request.Report
import app.kestelim.web.request.ReportSender
import app.kestelim.web.request.ReportStanding
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.MapPoint
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.ReportDraft
import coil3.compose.AsyncImage
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/** Holds the chosen files while the camera turns the phone; nothing is written to the app's storage. */
class ReportViewModel(private val scope: CoroutineScope? = null) : ViewModel() {
    val files = mutableStateListOf<ReportFile>()
    var note by mutableStateOf<StringResource?>(null)
        private set
    var sent by mutableStateOf<SendResult?>(null)
        private set
    private var job: Job? = null
    private var kit: ReportFiles? = null

    val bytes: Long get() = files.sumOf { it.bytes }

    fun add(kit: ReportFiles, choose: suspend ReportFiles.() -> PickedFiles) {
        if (job?.isActive == true) return
        this.kit = kit
        job = (scope ?: viewModelScope).launch {
            note = null
            when (val picked = kit.choose()) {
                PickedFiles.None -> Unit
                PickedFiles.Denied -> note = Res.string.web_report_denied
                PickedFiles.Unavailable -> note = Res.string.web_report_no_camera
                is PickedFiles.Some -> {
                    if (picked.failed > 0) note = Res.string.web_report_unread
                    picked.files.forEach { f ->
                        if (files.size < Report.MAX_FILES && bytes + f.bytes <= Report.MAX_BYTES) {
                            files += f
                        } else {
                            note = Res.string.web_report_too_big
                            kit.delete(listOf(f))
                        }
                    }
                }
            }
        }
    }

    fun remove(kit: ReportFiles, file: ReportFile) {
        files -= file
        note = null
        kit.delete(listOf(file))
    }

    /** Straight to the municipality (K-279): null while it is not being sent, else the part that has gone out. */
    var sending by mutableStateOf<Float?>(null)
        private set
    var arrived by mutableStateOf<ReportStanding?>(null)
        private set
    var refused by mutableStateOf<StringResource?>(null)
        private set

    /** One key for one message: pressing again after a lost connection never makes a second report. */
    private var attempt: Triple<Report, List<ReportFile>, String>? = null

    @OptIn(ExperimentalUuidApi::class)
    fun sendDirect(kit: ReportFiles, sender: ReportSender, report: Report, onArrived: (ReportStanding, String) -> Unit) {
        if (job?.isActive == true) return
        this.kit = kit
        val chosen = files.toList()
        val key = attempt?.takeIf { it.first == report && it.second == chosen }?.third ?: Uuid.random().toString()
        attempt = Triple(report, chosen, key)
        sending = 0f
        refused = null
        note = null
        job = (scope ?: viewModelScope).launch {
            try {
                val read = chosen.map { f -> kit.read(f)?.let { Attachment(it, f.isVideo) } }
                if (null in read) { note = Res.string.web_report_unread; return@launch }
                when (val answer = sender.send(report, key, read.filterNotNull()) { sending = it }) {
                    is ApiResult.Success -> {
                        arrived = answer.value
                        onArrived(answer.value, key)
                        kit.delete(chosen)
                        files.clear()
                        attempt = null
                    }
                    is ApiResult.Failure -> refused = when (answer.error.code) {
                        "COMPLAINT_RATE_LIMITED", "RATE_LIMITED" -> Res.string.web_report_too_many
                        "MEDIA_TOO_LARGE", "MEDIA_LIMIT_REACHED" -> Res.string.web_report_too_big
                        "MEDIA_TYPE_UNSUPPORTED" -> Res.string.web_report_bad_file
                        else -> if (answer.error.kind == ApiError.Kind.NETWORK) Res.string.web_report_no_net else Res.string.web_report_no_server
                    }
                }
            } finally {
                sending = null
            }
        }
    }

    /** "Yeni başvuru yaz" after one has arrived. */
    fun again() { arrived = null }

    /** [onSent] runs when the message was handed to an app that can send it. */
    fun send(kit: ReportFiles, report: Report, onSent: (Report) -> Unit = {}) {
        if (job?.isActive == true) return
        this.kit = kit
        job = (scope ?: viewModelScope).launch {
            sent = kit.mail(KestelContact.EMAIL, report.subject, report.body(files.count { !it.isVideo }, files.count { it.isVideo }), files.toList())
            if (sent != SendResult.WRITTEN && sent != SendResult.FAILED) onSent(report)
        }
    }

    override fun onCleared() {
        // The mail app may still be reading a file that was just handed over: the system clears those with the cache.
        if (sent == null) kit?.delete(files.toList())
    }
}

/**
 * "İstek ve Şikâyet" (K-247): the form is filled in here, photos and a short video are added, and the message opens ready in
 * the phone's own mail app, addressed to the municipality's published address. With a [sender] it goes straight into the
 * municipality's panel instead (K-279), and mail and WhatsApp stay as other ways.
 */
@OptIn(ExperimentalLayoutApi::class, ExperimentalComposeUiApi::class)
@Composable
fun ReportScreen(model: ReportViewModel, modifier: Modifier = Modifier, myPlace: String? = null, markedAt: String? = null, sentBefore: Int = 0, draft: ReportDraft? = null, onDraft: (ReportDraft) -> Unit = {}, onSent: (Report) -> Unit = {}, onList: () -> Unit = {}, onOfficial: () -> Unit = {}, sender: ReportSender? = null, onArrived: (Report, ReportStanding, String) -> Unit = { _, _, _ -> }) {
    val kit = rememberReportFiles()
    val uri = LocalUriHandler.current
    // What was begun last time and never sent (K-269); a spot just marked on the map counts for more than the old one.
    val begun = remember { draft }
    val markedHood = remember(markedAt) { markedAt?.let(::pointOf)?.let { CityMap.hoodAt(it)?.place?.name } }
    var resumed by rememberSaveable { mutableStateOf(begun != null) }
    var topic by rememberSaveable { mutableStateOf(begun?.topic.orEmpty()) }
    var place by rememberSaveable { mutableStateOf(markedHood ?: begun?.neighbourhood?.ifEmpty { null } ?: myPlace.orEmpty()) }
    var where by rememberSaveable { mutableStateOf(begun?.where.orEmpty()) }
    var text by rememberSaveable { mutableStateOf(begun?.text.orEmpty()) }
    var name by rememberSaveable { mutableStateOf("") }
    var phone by rememberSaveable { mutableStateOf("") }
    // Mistakes are named only after the first try to send.
    var tried by rememberSaveable { mutableStateOf(false) }
    // The spot marked on the map, as "latitude,longitude".
    var spot by rememberSaveable { mutableStateOf(markedAt?.takeIf { pointOf(it) != null } ?: begun?.spot.orEmpty()) }
    var marking by rememberSaveable { mutableStateOf(false) }
    val report = Report(topic, place, where, text, name, phone, spot)
    val missing = if (tried) report.missing else emptyList()
    val list = rememberScreenListState()
    val topics = stringArrayResource(Res.array.web_report_topics)
    // The words that go to the municipality are Turkish in either language.
    val turkish = REPORT_TOPICS

    val current = ReportDraft(topic, place, where, text, spot)
    KeepDraft(current, onDraft)

    var step by rememberSaveable { mutableIntStateOf(0) }
    var agreed by rememberSaveable { mutableStateOf(false) }
    val focus = LocalFocusManager.current
    val shell = LocalWebActions.current
    fun go(to: Int) {
        focus.clearFocus()
        tried = false
        step = to
        // Asked for, not forced: measuring at once, before the new step is composed, never came to an end.
        list.requestScrollToItem(0)
    }
    // The way back leads through the form first, then out of it.
    val actions = remember(shell, step) { if (step == 0) shell else WebActions(back = { go(step - 1) }, open = shell.open, map = shell.map) }
    BackHandler(step > 0 && model.arrived == null) { go(step - 1) }

    fun check(then: () -> Unit) { tried = true; if (report.missing.isEmpty() && agreed) then() }
    fun clear() { step = 0; agreed = false; topic = ""; place = markedHood ?: myPlace.orEmpty(); where = ""; text = ""; spot = ""; tried = false; resumed = false }

    model.arrived?.let { a ->
        Arrived(a, modifier, onList = onList, onAgain = model::again)
        return
    }

    CompositionLocalProvider(LocalWebActions provides actions) { LazyColumn(modifier.fillMaxSize().imePadding(), state = list, contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_request)) }
        padded("steps") { Steps(step) }
        when (step) {
            0 -> {
                if (resumed && current.worthKeeping) padded("resumed") {
                    WebCard(onClick = null, padding = PaddingValues(start = Spacing.l, end = Spacing.s, top = Spacing.xs, bottom = Spacing.xs)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                            Text(stringResource(Res.string.web_report_resumed), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                            TextButton(onClick = { topic = ""; place = markedHood ?: myPlace.orEmpty(); where = ""; text = ""; spot = markedAt.orEmpty(); resumed = false }) { Text(stringResource(Res.string.web_report_restart)) }
                        }
                    }
                }
                padded("intro") { Text(stringResource(if (sender == null) Res.string.web_report_intro else Res.string.web_report_intro_direct), style = MaterialTheme.typography.bodyLarge) }
                if (kit.canAttach) {
                    if (model.files.size < Report.MAX_FILES) padded("camera") {
                        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                            CameraCard(first = model.files.isEmpty()) { model.add(kit) { photo() } }
                            Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                                AddFile(WebIcons.Video, stringResource(Res.string.web_report_video), Modifier.weight(1f).fillMaxHeight()) { model.add(kit) { video() } }
                                AddFile(WebIcons.Photos, stringResource(Res.string.web_report_gallery), Modifier.weight(1f).fillMaxHeight()) { model.add(kit) { pick(Report.MAX_FILES - model.files.size) } }
                            }
                        }
                    }
                    model.note?.let { padded("note") { Mistake(it) } }
                    if (model.files.isNotEmpty()) padded("files") {
                        WebCard(onClick = null) {
                            Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                                var photos = 0
                                var videos = 0
                                model.files.forEach { f ->
                                    val label = if (f.isVideo) "${stringResource(Res.string.web_report_a_video)} ${++videos}" else "${stringResource(Res.string.web_report_a_photo)} ${++photos}"
                                    key(f.path) { FileRow(kit, f, label) { model.remove(kit, f) } }
                                }
                            }
                        }
                    }
                }
                padded("next") {
                    if (model.files.isEmpty() && kit.canAttach) {
                        TextButton(onClick = { go(1) }, modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.minTouchTarget)) {
                            Text(stringResource(Res.string.web_report_without), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Main)
                        }
                    } else NavyButton(stringResource(Res.string.web_report_next), onClick = { go(1) })
                }
                padded("filesNote") {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        if (kit.canAttach) Text(stringResource(Res.string.web_report_files_note, Report.MAX_FILES.toString(), Report.VIDEO_SECONDS.toString()), style = MaterialTheme.typography.bodySmall, color = Grey)
                        if (!kit.canAttach || !kit.attachesToMail && sender == null) Text(stringResource(Res.string.web_report_files_web), style = MaterialTheme.typography.bodySmall, color = Grey)
                    }
                }
                if (sentBefore > 0) padded("sent") { RowGroup(listOf(Unit)) { MenuRow("${stringResource(Res.string.web_sent_title)} ($sentBefore)", WebIcons.Checklist, external = false, onClick = onList) } }
                padded("emergency") { EmergencyStrip { runCatching { uri.openUri(ExternalLinks.tel("112")) } } }
                padded("official") { RowGroup(listOf(Unit)) { MenuRow(stringResource(Res.string.web_report_official), WebIcons.Document, external = true, onClick = onOfficial) } }
                padded("notice") { IndependentNotice() }
            }
            1 -> {
                padded("topic") {
                    FormCard(stringResource(Res.string.web_report_topic)) {
                        FlowRow(Modifier.selectableGroup(), horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                            topics.forEachIndexed { i, label ->
                                val value = turkish.getOrElse(i) { label }
                                Choice(label, value == topic) { topic = value }
                            }
                        }
                        if (Report.Field.TOPIC in missing) Mistake(Res.string.web_report_need_topic)
                    }
                }
                padded("text") {
                    FormCard(stringResource(Res.string.web_report_what)) {
                        PlaceChoice(place, Report.Field.NEIGHBOURHOOD in missing) { place = it }
                        MapMark(spot, place, marking, onMarking = { marking = it }) { at, hood ->
                            spot = at
                            if (hood != null && at.isNotEmpty()) place = hood
                        }
                        Field(where, { where = it.take(Report.MAX_WHERE) }, stringResource(Res.string.web_report_where), hint = stringResource(Res.string.web_report_where_hint))
                        Field(text, { text = it.take(Report.MAX_TEXT) }, stringResource(Res.string.web_report_text), lines = 4, mistake = Res.string.web_report_need_text.takeIf { Report.Field.TEXT in missing })
                    }
                }
                padded("next") {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        if (missing.any { it in ABOUT_IT }) Mistake(Res.string.web_report_missing)
                        NavyButton(stringResource(Res.string.web_report_next), onClick = { tried = true; if (report.missing.none { it in ABOUT_IT }) go(2) })
                    }
                }
            }
            else -> {
                padded("summary") { Summary(report, model.files.size) { go(1) } }
                padded("who") {
                    FormCard(stringResource(Res.string.web_report_who)) {
                        Field(name, { name = it.take(Report.MAX_NAME) }, stringResource(Res.string.web_report_name), single = true, words = true, mistake = Res.string.web_report_need_name.takeIf { Report.Field.NAME in missing })
                        Field(phone, { phone = it }, stringResource(Res.string.web_report_phone), single = true, type = KeyboardType.Phone, mistake = Res.string.web_report_need_phone.takeIf { Report.Field.PHONE in missing })
                    }
                }
                padded("agree") {
                    WebCard(onClick = null) {
                        Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                            Text(stringResource(if (sender == null) Res.string.web_report_privacy else Res.string.web_report_direct_privacy), style = MaterialTheme.typography.bodyMedium)
                            val title = stringResource(Res.string.web_report_kvkk)
                            TextButton(onClick = { actions.open(ExternalSites.KVKK, title, null) }, contentPadding = PaddingValues(0.dp), modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                                Text(title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Main)
                            }
                            Row(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).toggleable(agreed, role = Role.Checkbox) { agreed = it }.heightIn(min = Sizes.minTouchTarget),
                                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                            ) {
                                Checkbox(agreed, onCheckedChange = null, colors = CheckboxDefaults.colors(checkedColor = KestelWebColors.Main, uncheckedColor = FRAME))
                                Text(stringResource(Res.string.web_report_agree), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                            }
                            if (tried && !agreed) Mistake(Res.string.web_report_need_agree)
                        }
                    }
                }
                padded("send") {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        if (missing.isNotEmpty()) Mistake(Res.string.web_report_missing)
                        if (sender != null) {
                            val part = model.sending
                            NavyButton(
                                if (part == null) stringResource(Res.string.web_report_direct) else stringResource(Res.string.web_report_sending, (part * 100).toInt().toString()),
                                onClick = { check { model.sendDirect(kit, sender, report) { standing, key -> onArrived(report, standing, key); clear() } } }, icon = WebIcons.Check, busy = part != null,
                            )
                            model.refused?.let { Mistake(it) }
                            Text(stringResource(Res.string.web_report_direct_how), style = MaterialTheme.typography.bodyMedium)
                            Text(stringResource(Res.string.web_report_other_ways), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                        }
                        NavyButton(stringResource(Res.string.web_report_mail), onClick = { check { model.send(kit, report, onSent) } }, icon = WebIcons.Mail, container = if (sender == null) KestelWebColors.Main else KestelWebColors.Teal)
                        NavyButton(
                            stringResource(Res.string.web_report_whatsapp),
                            onClick = { check { runCatching { uri.openUri(KestelContact.WHATSAPP + "?text=" + ExternalLinks.percentEncode(report.subject + "\n\n" + report.body())) }.onSuccess { onSent(report) } } },
                            icon = WebIcons.Chat, container = Color(0xFF0B6B5C),
                        )
                        model.sent?.let {
                            Sent(it)
                            if (it == SendResult.WRITTEN || it == SendResult.FAILED) WrittenMail(report.subject, report.body(), model.files.isNotEmpty()) { onSent(report) }
                        }
                        Text(stringResource(Res.string.web_report_how, KestelContact.EMAIL, KestelContact.PHONE), style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    } }
}

private val ABOUT_IT = setOf(Report.Field.TOPIC, Report.Field.NEIGHBOURHOOD, Report.Field.TEXT)

/** Where the user is in the form (K-282): three bars, the ones behind and the present one filled. */
@Composable
private fun Steps(step: Int) {
    val names = listOf(Res.string.web_report_step_photo, Res.string.web_report_step_about, Res.string.web_report_step_you).map { stringResource(it) }
    val spoken = stringResource(Res.string.web_report_step, (step + 1).toString(), names.size.toString(), names[step])
    Row(Modifier.fillMaxWidth().padding(top = Spacing.xs).clearAndSetSemantics { contentDescription = spoken; liveRegion = LiveRegionMode.Polite }, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        names.forEachIndexed { i, n ->
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Box(Modifier.fillMaxWidth().height(5.dp).background(if (i <= step) KestelWebColors.Main else Color(0xFFD3DCE6), RoundedCornerShape(3.dp)))
                CappedFontScale(1.3f) { Text(n, style = MaterialTheme.typography.labelMedium, fontWeight = if (i == step) FontWeight.Bold else FontWeight.Normal, color = if (i == step) KestelWebColors.Navy else Grey) }
            }
        }
    }
}

/** The way into a report is a picture of it: one big box that opens the camera (K-282). */
@Composable
private fun CameraCard(first: Boolean, onClick: () -> Unit) {
    Surface(onClick = onClick, shape = RoundedCornerShape(24.dp), color = Color.Transparent, contentColor = Color.White, modifier = Modifier.fillMaxWidth()) {
        Column(
            Modifier.background(Brush.linearGradient(listOf(Color(0xFF24609E), KestelWebColors.Main, KestelWebColors.Navy))).heightIn(min = if (first) 236.dp else 120.dp).padding(Spacing.l),
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Spacing.xs, Alignment.CenterVertically),
        ) {
            Box(Modifier.size(if (first) 84.dp else 52.dp).background(Color.White.copy(alpha = 0.18f), RoundedCornerShape(if (first) 24.dp else 16.dp)), contentAlignment = Alignment.Center) {
                Icon(WebIcons.Camera, null, modifier = Modifier.size(if (first) 44.dp else 28.dp))
            }
            Text(stringResource(if (first) Res.string.web_report_photo else Res.string.web_report_photo_more), style = if (first) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, modifier = Modifier.padding(top = Spacing.s))
            if (first) Text(stringResource(Res.string.web_report_photo_tap), style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
        }
    }
}

/** What is about to be sent, with the way back to change it. */
@Composable
private fun Summary(report: Report, files: Int, onChange: () -> Unit) {
    WebCard(onClick = null, padding = PaddingValues(start = Spacing.l, end = Spacing.s, top = Spacing.m, bottom = Spacing.m)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Column(Modifier.weight(1f)) {
                Text(report.subject, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                Text(report.text.trim(), style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                if (files > 0) Text(stringResource(Res.string.web_report_files_count, files.toString()), style = MaterialTheme.typography.bodySmall, color = Grey)
            }
            TextButton(onClick = onChange) { Text(stringResource(Res.string.web_report_change)) }
        }
    }
}

/** The report is in the municipality's inbox (K-279). */
@Composable
private fun Arrived(standing: ReportStanding, modifier: Modifier, onList: () -> Unit, onAgain: () -> Unit) {
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_request)) }
        padded("arrived") {
            WebCard(onClick = null) {
                Column(Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Box(Modifier.size(72.dp).background(Color(0xFFDDF1EC), RoundedCornerShape(36.dp)), contentAlignment = Alignment.Center) {
                        Icon(WebIcons.Check, null, tint = Color(0xFF0B5C50), modifier = Modifier.size(40.dp))
                    }
                    Text(stringResource(Res.string.web_report_arrived), style = MaterialTheme.typography.titleLarge, color = KestelWebColors.Navy, textAlign = TextAlign.Center)
                    Text(stringResource(Res.string.web_report_number), style = MaterialTheme.typography.bodyMedium, color = Grey)
                    SelectionContainer { Text(standing.trackingNo, style = MaterialTheme.typography.headlineSmall, color = KestelWebColors.Main) }
                    if (standing.filesMissing) Mistake(Res.string.web_report_files_missing)
                    Text(stringResource(Res.string.web_report_arrived_next), style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
                }
            }
        }
        padded("list") { NavyButton(stringResource(Res.string.web_sent_title), onClick = onList, icon = WebIcons.Checklist) }
        padded("again") { NavyButton(stringResource(Res.string.web_sent_new), onClick = onAgain, icon = WebIcons.Edit, container = KestelWebColors.Teal) }
    }
}

/** Keeps what is written a moment after the last letter, and at once when the screen is left. */
@Composable
private fun KeepDraft(draft: ReportDraft, onDraft: (ReportDraft) -> Unit) {
    val latest by rememberUpdatedState(draft)
    val keep by rememberUpdatedState(onDraft)
    LaunchedEffect(draft) {
        delay(800)
        keep(draft)
    }
    LifecycleEventEffect(Lifecycle.Event.ON_PAUSE) { keep(latest) }
    DisposableEffect(Unit) { onDispose { keep(latest) } }
}

/** What goes into the message, in the order of the string array "web_report_topics". */
internal val REPORT_TOPICS = listOf("Yol ve kaldırım", "Çöp ve temizlik", "Park ve bahçe", "Sokak hayvanları", "Zabıta", "İmar ve yapı", "İlaçlama", "Öneri", "Teşekkür", "Diğer")

@Composable
private fun FormCard(title: String, content: @Composable () -> Unit) {
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            content()
        }
    }
}

@Composable
private fun Choice(label: String, chosen: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.clip(RoundedCornerShape(12.dp)).background(if (chosen) KestelWebColors.Main else KestelWebColors.Tint)
            .selectable(selected = chosen, role = Role.RadioButton, onClick = onClick).heightIn(min = Sizes.minTouchTarget).padding(horizontal = 14.dp, vertical = Spacing.s),
        contentAlignment = Alignment.Center,
    ) { Text(label, style = MaterialTheme.typography.labelLarge, color = if (chosen) Color.White else KestelWebColors.Main) }
}

/** "latitude,longitude" as a point of the map. */
private fun pointOf(spot: String): MapPoint? = spot.split(',').mapNotNull { it.toDoubleOrNull() }.takeIf { it.size == 2 }?.let { (lat, lng) -> CityMap.point(lat, lng) }

/** The spot of the report on the app's own map (K-251): no permission is asked for, the user taps where it is. */
@Composable
private fun MapMark(spot: String, place: String, open: Boolean, onMarking: (Boolean) -> Unit, onSpot: (String, String?) -> Unit) {
    val at = pointOf(spot)
    if (at != null) {
        val street = remember(spot) { CityMap.streetNear(at)?.name }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Icon(WebIcons.Place, null, tint = WRONG)
            Text(
                if (street != null) stringResource(Res.string.web_report_marked_at, street) else stringResource(Res.string.web_report_marked),
                style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite },
            )
            RoundAction(WebIcons.Clear, stringResource(Res.string.web_report_unmark), onClick = { onSpot("", null) })
        }
    }
    NavyButton(
        stringResource(if (at != null) Res.string.web_report_map_change else Res.string.web_report_map),
        onClick = { onMarking(true) }, icon = WebIcons.Map, container = KestelWebColors.Teal,
    )
    if (open) {
        val hood = CityMap.hoods.firstOrNull { it.name == place }
        SpotPicker(at ?: hood?.label ?: TOWN, if (at != null) 2.5f else if (hood != null) 0.7f else TOWN_ZOOM, onClose = { onMarking(false) }, onPick = { p ->
            onSpot("${MapLink.fixed(CityMap.lat(p))},${MapLink.fixed(CityMap.lng(p))}", CityMap.hoodAt(p)?.place?.name)
            onMarking(false)
        })
    }
}

@Composable
private fun PlaceChoice(value: String, wrong: Boolean, onChange: (String) -> Unit) {
    var open by rememberSaveable { mutableStateOf(false) }
    val label = stringResource(Res.string.web_report_place)
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Box {
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, if (wrong) WRONG else FRAME, RoundedCornerShape(12.dp))
                    .clickable(role = Role.DropdownList) { open = true }.heightIn(min = 56.dp).padding(horizontal = Spacing.l, vertical = Spacing.s),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text(label, style = if (value.isEmpty()) MaterialTheme.typography.bodyLarge else MaterialTheme.typography.bodySmall, color = Grey)
                    if (value.isNotEmpty()) Text(value, style = MaterialTheme.typography.bodyLarge)
                }
                Icon(WebIcons.Down, null, tint = KestelWebColors.Main)
            }
            DropdownMenu(open, onDismissRequest = { open = false }, containerColor = Color.White, modifier = Modifier.heightIn(max = 380.dp)) {
                MyPlace.CHOICES.map { it.name }.sortedBy { SearchText.fold(it) }.forEach { p ->
                    DropdownMenuItem(text = { Text(p, style = MaterialTheme.typography.bodyLarge) }, onClick = { onChange(p); open = false })
                }
            }
        }
        if (wrong) Mistake(Res.string.web_report_need_place)
    }
}

private val WRONG = Color(0xFFB3121E)
private val FRAME = Color(0xFF8796A6)

@Composable
private fun Field(
    value: String, onChange: (String) -> Unit, label: String, hint: String? = null, lines: Int = 1, single: Boolean = false, words: Boolean = false,
    type: KeyboardType = KeyboardType.Text, mistake: StringResource? = null,
) {
    val wrong = mistake?.let { stringResource(it) }
    OutlinedTextField(
        rememberTypedText(value, onChange), label = { Text(label) }, placeholder = hint?.let { { Text(it) } },
        lineLimits = if (single) TextFieldLineLimits.SingleLine else TextFieldLineLimits.MultiLine(minHeightInLines = lines), shape = RoundedCornerShape(12.dp), isError = wrong != null,
        supportingText = wrong?.let { { Text(it) } },
        keyboardOptions = KeyboardOptions(capitalization = if (words) KeyboardCapitalization.Words else KeyboardCapitalization.Sentences, keyboardType = type, imeAction = if (single) ImeAction.Next else ImeAction.Default),
        colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = FRAME, errorBorderColor = WRONG, errorSupportingTextColor = WRONG, errorLabelColor = WRONG),
        modifier = Modifier.fillMaxWidth().semantics { if (wrong != null) error(wrong) },
    )
}

@Composable
private fun AddFile(icon: ImageVector, label: String, modifier: Modifier, onClick: () -> Unit) {
    Surface(onClick = onClick, shape = RoundedCornerShape(16.dp), color = Color.White, contentColor = KestelWebColors.Main, border = BorderStroke(1.dp, Color(0xFFD3DCE6)), modifier = modifier.heightIn(min = 60.dp)) {
        Row(Modifier.padding(horizontal = Spacing.m, vertical = Spacing.s), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s, Alignment.CenterHorizontally)) {
            Icon(icon, null, modifier = Modifier.size(24.dp))
            CappedFontScale(1.3f) { FitLine(label, MaterialTheme.typography.titleSmall, KestelWebColors.Main) }
        }
    }
}

@Composable
private fun FileRow(kit: ReportFiles, file: ReportFile, label: String, onRemove: () -> Unit) {
    // The user sees which picture it is before it goes out; a video is not opened for that.
    val picture by produceState<ByteArray?>(null, file) { if (!file.isVideo) value = kit.read(file) }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Box(Modifier.size(60.dp).clip(RoundedCornerShape(12.dp)).background(KestelWebColors.Tint), contentAlignment = Alignment.Center) {
            Icon(if (file.isVideo) WebIcons.Video else WebIcons.Photos, null, tint = KestelWebColors.Main)
            picture?.let { AsyncImage(it, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.matchParentSize()) }
        }
        val tenths = (file.bytes * 10 / (1024 * 1024)).coerceAtLeast(1)
        Text("$label · ${tenths / 10},${tenths % 10} MB", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        IconButton(onClick = onRemove, modifier = Modifier.size(Sizes.minTouchTarget)) { Icon(WebIcons.Remove, stringResource(Res.string.web_quick_remove, label), tint = WRONG) }
    }
}

@Composable
private fun Mistake(text: StringResource) =
    Text(stringResource(text), style = MaterialTheme.typography.bodyMedium, color = WRONG, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })

/** The finished message, where no mail app opens by itself (K-249). */
@Suppress("DEPRECATION") // The newer clipboard takes a different kind of entry on every platform.
@Composable
internal fun WrittenMail(subject: String, body: String, hasFiles: Boolean, onTaken: () -> Unit = {}) {
    val uri = LocalUriHandler.current
    val clipboard = androidx.compose.ui.platform.LocalClipboardManager.current
    var copied by remember(body) { mutableStateOf(false) }
    WebCard(onClick = null) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Text(KestelContact.EMAIL, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            Text(subject + "\n\n" + body, style = MaterialTheme.typography.bodyMedium)
            if (hasFiles) Text(stringResource(Res.string.web_report_add_files), style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Navy)
            NavyButton(stringResource(Res.string.web_report_gmail), onClick = { runCatching { uri.openUri(webMailLink(KestelContact.EMAIL, subject, body)) }.onSuccess { onTaken() } }, icon = WebIcons.OpenInNew)
            NavyButton(
                stringResource(if (copied) Res.string.web_report_copied else Res.string.web_report_copy),
                onClick = { clipboard.setText(androidx.compose.ui.text.AnnotatedString(KestelContact.EMAIL + "\n" + subject + "\n\n" + body)); copied = true; onTaken() },
                icon = if (copied) WebIcons.Check else WebIcons.Document, container = KestelWebColors.Teal,
            )
        }
    }
}

@Composable
private fun Sent(result: SendResult) {
    val text = stringResource(
        when (result) {
            SendResult.MAIL_OPEN -> Res.string.web_report_mail_open
            SendResult.SHARE_OPEN -> Res.string.web_report_share_open
            SendResult.MAIL_WITHOUT_FILES -> Res.string.web_report_mail_no_files
            SendResult.FAILED -> Res.string.web_report_mail_failed
            SendResult.WRITTEN -> Res.string.web_report_mail_written
        },
        KestelContact.EMAIL,
    )
    Box(Modifier.fillMaxWidth().background(if (result == SendResult.FAILED) Color(0xFFFDECEC) else Color(0xFFDDF1EC), RoundedCornerShape(12.dp)).padding(14.dp)) {
        Text(text, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
    }
}
