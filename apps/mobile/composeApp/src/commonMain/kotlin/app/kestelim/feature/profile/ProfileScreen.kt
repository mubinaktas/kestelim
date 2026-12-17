package app.kestelim.feature.profile

import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.RadioButton
import app.kestelim.data.settings.AppLanguage
import app.kestelim.resources.language_title
import app.kestelim.resources.language_note
import app.kestelim.resources.language_tr
import app.kestelim.resources.language_en
import app.kestelim.core.files.SaveResult
import app.kestelim.core.files.rememberFileSaver
import app.kestelim.resources.profile_export
import app.kestelim.resources.profile_export_failed
import app.kestelim.resources.profile_export_hint
import app.kestelim.resources.profile_export_saved
import androidx.lifecycle.compose.LifecycleResumeEffect
import app.kestelim.core.push.rememberNotificationPermission
import app.kestelim.resources.push_allow
import app.kestelim.resources.push_not_available
import app.kestelim.resources.push_off_body
import app.kestelim.resources.push_off_title
import app.kestelim.resources.push_open_settings
import app.kestelim.resources.push_refused
import app.kestelim.data.settings.DisplayPrefs
import app.kestelim.resources.display_large_text
import app.kestelim.resources.display_large_text_note
import app.kestelim.resources.display_senior_mode
import app.kestelim.resources.display_senior_mode_note
import app.kestelim.resources.display_title
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.data.profile.NotificationSettingsDto
import app.kestelim.resources.Res
import app.kestelim.resources.action_cancel
import app.kestelim.resources.independent_app_notice
import app.kestelim.resources.kvkk_accept
import app.kestelim.resources.kvkk_body_data
import app.kestelim.resources.kvkk_body_draft
import app.kestelim.resources.kvkk_body_intro
import app.kestelim.resources.kvkk_body_purpose
import app.kestelim.resources.kvkk_body_retention
import app.kestelim.resources.kvkk_body_rights
import app.kestelim.resources.kvkk_read_again
import app.kestelim.resources.kvkk_title
import app.kestelim.resources.kvkk_update_app
import app.kestelim.resources.nav_profile
import app.kestelim.resources.notif_appointments
import app.kestelim.resources.notif_complaints
import app.kestelim.resources.notif_emergency
import app.kestelim.resources.notif_emergency_note
import app.kestelim.resources.notif_events
import app.kestelim.resources.notif_market_day
import app.kestelim.resources.notif_news
import app.kestelim.resources.notif_outages
import app.kestelim.resources.notif_pharmacy_morning
import app.kestelim.resources.notif_title
import app.kestelim.resources.profile_account_title
import app.kestelim.resources.profile_delete
import app.kestelim.resources.profile_delete_confirm
import app.kestelim.resources.profile_delete_dialog_body
import app.kestelim.resources.profile_delete_dialog_title
import app.kestelim.resources.profile_deleted
import app.kestelim.resources.profile_info_title
import app.kestelim.resources.profile_logged_out
import app.kestelim.resources.profile_login
import app.kestelim.resources.profile_logout
import app.kestelim.resources.profile_logout_all
import app.kestelim.resources.profile_logout_all_confirm
import app.kestelim.resources.profile_logout_all_dialog_body
import app.kestelim.resources.profile_logout_all_dialog_title
import app.kestelim.resources.profile_logout_all_done
import app.kestelim.resources.profile_name_invalid
import app.kestelim.resources.profile_name_label
import app.kestelim.resources.profile_neighborhood_label
import app.kestelim.resources.profile_neighborhood_none
import app.kestelim.resources.profile_phone
import app.kestelim.resources.profile_save
import app.kestelim.resources.profile_saved
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.SectionHeader
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.security.SensitiveScreen
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/**
 * Profile (CLAUDE.md §5.3, §10.1): KVKK notice, name and neighbourhood, notification choices,
 * logout and account deletion. Until the current KVKK notice is accepted only the notice is shown.
 */
@Composable
fun ProfileScreen(
    viewModel: ProfileViewModel,
    onLoginClick: () -> Unit,
    onCallAlternative: (() -> Unit)?,
    modifier: Modifier = Modifier,
    display: DisplayPrefs = DisplayPrefs(),
    onLargeText: (Boolean) -> Unit = {},
    onSeniorMode: (Boolean) -> Unit = {},
    language: AppLanguage = AppLanguage.DEFAULT,
    onLanguage: (AppLanguage) -> Unit = {},
) {
    // Personal data / one-time code on screen: no screenshots, hidden in the app switcher (K-094).
    SensitiveScreen()
    val state by viewModel.state.collectAsStateWithLifecycle()

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(Spacing.xl),
        verticalArrangement = Arrangement.spacedBy(Spacing.l),
    ) {
        Text(
            stringResource(Res.string.nav_profile),
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.semantics { heading() },
        )
        val profile = state.profile
        when {
            !state.loggedIn -> LoggedOut(state.deleted, state.loggedOutEverywhere, onLoginClick)
            profile == null && state.isLoading -> LoadingState()
            profile == null -> state.loadError?.let { error ->
                ErrorState(message = apiErrorMessage(error), onRetry = viewModel::load, onCallAlternative = onCallAlternative)
                SecondaryButton(
                    text = stringResource(Res.string.profile_logout),
                    onClick = viewModel::logout,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            state.needsKvkk -> {
                KvkkNotice(state, onAccept = viewModel::acceptKvkk)
                SecondaryButton(
                    text = stringResource(Res.string.profile_logout),
                    icon = Icons.AutoMirrored.Filled.ExitToApp,
                    onClick = viewModel::logout,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            else -> {
                ProfileForm(state, viewModel)
                NotificationSettings(state, viewModel)
                Account(state, viewModel)
                ReadNoticeAgain()
            }
        }
        DisplaySection(display, onLargeText, onSeniorMode)
        LanguageSection(language, onLanguage)
        // Positioning rule: never look like the municipality's official app (CLAUDE.md §7, §12).
        Text(
            stringResource(Res.string.independent_app_notice),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** "Görünüm": usable without login, stored on the phone (CLAUDE.md §9, K-092). */
@Composable
private fun DisplaySection(display: DisplayPrefs, onLargeText: (Boolean) -> Unit, onSeniorMode: (Boolean) -> Unit) {
    SectionHeader(stringResource(Res.string.display_title))
    SwitchRow(stringResource(Res.string.display_large_text), checked = display.largeText, onChange = onLargeText)
    Text(
        stringResource(Res.string.display_large_text_note),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    SwitchRow(stringResource(Res.string.display_senior_mode), checked = display.seniorMode, onChange = onSeniorMode)
    Text(
        stringResource(Res.string.display_senior_mode_note),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

/** "Dil" (K-135): each language is named in itself so someone who cannot read Turkish still finds theirs. */
@Composable
private fun LanguageSection(selected: AppLanguage, onSelect: (AppLanguage) -> Unit) {
    SectionHeader(stringResource(Res.string.language_title))
    AppLanguage.entries.forEach { lang ->
        val isSelected = lang == selected
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = Sizes.minTouchTarget)
                .selectable(selected = isSelected, role = Role.RadioButton) { onSelect(lang) },
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            RadioButton(selected = isSelected, onClick = null)
            Text(stringResource(lang.nativeName), style = MaterialTheme.typography.bodyLarge)
        }
    }
    Text(
        stringResource(Res.string.language_note),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

private val AppLanguage.nativeName
    get() = when (this) {
        AppLanguage.TR -> Res.string.language_tr
        AppLanguage.EN -> Res.string.language_en
    }

@Composable
private fun LoggedOut(deleted: Boolean, loggedOutEverywhere: Boolean, onLoginClick: () -> Unit) {
    if (deleted) {
        InfoBanner(title = stringResource(Res.string.profile_deleted), tone = StatusTone.SUCCESS)
    } else if (loggedOutEverywhere) {
        InfoBanner(title = stringResource(Res.string.profile_logout_all_done), tone = StatusTone.SUCCESS)
    }
    Text(stringResource(Res.string.profile_logged_out), style = MaterialTheme.typography.bodyLarge)
    PrimaryButton(text = stringResource(Res.string.profile_login), onClick = onLoginClick, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun KvkkText() {
    listOf(
        Res.string.kvkk_body_intro,
        Res.string.kvkk_body_data,
        Res.string.kvkk_body_purpose,
        Res.string.kvkk_body_retention,
        Res.string.kvkk_body_rights,
        Res.string.kvkk_body_draft,
    ).forEach { Text(stringResource(it), style = MaterialTheme.typography.bodyLarge) }
}

@Composable
private fun KvkkNotice(state: ProfileUiState, onAccept: () -> Unit) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            SectionHeader(stringResource(Res.string.kvkk_title))
            KvkkText()
            when {
                state.kvkkNeedsAppUpdate -> InfoBanner(title = stringResource(Res.string.kvkk_update_app), tone = StatusTone.WARNING)
                state.kvkkError != null -> InfoBanner(title = apiErrorMessage(state.kvkkError), tone = StatusTone.ERROR)
            }
            PrimaryButton(
                text = stringResource(Res.string.kvkk_accept),
                onClick = onAccept,
                enabled = !state.isAcceptingKvkk && !state.kvkkNeedsAppUpdate,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun ProfileForm(state: ProfileUiState, viewModel: ProfileViewModel) {
    SectionHeader(stringResource(Res.string.profile_info_title))
    state.profile?.phone?.let { Text(stringResource(Res.string.profile_phone, it), style = MaterialTheme.typography.bodyLarge) }
    OutlinedTextField(
        value = state.nameInput,
        onValueChange = viewModel::onNameChange,
        label = { Text(stringResource(Res.string.profile_name_label)) },
        isError = state.nameInvalid,
        supportingText = if (state.nameInvalid) {
            { Text(stringResource(Res.string.profile_name_invalid)) }
        } else {
            null
        },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
    )

    var expanded by rememberSaveable { mutableStateOf(false) }
    val noneLabel = stringResource(Res.string.profile_neighborhood_none)
    val selected = state.neighborhoods.firstOrNull { it.id == state.neighborhoodId }?.name
        ?: state.profile?.neighborhood?.takeIf { it.id == state.neighborhoodId }?.name
        ?: noneLabel
    Text(stringResource(Res.string.profile_neighborhood_label), style = MaterialTheme.typography.titleSmall)
    Box {
        OutlinedButton(
            onClick = { expanded = true },
            modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight),
        ) {
            Text(selected, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            DropdownMenuItem(
                text = { Text(noneLabel) },
                onClick = {
                    viewModel.onNeighborhoodChange(null)
                    expanded = false
                },
                modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
            )
            state.neighborhoods.forEach { option ->
                DropdownMenuItem(
                    text = { Text(option.name) },
                    onClick = {
                        viewModel.onNeighborhoodChange(option.id)
                        expanded = false
                    },
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                )
            }
        }
    }
    state.saveError?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) }
    if (state.saved) InfoBanner(title = stringResource(Res.string.profile_saved), tone = StatusTone.SUCCESS)
    PrimaryButton(
        text = stringResource(Res.string.profile_save),
        onClick = viewModel::save,
        enabled = state.canSave,
        modifier = Modifier.fillMaxWidth(),
    )
}

private data class Topic(val label: StringResource, val get: (NotificationSettingsDto) -> Boolean, val set: NotificationSettingsDto.(Boolean) -> NotificationSettingsDto)

private val TOPICS = listOf(
    Topic(Res.string.notif_appointments, { it.appointmentReminders }, { copy(appointmentReminders = it) }),
    Topic(Res.string.notif_complaints, { it.complaintUpdates }, { copy(complaintUpdates = it) }),
    Topic(Res.string.notif_news, { it.announcements }, { copy(announcements = it) }),
    Topic(Res.string.notif_outages, { it.outages }, { copy(outages = it) }),
    Topic(Res.string.notif_events, { it.events }, { copy(events = it) }),
    Topic(Res.string.notif_market_day, { it.marketDay }, { copy(marketDay = it) }),
    Topic(Res.string.notif_pharmacy_morning, { it.pharmacyMorning }, { copy(pharmacyMorning = it) }),
)

@Composable
private fun NotificationSettings(state: ProfileUiState, viewModel: ProfileViewModel) {
    val settings = state.profile?.notificationSettings ?: return
    SectionHeader(stringResource(Res.string.notif_title))
    PushPermission(state, viewModel)
    state.notificationError?.let { InfoBanner(title = apiErrorMessage(it), tone = StatusTone.ERROR) }
    TOPICS.forEach { topic ->
        SwitchRow(stringResource(topic.label), checked = topic.get(settings), onChange = { on ->
            viewModel.setNotification { topic.set(it, on) }
        })
    }
    SwitchRow(stringResource(Res.string.notif_emergency), checked = true, enabled = false, onChange = {})
    Text(
        stringResource(Res.string.notif_emergency_note),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

/** Phone-level permission above the topic switches: without it no topic can reach the phone (K-091). */
@Composable
private fun PushPermission(state: ProfileUiState, viewModel: ProfileViewModel) {
    val permission = rememberNotificationPermission()
    LifecycleResumeEffect(permission) {
        viewModel.checkNotifications(permission)
        onPauseOrDispose { }
    }
    when {
        !state.pushConfigured -> Text(
            stringResource(Res.string.push_not_available),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        state.pushAllowed == false && state.pushRefused -> InfoBanner(
            title = stringResource(Res.string.push_refused),
            tone = StatusTone.INFO,
            actionLabel = stringResource(Res.string.push_open_settings),
            onAction = permission::openSystemSettings,
        )
        state.pushAllowed == false -> InfoBanner(
            title = stringResource(Res.string.push_off_title),
            body = stringResource(Res.string.push_off_body),
            tone = StatusTone.INFO,
            actionLabel = stringResource(Res.string.push_allow),
            onAction = { viewModel.allowNotifications(permission) },
        )
        else -> Unit
    }
}

/** Whole row is one 48dp+ toggle for TalkBack/VoiceOver: "Pazar günü bildirimi, açık". */
@Composable
private fun SwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit, enabled: Boolean = true) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = Sizes.minTouchTarget)
            .toggleable(value = checked, enabled = enabled, role = Role.Switch, onValueChange = onChange),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        Switch(checked = checked, onCheckedChange = null, enabled = enabled)
    }
}

@Composable
private fun Account(state: ProfileUiState, viewModel: ProfileViewModel) {
    SectionHeader(stringResource(Res.string.profile_account_title))
    val saver = rememberFileSaver()
    Text(stringResource(Res.string.profile_export_hint), style = MaterialTheme.typography.bodyMedium)
    SecondaryButton(
        text = stringResource(Res.string.profile_export),
        onClick = { viewModel.downloadData(saver) },
        enabled = !state.isExporting,
        modifier = Modifier.fillMaxWidth(),
    )
    if (state.isExporting) LoadingState(Modifier.heightIn(max = Sizes.buttonHeight))
    when {
        state.exportError != null -> InfoBanner(title = apiErrorMessage(state.exportError!!), tone = StatusTone.ERROR)
        state.exportResult == SaveResult.SAVED -> InfoBanner(title = stringResource(Res.string.profile_export_saved), tone = StatusTone.SUCCESS)
        state.exportResult == SaveResult.FAILED -> InfoBanner(title = stringResource(Res.string.profile_export_failed), tone = StatusTone.ERROR)
    }
    SecondaryButton(
        text = stringResource(Res.string.profile_logout),
        icon = Icons.AutoMirrored.Filled.ExitToApp,
        onClick = viewModel::logout,
        modifier = Modifier.fillMaxWidth(),
    )
    SecondaryButton(
        text = stringResource(Res.string.profile_logout_all),
        icon = Icons.Filled.Lock,
        onClick = viewModel::askLogoutAll,
        modifier = Modifier.fillMaxWidth(),
    )
    OutlinedButton(
        onClick = viewModel::askDelete,
        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
        modifier = Modifier.fillMaxWidth().heightIn(min = Sizes.buttonHeight),
    ) { Text(stringResource(Res.string.profile_delete), style = MaterialTheme.typography.labelLarge) }

    if (state.confirmLogoutAll) {
        AlertDialog(
            onDismissRequest = viewModel::cancelLogoutAll,
            title = { Text(stringResource(Res.string.profile_logout_all_dialog_title)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    Text(stringResource(Res.string.profile_logout_all_dialog_body))
                    state.logoutAllError?.let { Text(apiErrorMessage(it), color = MaterialTheme.colorScheme.error) }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = viewModel::confirmLogoutAll,
                    enabled = !state.isLoggingOutAll,
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                ) { Text(stringResource(Res.string.profile_logout_all_confirm)) }
            },
            dismissButton = {
                TextButton(onClick = viewModel::cancelLogoutAll, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                    Text(stringResource(Res.string.action_cancel))
                }
            },
            icon = { Icon(Icons.Filled.Lock, contentDescription = null) },
        )
    }

    if (state.confirmDelete) {
        AlertDialog(
            onDismissRequest = viewModel::cancelDelete,
            title = { Text(stringResource(Res.string.profile_delete_dialog_title)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    Text(stringResource(Res.string.profile_delete_dialog_body))
                    state.deleteError?.let { Text(apiErrorMessage(it), color = MaterialTheme.colorScheme.error) }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = viewModel::confirmDelete,
                    enabled = !state.isDeleting,
                    colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                ) { Text(stringResource(Res.string.profile_delete_confirm)) }
            },
            dismissButton = {
                TextButton(onClick = viewModel::cancelDelete, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                    Text(stringResource(Res.string.action_cancel))
                }
            },
            icon = { Icon(Icons.Filled.Delete, contentDescription = null) },
        )
    }
}

@Composable
private fun ReadNoticeAgain() {
    var open by rememberSaveable { mutableStateOf(false) }
    TextButton(onClick = { open = !open }, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
        Text(stringResource(Res.string.kvkk_read_again))
    }
    if (open) KvkkText()
}
