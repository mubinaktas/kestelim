package app.kestelim.feature.emergency

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.core.time.KestelTime
import app.kestelim.data.localinfo.EmergencyContactDto
import app.kestelim.data.localinfo.LocalInfoRepository
import app.kestelim.resources.Res
import app.kestelim.resources.contact_call_cd
import app.kestelim.resources.contact_checked
import app.kestelim.resources.contacts_empty
import app.kestelim.resources.contacts_title
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_call
import app.kestelim.ui.components.EmergencyCallout
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.state.CachedContentViewModel
import app.kestelim.ui.theme.Spacing
import kotlin.time.Clock
import kotlin.time.Instant
import org.jetbrains.compose.resources.stringResource

data class EmergencyContact(
    val id: String,
    val name: String,
    val number: String,
    val category: String,
    val sortOrder: Int,
    val source: String?,
    val checkedAt: Instant?,
)

class EmergencyContactsViewModel(repository: LocalInfoRepository, clock: Clock) :
    CachedContentViewModel<List<EmergencyContactDto>, List<EmergencyContact>>(
        clock = clock,
        load = repository::emergencyContacts,
        map = { list ->
            list.map {
                EmergencyContact(it.id, it.name, it.number, it.category, it.sortOrder, it.source, it.sourceCheckedAt?.let(Instant::parse))
            }.sortedWith(compareBy({ it.sortOrder }, { it.name }))
        },
    )

/**
 * Emergency and important numbers (CLAUDE.md §6.7, K-024). The 112 box is fixed in the app and
 * always shown first, even offline and before the list loads.
 */
@Composable
fun EmergencyContactsScreen(viewModel: EmergencyContactsViewModel, onBack: (() -> Unit)?) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    ScreenScaffold(title = stringResource(Res.string.contacts_title), onBack = onBack) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(Spacing.l),
            verticalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            item { EmergencyCallout() }
            val contacts = state.content
            val now = state.now
            when {
                contacts != null && now != null -> {
                    state.offlineSavedAt?.let { savedAt ->
                        item {
                            InfoBanner(
                                title = stringResource(Res.string.offline_saved_title),
                                body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                                tone = StatusTone.INFO,
                            )
                        }
                    }
                    if (contacts.isEmpty()) item { EmptyState(stringResource(Res.string.contacts_empty)) }
                    items(contacts, key = { it.id }) { contact ->
                        ContactCard(contact, onCall = { runCatching { uriHandler.openUri(ExternalLinks.tel(contact.number)) } })
                    }
                }
                state.isLoading -> item { LoadingState() }
                else -> state.error?.let { error ->
                    // No phone alternative here: this *is* the list of phone numbers; 112 is above.
                    item { ErrorState(message = apiErrorMessage(error), onRetry = viewModel::refresh) }
                }
            }
        }
    }
}

@Composable
private fun ContactCard(contact: EmergencyContact, onCall: () -> Unit) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.padding(Spacing.l),
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(contact.name, style = MaterialTheme.typography.titleMedium)
                Text(contact.number, style = MaterialTheme.typography.headlineSmall)
                contact.checkedAt?.let {
                    Text(
                        stringResource(Res.string.contact_checked, KestelTime.ddmmyyyy(KestelTime.date(it))),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            val cd = stringResource(Res.string.contact_call_cd, contact.name, contact.number)
            PrimaryButton(
                text = stringResource(Res.string.pharmacy_call),
                icon = Icons.Filled.Call,
                onClick = onCall,
                modifier = Modifier.semantics { contentDescription = cd },
            )
        }
    }
}
