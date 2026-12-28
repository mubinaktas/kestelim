package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.kestelim.resources.*
import app.kestelim.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.stringResource

/** A question and its answer; null while it is looked up. */
internal class Turn(val id: Int, val question: String, val answer: AskAnswer?)

/** The talk lives as long as the screen stays in the app's history; it is not written down anywhere. */
internal class AskViewModel(private val ask: suspend (String) -> AskAnswer) : ViewModel() {
    private val mutable = MutableStateFlow(emptyList<Turn>())
    val turns: StateFlow<List<Turn>> = mutable.asStateFlow()
    private var count = 0

    fun ask(question: String) {
        val asked = question.trim().take(MAX_LENGTH)
        if (asked.isEmpty() || mutable.value.lastOrNull()?.let { it.answer == null } == true) return
        val id = count++
        mutable.update { (it + Turn(id, asked, null)).takeLast(MAX_TURNS) }
        viewModelScope.launch {
            val answer = try {
                ask.invoke(asked)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                AskAnswer("Bir sorun oldu, yeniden sorar mısınız?", sure = false)
            }
            mutable.update { all -> all.map { if (it.id == id) Turn(id, asked, answer) else it } }
        }
    }

    fun clear() = mutable.update { emptyList() }

    private companion object {
        const val MAX_LENGTH = 200
        const val MAX_TURNS = 30
    }
}

/** "Kestelim’e Sor" (K-271). [menu]: what is offered when there is no answer. */
@Composable
internal fun AskScreen(viewModel: AskViewModel, menu: List<MenuEntry>, onLink: (GuideLink) -> Unit, modifier: Modifier = Modifier) {
    val turns by viewModel.turns.collectAsStateWithLifecycle()
    val list = rememberLazyListState()
    val last = turns.lastOrNull()
    var browse by rememberSaveable { mutableStateOf(false) }
    // The newest question to the top, its answer under it.
    LaunchedEffect(last?.id, last?.answer) { if (last != null) list.animateScrollToItem(HEAD + turns.size - 1) }
    Column(modifier.fillMaxSize().imePadding()) {
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = list, contentPadding = PaddingValues(bottom = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.l)) {
            item(key = "header") { PageHeader(stringResource(Res.string.web_ask)) }
            padded("hello") {
                Bubble {
                    Text(stringResource(Res.string.web_ask_hello), style = MaterialTheme.typography.bodyLarge)
                    Text(stringResource(Res.string.web_ask_private), style = MaterialTheme.typography.bodySmall, color = Grey)
                }
            }
            rows(turns, key = { "turn-${it.id}" }) { t -> TurnCard(t, menu, onLink) }
            // What else can be asked: all at first, afterwards what has not been asked yet.
            if (last == null) padded("examples") { Examples(Asker.EXAMPLES, viewModel::ask) }
            else if (last.answer != null) padded("examples") { Examples(remember(last.id, turns.size) { Asker.next(last.answer, turns.map { it.question }) }, viewModel::ask) }
            if (last == null || browse) padded("groups") { Groups(onAsk = { browse = false; viewModel.ask(it) }) }
            if (last?.answer != null) padded("clear") {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    if (!browse) TextButton(onClick = { browse = true }) { Text(stringResource(Res.string.web_ask_topics), color = KestelWebColors.Main) }
                    TextButton(onClick = { browse = false; viewModel.clear() }) { Text(stringResource(Res.string.web_ask_clear), color = Grey) }
                }
            }
        }
        AskBar { browse = false; viewModel.ask(it) }
    }
}

/** The header and the greeting stand before the first question. */
private const val HEAD = 2

@Composable
private fun TurnCard(t: Turn, menu: List<MenuEntry>, onLink: (GuideLink) -> Unit) {
    val you = stringResource(Res.string.web_ask_you)
    Column(Modifier.pageSide().fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.CenterEnd) {
            Text(
                t.question, style = MaterialTheme.typography.bodyLarge, color = Color.White,
                modifier = Modifier.widthIn(max = 320.dp).background(KestelWebColors.Main, RoundedCornerShape(18.dp, 18.dp, 4.dp, 18.dp)).padding(horizontal = Spacing.l, vertical = Spacing.m)
                    .semantics { contentDescription = "$you: ${t.question}" },
            )
        }
        val a = t.answer
        Bubble(Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
            if (a == null) Text(stringResource(Res.string.web_ask_thinking), style = MaterialTheme.typography.bodyLarge, color = Grey)
            else Answer(t.question, a, menu, onLink)
        }
    }
}

@Composable
private fun Answer(question: String, a: AskAnswer, menu: List<MenuEntry>, onLink: (GuideLink) -> Unit) {
    a.title?.let { Text(it, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() }) }
    SelectionContainer { Text(remember(a.text) { stepsInBold(a.text) }, style = MaterialTheme.typography.bodyLarge) }
    a.papers.ifEmpty { null }?.let { papers ->
        Text(stringResource(Res.string.web_ask_papers), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) { papers.forEach { p ->
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                    Icon(WebIcons.Check, null, tint = Color(0xFF0B6B5C), modifier = Modifier.size(20.dp))
                    Text(p, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                }
            } }
    }
    if (!a.sure) {
        val near = remember(question, menu) { nearestEntries(question, menu) }
        if (near.isNotEmpty()) {
            Text(stringResource(Res.string.web_ask_near), style = MaterialTheme.typography.bodyMedium)
            Column { near.forEach { MenuRow(it.title, it.icon, it.external, onClick = it.onClick) } }
        }
    }
    a.links.forEachIndexed { i, l -> LinkButton(l, first = i == 0, onLink) }
}

private val STEP = Regex("""^\d+\. .+$""", RegexOption.MULTILINE)

/** "1. …" lines are the names of steps. */
private fun stepsInBold(text: String): AnnotatedString = buildAnnotatedString {
    append(text)
    STEP.findAll(text).forEach { addStyle(SpanStyle(fontWeight = FontWeight.Bold, color = KestelWebColors.Navy), it.range.first, it.range.last + 1) }
}

/** The first way onward is the filled button, the others are quieter. */
@Composable
internal fun LinkButton(link: GuideLink, first: Boolean, onLink: (GuideLink) -> Unit) {
    val icon = when { link.to.startsWith("tel:") -> WebIcons.Call; link.to.startsWith("https:") && Routes.forUrl(link.to) == null -> WebIcons.OpenInNew; else -> WebIcons.Chevron }
    if (first) return NavyButton(link.label, onClick = { onLink(link) }, icon = icon)
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(KestelWebColors.Tint).clickable(role = Role.Button) { onLink(link) }.heightIn(min = 48.dp).padding(horizontal = Spacing.l, vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        Text(link.label, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, modifier = Modifier.weight(1f))
        Icon(icon, null, tint = KestelWebColors.Main, modifier = Modifier.size(20.dp))
    }
}

@Composable
private fun Bubble(modifier: Modifier = Modifier, content: @Composable () -> Unit) = Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
    IconBadge(WebIcons.Chat, size = 36.dp, container = KestelWebColors.Main, tint = Color.White)
    WebCard(onClick = null, modifier = Modifier.weight(1f)) { Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) { content() } }
}

/** Every subject with its questions, one open at a time (K-272). */
@Composable
private fun Groups(onAsk: (String) -> Unit) {
    var open by rememberSaveable { mutableStateOf<AskGroup?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Text(stringResource(Res.string.web_ask_topics), style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, modifier = Modifier.semantics { heading() })
        WebCard(onClick = null, padding = PaddingValues(0.dp)) {
            AskGroup.entries.forEachIndexed { i, g ->
                val on = open == g
                if (i > 0) HorizontalDivider(Modifier.padding(start = 64.dp), color = Color(0xFFE6EBF1))
                Row(
                    Modifier.fillMaxWidth().clickable(role = Role.Button) { open = if (on) null else g }.semantics { if (on) collapse { open = null; true } else expand { open = g; true } }.heightIn(min = 56.dp).padding(horizontal = Spacing.m, vertical = Spacing.s),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m),
                ) {
                    IconBadge(g.icon, size = 40.dp)
                    Text(g.title, style = MaterialTheme.typography.bodyLarge, color = KestelWebColors.Text, modifier = Modifier.weight(1f))
                    Icon(WebIcons.ExpandMore, null, tint = KestelWebColors.Main, modifier = Modifier.size(24.dp).rotate(if (on) 180f else 0f))
                }
                if (on) Column(Modifier.background(KestelWebColors.Page).padding(vertical = Spacing.xs)) {
                    g.questions.forEach { q ->
                        Row(
                            Modifier.fillMaxWidth().clickable(role = Role.Button) { onAsk(q) }.heightIn(min = 48.dp).padding(start = 64.dp, end = Spacing.m, top = Spacing.s, bottom = Spacing.s),
                            verticalAlignment = Alignment.CenterVertically,
                        ) { Text(q, style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Navy) }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Examples(questions: List<String>, onAsk: (String) -> Unit) = FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
    questions.forEach { q ->
        Box(
            Modifier.clip(RoundedCornerShape(22.dp)).background(KestelWebColors.Tint).clickable(role = Role.Button) { onAsk(q) }.heightIn(min = 44.dp).padding(horizontal = Spacing.l, vertical = Spacing.s),
            contentAlignment = Alignment.Center,
        ) { Text(q, style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Navy) }
    }
}

@Composable
private fun AskBar(onAsk: (String) -> Unit) {
    val field = rememberTextFieldState()
    val hint = stringResource(Res.string.web_ask_hint)
    val focus = LocalFocusManager.current
    // The keyboard goes with the question: the answer needs the room.
    fun send() { if (field.text.isNotBlank()) { onAsk(field.text.toString()); field.clearText() }; focus.clearFocus() }
    Row(Modifier.fillMaxWidth().background(Color.White).padding(horizontal = Spacing.m, vertical = Spacing.s), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        OutlinedTextField(
            state = field, placeholder = { Text(hint) }, lineLimits = TextFieldLineLimits.SingleLine, shape = RoundedCornerShape(24.dp),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send), onKeyboardAction = { send() },
            colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = Color(0xFFC3CEDA)),
            modifier = Modifier.weight(1f).semantics { contentDescription = hint },
        )
        IconButton(onClick = ::send, modifier = Modifier.size(48.dp).background(KestelWebColors.Main, RoundedCornerShape(24.dp))) {
            Icon(WebIcons.Up, stringResource(Res.string.web_ask_send), tint = Color.White)
        }
    }
}
