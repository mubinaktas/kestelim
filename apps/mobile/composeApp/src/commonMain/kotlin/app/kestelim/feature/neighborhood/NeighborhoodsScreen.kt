package app.kestelim.feature.neighborhood

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.core.ExternalLinks
import app.kestelim.data.localinfo.LocalInfoRepository
import app.kestelim.data.localinfo.NeighborhoodDto
import app.kestelim.resources.Res
import app.kestelim.resources.muhtar_address
import app.kestelim.resources.muhtar_call_cd
import app.kestelim.resources.muhtar_missing
import app.kestelim.resources.muhtar_name
import app.kestelim.resources.neighborhoods_empty
import app.kestelim.resources.neighborhoods_no_match
import app.kestelim.resources.neighborhoods_search
import app.kestelim.resources.neighborhoods_title
import app.kestelim.resources.offline_saved_body
import app.kestelim.resources.offline_saved_title
import app.kestelim.resources.pharmacy_call
import app.kestelim.ui.components.EmptyState
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.LoadingState
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.StatusTone
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.components.relativeDateTime
import app.kestelim.ui.state.CachedContentViewModel
import app.kestelim.ui.theme.Spacing
import kotlin.time.Clock
import org.jetbrains.compose.resources.stringResource

data class Neighborhood(
    val id: String,
    val name: String,
    val muhtarName: String?,
    val muhtarPhone: String?,
    val muhtarAddress: String?,
) {
    val hasMuhtarInfo: Boolean get() = muhtarName != null || muhtarPhone != null || muhtarAddress != null
}

object NeighborhoodSearch {
    /** Case- and dot-insensitive Turkish match: "ahmet" finds "Ahmet Vefik Paşa", "i" finds "İ". */
    fun matches(n: Neighborhood, query: String): Boolean {
        val q = fold(query.trim())
        return q.isEmpty() || fold(n.name).contains(q) || n.muhtarName?.let { fold(it).contains(q) } == true
    }

    fun fold(text: String): String = buildString {
        text.forEach { c ->
            append(
                when (c) {
                    'İ', 'I', 'ı' -> 'i'
                    'Ş', 'ş' -> 's'
                    'Ğ', 'ğ' -> 'g'
                    'Ü', 'ü' -> 'u'
                    'Ö', 'ö' -> 'o'
                    'Ç', 'ç' -> 'c'
                    else -> c.lowercaseChar()
                },
            )
        }
    }
}

class NeighborhoodsViewModel(repository: LocalInfoRepository, clock: Clock) :
    CachedContentViewModel<List<NeighborhoodDto>, List<Neighborhood>>(
        clock = clock,
        load = repository::neighborhoods,
        // The API already sorts by Turkish alphabet; keep its order.
        map = { list -> list.map { Neighborhood(it.id, it.name, it.muhtar?.name, it.muhtar?.phone, it.muhtar?.address) } },
    )

/** Muhtar directory (CLAUDE.md §6.7): neighbourhood → muhtar name, phone, address. */
@Composable
fun NeighborhoodsScreen(viewModel: NeighborhoodsViewModel, onBack: (() -> Unit)?, onCallAlternative: (() -> Unit)?) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var query by rememberSaveable { mutableStateOf("") }
    val uriHandler = LocalUriHandler.current

    ScreenScaffold(title = stringResource(Res.string.neighborhoods_title), onBack = onBack) { padding ->
        val list = state.content
        val now = state.now
        when {
            list != null && now != null -> LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(Spacing.l),
                verticalArrangement = Arrangement.spacedBy(Spacing.m),
            ) {
                state.offlineSavedAt?.let { savedAt ->
                    item {
                        InfoBanner(
                            title = stringResource(Res.string.offline_saved_title),
                            body = stringResource(Res.string.offline_saved_body, relativeDateTime(savedAt, now)),
                            tone = StatusTone.INFO,
                        )
                    }
                }
                item {
                    OutlinedTextField(
                        value = query,
                        onValueChange = { query = it.take(40) },
                        label = { Text(stringResource(Res.string.neighborhoods_search)) },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                val filtered = list.filter { NeighborhoodSearch.matches(it, query) }
                if (list.isEmpty()) {
                    item { EmptyState(stringResource(Res.string.neighborhoods_empty)) }
                } else if (filtered.isEmpty()) {
                    item { EmptyState(stringResource(Res.string.neighborhoods_no_match)) }
                }
                items(filtered, key = { it.id }) { n ->
                    NeighborhoodCard(n, onCall = { phone -> runCatching { uriHandler.openUri(ExternalLinks.tel(phone)) } })
                }
            }
            state.isLoading -> LoadingState(Modifier.padding(padding))
            else -> state.error?.let { error ->
                ErrorState(
                    message = apiErrorMessage(error),
                    onRetry = viewModel::refresh,
                    onCallAlternative = onCallAlternative,
                    modifier = Modifier.padding(padding),
                )
            }
        }
    }
}

@Composable
private fun NeighborhoodCard(n: Neighborhood, onCall: (String) -> Unit) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(n.name, style = MaterialTheme.typography.titleMedium)
            if (!n.hasMuhtarInfo) {
                Text(
                    stringResource(Res.string.muhtar_missing),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            n.muhtarName?.let { Text(stringResource(Res.string.muhtar_name, it), style = MaterialTheme.typography.bodyLarge) }
            n.muhtarAddress?.let { Text(stringResource(Res.string.muhtar_address, it), style = MaterialTheme.typography.bodyMedium) }
            n.muhtarPhone?.let { phone ->
                val cd = stringResource(Res.string.muhtar_call_cd, n.name, phone)
                SecondaryButton(
                    text = stringResource(Res.string.pharmacy_call) + " · " + phone,
                    icon = Icons.Filled.Call,
                    onClick = { onCall(phone) },
                    modifier = Modifier.semantics { contentDescription = cd },
                )
            }
        }
    }
}
