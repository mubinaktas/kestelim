package app.kestelim.feature.complaint

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.runtime.remember
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import app.kestelim.core.photo.PhotoRules
import app.kestelim.core.photo.rememberPhotoPicker
import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.jetbrains.compose.resources.decodeToImageBitmap
import app.kestelim.resources.complaint_photo_item
import app.kestelim.resources.complaint_photo_remove
import app.kestelim.resources.complaint_photos_camera
import app.kestelim.resources.complaint_photos_count
import app.kestelim.resources.complaint_photos_denied
import app.kestelim.resources.complaint_photos_gallery
import app.kestelim.resources.complaint_photos_hint
import app.kestelim.resources.complaint_photos_limit
import app.kestelim.resources.complaint_photos_no_camera
import app.kestelim.resources.complaint_photos_not_saved
import app.kestelim.resources.complaint_photos_some_failed
import app.kestelim.resources.complaint_photos_title
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.LocationOn
import app.kestelim.core.location.LocationResult
import app.kestelim.core.location.rememberLocationProvider
import app.kestelim.resources.complaint_location_add
import app.kestelim.resources.complaint_location_added
import app.kestelim.resources.complaint_location_denied
import app.kestelim.resources.complaint_location_remove
import app.kestelim.resources.complaint_location_unavailable
import app.kestelim.resources.complaint_similar_body
import app.kestelim.resources.complaint_similar_count
import app.kestelim.resources.complaint_similar_distance
import app.kestelim.resources.complaint_similar_support
import app.kestelim.resources.complaint_similar_supported
import app.kestelim.resources.complaint_similar_title
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.data.complaint.CategoryDto
import app.kestelim.data.complaint.PendingComplaint
import app.kestelim.resources.Res
import app.kestelim.resources.booking_go_login
import app.kestelim.resources.booking_go_profile
import app.kestelim.resources.complaint_address_label
import app.kestelim.resources.complaint_category_missing
import app.kestelim.resources.complaint_choose_category
import app.kestelim.resources.complaint_description_invalid
import app.kestelim.resources.complaint_description_label
import app.kestelim.resources.complaint_discard
import app.kestelim.resources.complaint_form_title
import app.kestelim.resources.complaint_intro
import app.kestelim.resources.complaint_kind_complaint
import app.kestelim.resources.complaint_kind_request
import app.kestelim.resources.complaint_kind_suggestion
import app.kestelim.resources.complaint_new
import app.kestelim.resources.complaint_pending_rejected
import app.kestelim.resources.complaint_pending_title
import app.kestelim.resources.complaint_pending_waiting
import app.kestelim.resources.complaint_problem_category
import app.kestelim.resources.complaint_problem_kvkk
import app.kestelim.resources.complaint_problem_login
import app.kestelim.resources.complaint_problem_outbox_full
import app.kestelim.resources.complaint_problem_rate_limited
import app.kestelim.resources.complaint_problem_redirected
import app.kestelim.resources.complaint_queued_body
import app.kestelim.resources.complaint_queued_title
import app.kestelim.resources.complaint_redirect_call
import app.kestelim.resources.complaint_redirect_title
import app.kestelim.resources.complaint_send
import app.kestelim.resources.complaint_send_now
import app.kestelim.resources.complaint_sent_body
import app.kestelim.resources.complaint_sent_pending
import app.kestelim.resources.complaint_sent_title
import app.kestelim.resources.complaint_title_invalid
import app.kestelim.resources.complaint_title_label
import app.kestelim.resources.nav_complaints
import app.kestelim.ui.components.EmergencyCallout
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
import app.kestelim.ui.security.SensitiveScreen
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/** Şikayet tab: 112 first (this is not an emergency channel), waiting submissions, new complaint. */
@Composable
fun ComplaintsHomeScreen(
    viewModel: ComplaintsHomeViewModel,
    onNew: () -> Unit,
    modifier: Modifier = Modifier,
    mine: @Composable () -> Unit = {},
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    Column(
        modifier = modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(Spacing.xl),
        verticalArrangement = Arrangement.spacedBy(Spacing.l),
    ) {
        Text(
            stringResource(Res.string.nav_complaints),
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.semantics { heading() },
        )
        EmergencyCallout()
        Text(stringResource(Res.string.complaint_intro), style = MaterialTheme.typography.bodyLarge)
        PrimaryButton(text = stringResource(Res.string.complaint_new), icon = Icons.Filled.Add, onClick = onNew, modifier = Modifier.fillMaxWidth())
        state.justSent.forEach { trackingNo ->
            InfoBanner(title = stringResource(Res.string.complaint_sent_pending, trackingNo), tone = StatusTone.SUCCESS)
        }
        if (state.pending.isNotEmpty()) {
            SectionHeader(stringResource(Res.string.complaint_pending_title))
            state.pending.forEach { PendingRow(it, onDiscard = { viewModel.discard(it.key) }) }
            if (state.pending.any { it.rejectedCode == null }) {
                SecondaryButton(
                    text = stringResource(Res.string.complaint_send_now),
                    icon = Icons.Filled.Refresh,
                    onClick = viewModel::sendPending,
                    enabled = !state.isSending,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
        mine()
    }
}

@Composable
private fun PendingRow(item: PendingComplaint, onDiscard: () -> Unit) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            if (item.rejectedCode == null) {
                StatusBadge(stringResource(Res.string.complaint_pending_waiting), StatusTone.WARNING)
            } else {
                StatusBadge(stringResource(Res.string.complaint_pending_rejected), StatusTone.ERROR)
            }
            Text(item.body.title, style = MaterialTheme.typography.titleMedium)
            Text(item.body.description, style = MaterialTheme.typography.bodyMedium, maxLines = 3)
            TextButton(onClick = onDiscard, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                Text(stringResource(Res.string.complaint_discard))
            }
        }
    }
}

/** Complaint form (CLAUDE.md §6.4). Photos and map pin come in a later slice. */
@Composable
fun ComplaintFormScreen(
    viewModel: ComplaintFormViewModel,
    onBack: () -> Unit,
    onLogin: () -> Unit,
    onOpenProfile: () -> Unit,
    onCallAlternative: (() -> Unit)?,
) {
    // Personal data / one-time code on screen: no screenshots, hidden in the app switcher (K-094).
    SensitiveScreen()
    val state by viewModel.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = stringResource(Res.string.complaint_form_title), onBack = onBack) { padding ->
        Column(
            modifier = Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            EmergencyCallout()
            when {
                state.sentTrackingNo != null -> {
                    InfoBanner(
                        title = stringResource(Res.string.complaint_sent_title),
                        body = stringResource(Res.string.complaint_sent_body, state.sentTrackingNo!!),
                        tone = StatusTone.SUCCESS,
                    )
                    if (state.photosNotSaved) {
                        InfoBanner(title = stringResource(Res.string.complaint_photos_not_saved), tone = StatusTone.WARNING)
                    }
                    PrimaryButton(text = stringResource(Res.string.nav_complaints), onClick = onBack, modifier = Modifier.fillMaxWidth())
                }
                state.queued -> {
                    InfoBanner(
                        title = stringResource(Res.string.complaint_queued_title),
                        body = stringResource(Res.string.complaint_queued_body),
                        tone = StatusTone.WARNING,
                    )
                    PrimaryButton(text = stringResource(Res.string.nav_complaints), onClick = onBack, modifier = Modifier.fillMaxWidth())
                }
                state.isLoading -> LoadingState()
                state.loadError != null -> ErrorState(
                    message = apiErrorMessage(state.loadError!!),
                    onRetry = viewModel::loadCategories,
                    onCallAlternative = onCallAlternative,
                )
                else -> Form(state, viewModel, onLogin, onOpenProfile)
            }
        }
    }
}

@Composable
private fun Form(state: ComplaintFormUiState, viewModel: ComplaintFormViewModel, onLogin: () -> Unit, onOpenProfile: () -> Unit) {
    val kinds = listOf(
        ComplaintKind.COMPLAINT to stringResource(Res.string.complaint_kind_complaint),
        ComplaintKind.REQUEST to stringResource(Res.string.complaint_kind_request),
        ComplaintKind.SUGGESTION to stringResource(Res.string.complaint_kind_suggestion),
    )
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        kinds.forEach { (kind, label) ->
            FilterChip(
                selected = state.kind == kind,
                onClick = { viewModel.setKind(kind) },
                label = { Text(label) },
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
            )
        }
    }
    SectionHeader(stringResource(Res.string.complaint_choose_category))
    if (state.categoryMissing) InfoBanner(title = stringResource(Res.string.complaint_category_missing), tone = StatusTone.ERROR)
    state.categories.forEach { c -> CategoryRow(c, selected = state.category?.id == c.id, onSelect = { viewModel.selectCategory(c) }) }

    val category = state.category
    if (category != null && state.isRedirected) {
        Redirect(category)
        return
    }
    OutlinedTextField(
        value = state.title,
        onValueChange = viewModel::onTitle,
        label = { Text(stringResource(Res.string.complaint_title_label)) },
        isError = state.titleInvalid,
        supportingText = if (state.titleInvalid) ({ Text(stringResource(Res.string.complaint_title_invalid)) }) else null,
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
    )
    OutlinedTextField(
        value = state.description,
        onValueChange = viewModel::onDescription,
        label = { Text(stringResource(Res.string.complaint_description_label)) },
        isError = state.descriptionInvalid,
        supportingText = if (state.descriptionInvalid) ({ Text(stringResource(Res.string.complaint_description_invalid)) }) else null,
        minLines = 4,
        modifier = Modifier.fillMaxWidth(),
    )
    OutlinedTextField(
        value = state.addressText,
        onValueChange = viewModel::onAddress,
        label = { Text(stringResource(Res.string.complaint_address_label)) },
        minLines = 2,
        modifier = Modifier.fillMaxWidth(),
    )
    LocationSection(state, viewModel)
    PhotoSection(state, viewModel)
    SimilarSection(state, viewModel)
    state.problem?.let { problem ->
        val text = when (problem) {
            ComplaintProblem.REDIRECTED -> stringResource(Res.string.complaint_problem_redirected)
            ComplaintProblem.RATE_LIMITED -> stringResource(Res.string.complaint_problem_rate_limited)
            ComplaintProblem.CATEGORY_INVALID -> stringResource(Res.string.complaint_problem_category)
            ComplaintProblem.LOGIN -> stringResource(Res.string.complaint_problem_login)
            ComplaintProblem.KVKK -> stringResource(Res.string.complaint_problem_kvkk)
            ComplaintProblem.OUTBOX_FULL -> stringResource(Res.string.complaint_problem_outbox_full)
            ComplaintProblem.OTHER -> state.problemError?.let { apiErrorMessage(it) }.orEmpty()
        }
        InfoBanner(title = text, tone = StatusTone.ERROR)
        when (problem) {
            ComplaintProblem.LOGIN -> SecondaryButton(stringResource(Res.string.booking_go_login), onLogin, Modifier.fillMaxWidth())
            ComplaintProblem.KVKK -> SecondaryButton(stringResource(Res.string.booking_go_profile), onOpenProfile, Modifier.fillMaxWidth())
            else -> Unit
        }
    }
    PrimaryButton(
        text = stringResource(Res.string.complaint_send),
        onClick = viewModel::submit,
        enabled = !state.isSubmitting,
        modifier = Modifier.fillMaxWidth(),
    )
    if (state.isSubmitting) LoadingState()
}

@Composable
private fun CategoryRow(category: CategoryDto, selected: Boolean, onSelect: () -> Unit) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = Sizes.minTouchTarget)
            .selectable(selected = selected, role = Role.RadioButton, onClick = onSelect),
        colors = if (selected) CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer) else CardDefaults.cardColors(),
    ) {
        Row(modifier = Modifier.padding(Spacing.m), verticalAlignment = Alignment.CenterVertically) {
            RadioButton(selected = selected, onClick = null)
            Column(modifier = Modifier.padding(start = Spacing.s)) {
                Text(category.name, style = MaterialTheme.typography.bodyLarge)
                category.description?.let {
                    Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

/** "Bu konu X kurumunun sorumluluğunda, şu numaradan ulaşabilirsiniz" (CLAUDE.md §6.4). */
@Composable
private fun Redirect(category: CategoryDto) {
    val uriHandler = LocalUriHandler.current
    val redirect = category.redirect
    InfoBanner(
        title = stringResource(Res.string.complaint_redirect_title, redirect?.agency ?: category.name),
        body = redirect?.note,
        tone = StatusTone.INFO,
    )
    redirect?.phone?.let { phone ->
        PrimaryButton(
            text = stringResource(Res.string.complaint_redirect_call, phone),
            icon = Icons.Filled.Call,
            onClick = { runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } },
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

/** Optional pin from the phone's location, only on request (CLAUDE.md §6.4, §10.1). */
@Composable
private fun LocationSection(state: ComplaintFormUiState, viewModel: ComplaintFormViewModel) {
    val provider = rememberLocationProvider()
    if (state.location != null) {
        InfoBanner(
            title = stringResource(Res.string.complaint_location_added),
            tone = StatusTone.SUCCESS,
            actionLabel = stringResource(Res.string.complaint_location_remove),
            onAction = viewModel::clearLocation,
        )
    } else {
        SecondaryButton(
            text = stringResource(Res.string.complaint_location_add),
            icon = Icons.Filled.LocationOn,
            onClick = { viewModel.useLocation(provider) },
            enabled = !state.isLocating,
            modifier = Modifier.fillMaxWidth(),
        )
        if (state.isLocating) LoadingState(Modifier.heightIn(max = Sizes.buttonHeight))
        when (state.locationResult) {
            LocationResult.Denied -> InfoBanner(title = stringResource(Res.string.complaint_location_denied), tone = StatusTone.INFO)
            LocationResult.Unavailable -> InfoBanner(title = stringResource(Res.string.complaint_location_unavailable), tone = StatusTone.INFO)
            else -> Unit
        }
    }
}

/** Up to five photos from the gallery or camera, resized and without EXIF on the phone (CLAUDE.md §6.4, K-068). */
@Composable
private fun PhotoSection(state: ComplaintFormUiState, viewModel: ComplaintFormViewModel) {
    val picker = rememberPhotoPicker()
    SectionHeader(stringResource(Res.string.complaint_photos_title))
    Text(stringResource(Res.string.complaint_photos_hint, PhotoRules.MAX_PHOTOS), style = MaterialTheme.typography.bodyMedium)
    if (state.photos.isNotEmpty()) {
        Text(
            stringResource(Res.string.complaint_photos_count, state.photos.size, PhotoRules.MAX_PHOTOS),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            state.photos.forEachIndexed { index, photo -> PhotoThumb(photo, index + 1) { viewModel.removePhoto(photo.id) } }
        }
    }
    val canAdd = state.photoSlotsLeft > 0 && !state.isPickingPhoto
    SecondaryButton(
        text = stringResource(Res.string.complaint_photos_gallery),
        icon = Icons.Filled.Add,
        onClick = { viewModel.pickPhotos(picker) },
        enabled = canAdd,
        modifier = Modifier.fillMaxWidth(),
    )
    SecondaryButton(
        text = stringResource(Res.string.complaint_photos_camera),
        onClick = { viewModel.takePhoto(picker) },
        enabled = canAdd,
        modifier = Modifier.fillMaxWidth(),
    )
    if (state.isPickingPhoto) LoadingState(Modifier.heightIn(max = Sizes.buttonHeight))
    state.photoNotice?.let { notice ->
        val text = when (notice) {
            PhotoNotice.DENIED -> stringResource(Res.string.complaint_photos_denied)
            PhotoNotice.NO_CAMERA -> stringResource(Res.string.complaint_photos_no_camera)
            PhotoNotice.SOME_FAILED -> stringResource(Res.string.complaint_photos_some_failed)
            PhotoNotice.LIMIT -> stringResource(Res.string.complaint_photos_limit, PhotoRules.MAX_PHOTOS)
        }
        InfoBanner(title = text, tone = StatusTone.INFO)
    }
}

@OptIn(ExperimentalResourceApi::class)
@Composable
private fun PhotoThumb(photo: PhotoAttachment, number: Int, onRemove: () -> Unit) {
    val bitmap = remember(photo.id) { runCatching { photo.jpeg.decodeToImageBitmap() }.getOrNull() }
    val label = stringResource(Res.string.complaint_photo_item, number)
    Box(modifier = Modifier.size(PHOTO_THUMB)) {
        if (bitmap != null) {
            Image(
                bitmap = bitmap,
                contentDescription = label,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize().clip(MaterialTheme.shapes.medium),
            )
        } else {
            Surface(modifier = Modifier.fillMaxSize(), shape = MaterialTheme.shapes.medium, color = MaterialTheme.colorScheme.surfaceVariant) {
                Box(contentAlignment = Alignment.Center) { Text(label, style = MaterialTheme.typography.bodySmall) }
            }
        }
        // 48 dp touch target in the corner (CLAUDE.md §9).
        FilledTonalIconButton(onClick = onRemove, modifier = Modifier.align(Alignment.TopEnd).size(Sizes.minTouchTarget)) {
            Icon(Icons.Filled.Close, contentDescription = stringResource(Res.string.complaint_photo_remove, number))
        }
    }
}

private val PHOTO_THUMB = 104.dp

/** "Benzer bir bildirim var, sen de 'Ben de yaşıyorum' diyebilirsin" (CLAUDE.md §6.4). */
@Composable
private fun SimilarSection(state: ComplaintFormUiState, viewModel: ComplaintFormViewModel) {
    if (state.similar.isEmpty()) return
    SectionHeader(stringResource(Res.string.complaint_similar_title))
    Text(stringResource(Res.string.complaint_similar_body), style = MaterialTheme.typography.bodyMedium)
    state.supportError?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) }
    state.similar.forEach { c ->
        ElevatedCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                ComplaintStatus.from(c.status)?.let { StatusBadge(stringResource(it.label), it.tone) }
                Text(c.categoryName, style = MaterialTheme.typography.titleMedium)
                Text(stringResource(Res.string.complaint_similar_distance, c.distanceMeters), style = MaterialTheme.typography.bodyMedium)
                Text(stringResource(Res.string.complaint_similar_count, c.supportCount), style = MaterialTheme.typography.bodyMedium)
                if (c.supportedByMe) {
                    StatusBadge(stringResource(Res.string.complaint_similar_supported), StatusTone.SUCCESS)
                } else {
                    PrimaryButton(
                        text = stringResource(Res.string.complaint_similar_support),
                        onClick = { viewModel.support(c.id) },
                        enabled = state.supportingId == null,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
        }
    }
}
