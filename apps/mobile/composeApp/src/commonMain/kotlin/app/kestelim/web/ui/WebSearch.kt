package app.kestelim.web.ui

import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.RecentSearches
import app.kestelim.resources.web_search_recent_clear
import app.kestelim.resources.web_search_recent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.resources.web_search
import app.kestelim.resources.web_search_hint
import app.kestelim.resources.web_search_menu
import app.kestelim.resources.web_search_none
import app.kestelim.resources.web_search_quick_menu
import app.kestelim.resources.web_search_site
import app.kestelim.ui.components.apiErrorMessage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.SearchHit
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.stringResource

/** [hits] is null until the first answer for the current words. */
data class SearchState<T>(val query: String = "", val loading: Boolean = false, val hits: List<T>? = null, val error: ApiError? = null)

/**
 * The site's search box (K-193). The site asks on every key press; the app waits until typing pauses, so a word
 * costs the municipality one request. The results stay while a result is open, so going back does not ask again.
 */
class WebSearchViewModel<T>(initial: SearchState<T> = SearchState(), private val search: suspend (String) -> ApiResult<List<T>>) : ViewModel() {
    private val mutable = MutableStateFlow(initial)
    val state: StateFlow<SearchState<T>> = mutable.asStateFlow()
    /** What stands in the box. Read directly, not through [state]: a flow answers a moment late, and in quick typing the cursor then jumps between the letters. */
    var text by mutableStateOf(initial.query)
        private set
    private var job: Job? = null

    fun type(text: String) {
        this.text = text
        val same = text.trim() == mutable.value.query.trim()
        mutable.update { it.copy(query = text) }
        if (!same) ask(PAUSE_MS)
    }

    fun retry() = ask(0)

    private fun ask(pauseMs: Long) {
        job?.cancel()
        val words = mutable.value.query.trim()
        val enough = words.length >= MIN_LENGTH
        mutable.update { it.copy(loading = enough, hits = null, error = null) }
        if (!enough) return
        job = viewModelScope.launch {
            delay(pauseMs)
            val result = search(words)
            mutable.update {
                when (result) {
                    is ApiResult.Success -> it.copy(loading = false, hits = result.value)
                    is ApiResult.Failure -> it.copy(loading = false, error = result.error)
                }
            }
        }
    }

    companion object {
        const val PAUSE_MS = 600L
        const val MIN_LENGTH = 2
    }
}

/** An entry of the app's menus, for the search box. [words]: what it is found by; [place]: shown by [photo], or by a drawing when there is none. */
internal class MenuEntry(val title: String, val icon: ImageVector, val external: Boolean, val words: String = title, val place: MapPlace? = null, val photo: PlacePhoto? = null, val onClick: () -> Unit)

/** [menu] entries whose name matches stand above the site's own results. Under the empty box stands [quickMenu], as in the site's own search panel. */
@Composable
internal fun WebSearchScreen(viewModel: WebSearchViewModel<SearchHit>, modifier: Modifier = Modifier, menu: List<MenuEntry> = emptyList(), recent: RecentSearches? = null, onAsk: (() -> Unit)? = null, quickMenu: @Composable () -> Unit = {}) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val actions = LocalWebActions.current
    val words = recent?.words?.collectAsStateWithLifecycle()?.value.orEmpty()
    // Ready to type when the search opens; not again when the user comes back from a result.
    val focus = remember { FocusRequester() }
    var opened by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        if (recent != null && !opened && state.query.isEmpty()) runCatching { focus.requestFocus() }
        opened = true
    }
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item {
            Row(Modifier.pageSide().padding(top = Spacing.l), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                BackSquare(actions.back)
                Text(stringResource(Res.string.web_search), style = MaterialTheme.typography.headlineSmall, color = KestelWebColors.Main, modifier = Modifier.weight(1f).semantics { heading() })
            }
        }
        padded("field") { SearchField(viewModel.text, viewModel::type, stringResource(Res.string.web_search_hint), focus = focus) }
        val entries = if (state.query.trim().length < WebSearchViewModel.MIN_LENGTH) emptyList() else menu.filter { SearchText.matches(it.words, state.query) }.sortedBy { SearchText.rank(it.title, state.query) }.take(6)
        if (entries.isNotEmpty()) {
            padded("menuTitle") { SectionTitle(stringResource(Res.string.web_search_menu)) }
            padded("menu") { RowGroup(entries) { e ->
                val open = { recent?.add(state.query); e.onClick() }
                if (e.place != null) PlaceRow(e.place, e.title, e.photo, onClick = open) else MenuRow(e.title, e.icon, e.external, onClick = open)
            } }
            padded("siteTitle") { SectionTitle(stringResource(Res.string.web_search_site)) }
        }
        val hits = state.hits
        val error = state.error
        when {
            state.loading -> items(3) { SkeletonCard(Modifier.pageSide()) }
            // The menu has an answer already: the site's silence needs no more than a line.
            error != null && entries.isNotEmpty() -> padded("error") {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Text(stringResource(Res.string.web_search_site_silent), style = MaterialTheme.typography.bodyMedium, color = Grey, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                    NavyButton(stringResource(Res.string.action_retry), onClick = viewModel::retry)
                }
            }
            error != null -> {
                item { LoadError(message = apiErrorMessage(error), onRetry = viewModel::retry) }
                if (onAsk != null) padded("ask") { AskCard(onAsk) }
            }
            hits == null -> {
                if (recent != null && words.isNotEmpty()) {
                    item(key = "recentTitle") { SectionHeader(stringResource(Res.string.web_search_recent), action = stringResource(Res.string.web_search_recent_clear), onSeeAll = recent::clear) }
                    padded("recent") { RowGroup(words) { w -> MenuRow(w, WebIcons.Search, external = false, onClick = { viewModel.type(w) }) } }
                }
                padded { SectionTitle(stringResource(Res.string.web_search_quick_menu)) }
                padded { quickMenu() }
            }
            hits.isEmpty() -> padded {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Text(stringResource(Res.string.web_search_none), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                    if (onAsk != null) AskCard(onAsk)
                }
            }
            else -> rows(hits, key = { it.url }) { hit ->
                HitCard(hit, onClick = { recent?.add(state.query); actions.open(hit.url, hit.title, null) }, modifier = Modifier.pageSide())
            }
        }
    }
}

/** The way on when the search has no answer: it works without the site. */
@Composable
private fun AskCard(onClick: () -> Unit) = PromoCard(stringResource(Res.string.web_ask), stringResource(Res.string.web_ask_sub), WebIcons.Chat, onClick = onClick, external = false)

/** A result as the site lists it: picture (or the arrow it uses for plain pages), title, section name. */
@Composable
private fun HitCard(hit: SearchHit, onClick: () -> Unit, modifier: Modifier = Modifier) {
    WebCard(onClick = onClick, modifier = modifier, padding = PaddingValues(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Box(Modifier.size(width = 104.dp, height = 72.dp).clip(RoundedCornerShape(12.dp)).background(KestelWebColors.Tint), contentAlignment = Alignment.Center) {
                if (hit.imageUrl != null) NewsPhoto(hit.imageUrl, Modifier.matchParentSize())
                else Icon(WebIcons.SubArrow, null, tint = KestelWebColors.Main, modifier = Modifier.size(32.dp))
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(hit.title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                if (hit.section.isNotBlank()) Text(hit.section, style = MaterialTheme.typography.bodySmall, color = Color(0xFF56616C))
            }
        }
    }
}
