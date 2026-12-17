package app.kestelim.feature.lostfound

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.TextButton
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.PhoneNumbers
import app.kestelim.core.photo.PhotoPickResult
import app.kestelim.core.photo.rememberPhotoPicker
import app.kestelim.core.time.KestelTime
import app.kestelim.data.lostfound.LostFoundSummaryDto
import app.kestelim.data.lostfound.MyLostFoundDto
import app.kestelim.data.remote.ApiError
import app.kestelim.resources.Res
import app.kestelim.resources.action_cancel
import app.kestelim.resources.announcements_load_more
import app.kestelim.resources.lf_close_confirm
import app.kestelim.resources.lf_close_dialog_body
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.complaint_photo_item
import app.kestelim.resources.complaint_photo_remove
import app.kestelim.resources.complaint_photos_camera
import app.kestelim.resources.complaint_photos_denied
import app.kestelim.resources.complaint_photos_gallery
import app.kestelim.resources.complaint_photos_no_camera
import app.kestelim.resources.complaint_photos_some_failed
import app.kestelim.resources.lf_all
import app.kestelim.resources.lf_call
import app.kestelim.resources.lf_category
import app.kestelim.resources.lf_close_resolved
import app.kestelim.resources.lf_close_withdrawn
import app.kestelim.resources.lf_closed_note
import app.kestelim.resources.lf_contact_login
import app.kestelim.resources.lf_contact_none
import app.kestelim.resources.lf_contact_show
import app.kestelim.resources.lf_date
import app.kestelim.resources.lf_date_label
import app.kestelim.resources.lf_description
import app.kestelim.resources.lf_description_invalid
import app.kestelim.resources.lf_empty
import app.kestelim.resources.lf_err_date
import app.kestelim.resources.lf_err_limit
import app.kestelim.resources.lf_err_media
import app.kestelim.resources.lf_expires
import app.kestelim.resources.lf_form_title
import app.kestelim.resources.lf_intro
import app.kestelim.resources.lf_kind
import app.kestelim.resources.lf_login_to_post
import app.kestelim.resources.lf_mine_empty
import app.kestelim.resources.lf_mine_title
import app.kestelim.resources.lf_moderation_note
import app.kestelim.resources.lf_new
import app.kestelim.resources.lf_open_photo
import app.kestelim.resources.lf_phone
import app.kestelim.resources.lf_phone_hint
import app.kestelim.resources.lf_phone_invalid
import app.kestelim.resources.lf_photos_hint
import app.kestelim.resources.lf_pick_required
import app.kestelim.resources.lf_place
import app.kestelim.resources.lf_place_hint
import app.kestelim.resources.lf_rejected_reason
import app.kestelim.resources.lf_safety
import app.kestelim.resources.lf_sent_pending
import app.kestelim.resources.lf_sent_published
import app.kestelim.resources.lf_submit
import app.kestelim.resources.lf_title
import app.kestelim.resources.lf_title_field
import app.kestelim.resources.lf_title_invalid
import app.kestelim.resources.my_neighborhood_label
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.NeighborhoodPicker
import app.kestelim.ui.components.PrimaryButton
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
import kotlinx.datetime.LocalDate
import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.jetbrains.compose.resources.decodeToImageBitmap
import org.jetbrains.compose.resources.stringResource

/** Kayıp / bulunan ilanları (CLAUDE.md §6.7, K-134). Moderated by the municipality; no phone numbers in the list. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LostFoundListScreen(
    viewModel: LostFoundListViewModel,
    onOpen: (String) -> Unit,
    onNew: () -> Unit,
    onMine: () -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.lf_title), onBack = onBack) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            item { Text(stringResource(Res.string.lf_intro), style = MaterialTheme.typography.bodyLarge) }
            item { PrimaryButton(stringResource(Res.string.lf_new), onNew, Modifier.fillMaxWidth(), icon = Icons.Filled.Add) }
            item { SecondaryButton(stringResource(Res.string.lf_mine_title), onMine, Modifier.fillMaxWidth(), icon = Icons.Filled.Person) }
            item {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    FilterChip(
                        selected = state.kind == null,
                        onClick = { viewModel.setKind(null) },
                        label = { Text(stringResource(Res.string.lf_all)) },
                        modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                    )
                    LostFoundKind.entries.forEach { k ->
                        FilterChip(
                            selected = state.kind == k,
                            onClick = { viewModel.setKind(k) },
                            label = { Text(stringResource(k.label)) },
                            modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                        )
                    }
                }
            }
            val items = state.items
            val now = state.now
            when {
                items != null && now != null -> {
                    state.offlineSavedAt?.let { savedAt ->
                        item {
                            InfoBanner(
                                title = stringResource(Res.string.offline_saved_title),
                                body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                                tone = StatusTone.INFO,
                            )
                        }
                    }
                    if (items.isEmpty()) item { EmptyState(stringResource(Res.string.lf_empty)) }
                    items(items, key = { it.id }) { LostFoundCard(it, onClick = { onOpen(it.id) }) }
                    if (state.canLoadMore) {
                        item {
                            SecondaryButton(
                                stringResource(Res.string.announcements_load_more),
                                viewModel::loadMore,
                                Modifier.fillMaxWidth(),
                                enabled = !state.loadingMore,
                            )
                        }
                    }
                    state.moreError?.let { item { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) } }
                }
                state.isLoading -> item { LoadingState() }
                else -> state.error?.let { error ->
                    item { ErrorState(apiErrorMessage(error), viewModel::refresh, onCallAlternative = onCallAlternative) }
                }
            }
        }
    }
}

@Composable
private fun LostFoundCard(item: LostFoundSummaryDto, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            val kind = LostFoundKind.from(item.kind)
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                StatusBadge(stringResource(kind.label), kind.tone)
                StatusBadge(stringResource(LostFoundCategory.from(item.category).label), StatusTone.NEUTRAL)
            }
            Text(item.title, style = MaterialTheme.typography.titleMedium)
            Text(dateText(item.eventDate), style = MaterialTheme.typography.bodyMedium)
            val where = listOfNotNull(item.placeText, item.neighborhoodName).joinToString(", ")
            if (where.isNotEmpty()) {
                Text(
                    where,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
private fun dateText(eventDate: String): String =
    runCatching { LocalDate.parse(eventDate) }.getOrNull()?.let { stringResource(Res.string.lf_date, dayLabel(it)) }.orEmpty()

@Composable
fun LostFoundDetailScreen(
    viewModel: LostFoundDetailViewModel,
    onLogin: () -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.lf_title), onBack = onBack) { padding ->
        val item = state.item
        when {
            item != null -> Column(
                modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                val kind = LostFoundKind.from(item.kind)
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    StatusBadge(stringResource(kind.label), kind.tone)
                    StatusBadge(stringResource(LostFoundCategory.from(item.category).label), StatusTone.NEUTRAL)
                }
                Text(item.title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
                if (item.status == "CLOSED") InfoBanner(title = stringResource(Res.string.lf_closed_note), tone = StatusTone.SUCCESS)
                Text(dateText(item.eventDate), style = MaterialTheme.typography.titleMedium)
                val where = listOfNotNull(item.placeText, item.neighborhoodName).joinToString("\n")
                if (where.isNotEmpty()) Text(where, style = MaterialTheme.typography.bodyLarge)
                Text(item.description, style = MaterialTheme.typography.bodyLarge)
                item.photos.forEachIndexed { i, photo ->
                    photo.url?.let { url ->
                        SecondaryButton(
                            stringResource(Res.string.lf_open_photo, i + 1),
                            { runCatching { uriHandler.openUri(url) } },
                            Modifier.fillMaxWidth(),
                        )
                    }
                }
                if (item.status != "CLOSED") ContactSection(state, viewModel, onLogin)
                Text(
                    stringResource(Res.string.lf_safety),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(apiErrorMessage(error), viewModel::refresh, Modifier.padding(padding), onCallAlternative)
            }
        }
    }
}

@Composable
private fun ContactSection(state: LostFoundDetailUiState, viewModel: LostFoundDetailViewModel, onLogin: () -> Unit) {
    val uriHandler = LocalUriHandler.current
    val item = state.item ?: return
    when {
        !item.hasContact -> Text(stringResource(Res.string.lf_contact_none), style = MaterialTheme.typography.bodyMedium)
        !state.loggedIn -> {
            Text(stringResource(Res.string.lf_contact_login), style = MaterialTheme.typography.bodyMedium)
            PrimaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
        }
        state.phone != null -> {
            val phone = state.phone
            PrimaryButton(
                stringResource(Res.string.lf_call, PhoneNumbers.formatForDisplay(phone)),
                { runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } },
                Modifier.fillMaxWidth(),
                icon = Icons.Filled.Call,
            )
        }
        else -> SecondaryButton(
            stringResource(Res.string.lf_contact_show),
            viewModel::revealPhone,
            Modifier.fillMaxWidth(),
            enabled = !state.contactLoading,
            icon = Icons.Filled.Call,
        )
    }
    state.contactError?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LostFoundFormScreen(
    viewModel: LostFoundFormViewModel,
    onLogin: () -> Unit,
    onDone: () -> Unit,
    onBack: (() -> Unit)?,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.lf_form_title), onBack = onBack) { padding ->
        Column(
            modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            val sent = state.sent
            when {
                sent != null -> {
                    InfoBanner(
                        title = stringResource(if (sent.status == "PENDING_REVIEW") Res.string.lf_sent_pending else Res.string.lf_sent_published),
                        tone = StatusTone.SUCCESS,
                    )
                    PrimaryButton(stringResource(Res.string.lf_mine_title), onDone, Modifier.fillMaxWidth())
                }
                !state.loggedIn -> {
                    Text(stringResource(Res.string.lf_login_to_post), style = MaterialTheme.typography.bodyLarge)
                    PrimaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
                }
                else -> FormFields(state, viewModel)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FormFields(state: LostFoundFormUiState, viewModel: LostFoundFormViewModel) {
    val invalid = if (state.showErrors) state.invalid else emptySet()
    SectionHeader(stringResource(Res.string.lf_kind))
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        LostFoundKind.entries.forEach { k ->
            FilterChip(state.kind == k, { viewModel.setKind(k) }, { Text(stringResource(k.label)) }, Modifier.heightIn(min = Sizes.minTouchTarget))
        }
    }
    if (LostFoundField.KIND in invalid) InfoBanner(title = stringResource(Res.string.lf_pick_required), tone = StatusTone.ERROR)
    SectionHeader(stringResource(Res.string.lf_category))
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        LostFoundCategory.entries.forEach { c ->
            FilterChip(state.category == c, { viewModel.setCategory(c) }, { Text(stringResource(c.label)) }, Modifier.heightIn(min = Sizes.minTouchTarget))
        }
    }
    if (LostFoundField.CATEGORY in invalid) InfoBanner(title = stringResource(Res.string.lf_pick_required), tone = StatusTone.ERROR)
    OutlinedTextField(
        value = state.title,
        onValueChange = viewModel::setTitle,
        label = { Text(stringResource(Res.string.lf_title_field)) },
        isError = LostFoundField.TITLE in invalid,
        supportingText = if (LostFoundField.TITLE in invalid) ({ Text(stringResource(Res.string.lf_title_invalid)) }) else null,
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
    )
    OutlinedTextField(
        value = state.description,
        onValueChange = viewModel::setDescription,
        label = { Text(stringResource(Res.string.lf_description)) },
        isError = LostFoundField.DESCRIPTION in invalid,
        supportingText = if (LostFoundField.DESCRIPTION in invalid) ({ Text(stringResource(Res.string.lf_description_invalid)) }) else null,
        minLines = 4,
        modifier = Modifier.fillMaxWidth(),
    )
    DatePickerRow(state.eventDate, state.days, viewModel::setEventDate)
    Text(stringResource(Res.string.my_neighborhood_label), style = MaterialTheme.typography.titleSmall)
    NeighborhoodPicker(state.neighborhood, state.options, viewModel::setNeighborhood, Modifier.fillMaxWidth())
    OutlinedTextField(
        value = state.placeText,
        onValueChange = viewModel::setPlace,
        label = { Text(stringResource(Res.string.lf_place)) },
        supportingText = { Text(stringResource(Res.string.lf_place_hint)) },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
    )
    OutlinedTextField(
        value = state.phone,
        onValueChange = viewModel::setPhone,
        label = { Text(stringResource(Res.string.lf_phone)) },
        isError = LostFoundField.PHONE in invalid,
        supportingText = { Text(stringResource(if (LostFoundField.PHONE in invalid) Res.string.lf_phone_invalid else Res.string.lf_phone_hint)) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
        modifier = Modifier.fillMaxWidth(),
    )
    PhotoSection(state, viewModel)
    Text(stringResource(Res.string.lf_moderation_note), style = MaterialTheme.typography.bodyMedium)
    state.error?.let { InfoBanner(title = formError(it), tone = StatusTone.ERROR) }
    PrimaryButton(stringResource(Res.string.lf_submit), viewModel::submit, Modifier.fillMaxWidth(), enabled = !state.submitting)
    if (state.submitting) LoadingState(Modifier.heightIn(max = Sizes.buttonHeight))
}

@Composable
private fun formError(error: ApiError): String = when (error.code) {
    "LOST_FOUND_LIMIT" -> stringResource(Res.string.lf_err_limit)
    "LOST_FOUND_DATE_INVALID" -> stringResource(Res.string.lf_err_date)
    "MEDIA_TYPE_UNSUPPORTED" -> stringResource(Res.string.lf_err_media)
    else -> apiErrorMessage(error)
}

@Composable
private fun DatePickerRow(selected: LocalDate, days: List<LocalDate>, onSelect: (LocalDate) -> Unit) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    Text(stringResource(Res.string.lf_date_label), style = MaterialTheme.typography.titleSmall)
    Box {
        OutlinedButton(onClick = { expanded = true }, modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight)) {
            Text(dayLabel(selected), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            days.forEach { d ->
                DropdownMenuItem(
                    text = { Text(dayLabel(d)) },
                    onClick = {
                        onSelect(d)
                        expanded = false
                    },
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalResourceApi::class)
@Composable
private fun PhotoSection(state: LostFoundFormUiState, viewModel: LostFoundFormViewModel) {
    val picker = rememberPhotoPicker()
    Text(stringResource(Res.string.lf_photos_hint, LostFoundRules.MAX_PHOTOS), style = MaterialTheme.typography.bodyMedium)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
        state.photos.forEachIndexed { index, jpeg ->
            val bitmap = remember(jpeg) { runCatching { jpeg.decodeToImageBitmap() }.getOrNull() }
            val label = stringResource(Res.string.complaint_photo_item, index + 1)
            Box(modifier = Modifier.size(THUMB)) {
                if (bitmap != null) {
                    Image(bitmap, label, Modifier.fillMaxSize().clip(MaterialTheme.shapes.medium), contentScale = ContentScale.Crop)
                } else {
                    Text(label, style = MaterialTheme.typography.bodySmall, modifier = Modifier.align(Alignment.Center))
                }
                FilledTonalIconButton(onClick = { viewModel.removePhoto(index) }, modifier = Modifier.align(Alignment.TopEnd).size(Sizes.minTouchTarget)) {
                    Icon(Icons.Filled.Close, contentDescription = stringResource(Res.string.complaint_photo_remove, index + 1))
                }
            }
        }
    }
    val canAdd = state.photos.size < LostFoundRules.MAX_PHOTOS && !state.submitting
    SecondaryButton(stringResource(Res.string.complaint_photos_gallery), { viewModel.addPhotos(picker, camera = false) }, Modifier.fillMaxWidth(), enabled = canAdd, icon = Icons.Filled.Add)
    SecondaryButton(stringResource(Res.string.complaint_photos_camera), { viewModel.addPhotos(picker, camera = true) }, Modifier.fillMaxWidth(), enabled = canAdd)
    when (val n = state.photoNotice) {
        PhotoPickResult.Denied -> InfoBanner(title = stringResource(Res.string.complaint_photos_denied), tone = StatusTone.INFO)
        PhotoPickResult.Unavailable -> InfoBanner(title = stringResource(Res.string.complaint_photos_no_camera), tone = StatusTone.INFO)
        is PhotoPickResult.Picked -> if (n.failed > 0) InfoBanner(title = stringResource(Res.string.complaint_photos_some_failed), tone = StatusTone.INFO)
        else -> Unit
    }
}

private val THUMB = 104.dp

@Composable
fun MyLostFoundScreen(
    viewModel: MyLostFoundViewModel,
    onLogin: () -> Unit,
    onBack: (() -> Unit)?,
    onCallAlternative: (() -> Unit)?,
    now: Instant,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.lf_mine_title), onBack = onBack) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            val items = state.items
            when {
                !state.loggedIn -> item {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                        Text(stringResource(Res.string.lf_login_to_post), style = MaterialTheme.typography.bodyLarge)
                        PrimaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
                    }
                }
                items != null -> {
                    state.closeError?.let { item { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) } }
                    if (items.isEmpty()) item { EmptyState(stringResource(Res.string.lf_mine_empty)) }
                    items(items, key = { it.id }) { MyPostCard(it, state.closingId, viewModel, now) }
                }
                state.isLoading -> item { LoadingState() }
                else -> state.error?.let { error ->
                    item { ErrorState(apiErrorMessage(error), viewModel::refresh, onCallAlternative = onCallAlternative) }
                }
            }
        }
    }
    state.pendingClose?.let { (_, resolved) ->
        AlertDialog(
            onDismissRequest = viewModel::dismissClose,
            title = { Text(stringResource(if (resolved) Res.string.lf_close_resolved else Res.string.lf_close_withdrawn)) },
            text = { Text(stringResource(Res.string.lf_close_dialog_body)) },
            confirmButton = {
                TextButton(onClick = viewModel::confirmClose, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                    Text(stringResource(Res.string.lf_close_confirm))
                }
            },
            dismissButton = {
                TextButton(onClick = viewModel::dismissClose, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                    Text(stringResource(Res.string.action_cancel))
                }
            },
        )
    }
}

@Composable
private fun MyPostCard(p: MyLostFoundDto, closingId: String?, viewModel: MyLostFoundViewModel, now: Instant) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            val status = LostFoundStatus.from(p.status)
            val kind = LostFoundKind.from(p.kind)
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                StatusBadge(stringResource(status.label), status.tone)
                StatusBadge(stringResource(kind.label), kind.tone)
            }
            Text(p.title, style = MaterialTheme.typography.titleMedium)
            Text(dateText(p.eventDate), style = MaterialTheme.typography.bodyMedium)
            p.rejectionReason?.let { Text(stringResource(Res.string.lf_rejected_reason, it), style = MaterialTheme.typography.bodyMedium) }
            if (status == LostFoundStatus.PENDING_REVIEW || status == LostFoundStatus.PUBLISHED) {
                runCatching { Instant.parse(p.expiresAt) }.getOrNull()?.let {
                    Text(stringResource(Res.string.lf_expires, relativeDateTime(it, now)), style = MaterialTheme.typography.bodySmall)
                }
                val busy = closingId != null
                SecondaryButton(stringResource(Res.string.lf_close_resolved), { viewModel.askClose(p.id, resolved = true) }, Modifier.fillMaxWidth(), enabled = !busy)
                SecondaryButton(stringResource(Res.string.lf_close_withdrawn), { viewModel.askClose(p.id, resolved = false) }, Modifier.fillMaxWidth(), enabled = !busy)
            }
        }
    }
}
