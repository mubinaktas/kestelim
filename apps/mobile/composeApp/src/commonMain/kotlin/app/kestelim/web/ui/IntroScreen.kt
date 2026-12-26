package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.resources.Res
import app.kestelim.resources.web_intro_news_body
import app.kestelim.resources.web_intro_news_title
import app.kestelim.resources.web_intro_next
import app.kestelim.resources.web_intro_request_body
import app.kestelim.resources.web_intro_request_title
import app.kestelim.resources.web_intro_services_body
import app.kestelim.resources.web_intro_services_title
import app.kestelim.resources.web_intro_skip
import app.kestelim.resources.web_intro_start
import app.kestelim.resources.web_independent_title
import app.kestelim.resources.web_news_page
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

/** The introduction is shown once, at the first start (K-197). */
class IntroState(private val prefs: KeyValueStore) {
    private val _open = MutableStateFlow(prefs.getString(KEY) == null)
    val open: StateFlow<Boolean> = _open.asStateFlow()

    fun finish() {
        prefs.putString(KEY, "1")
        _open.value = false
    }

    private companion object {
        const val KEY = "web.introSeen"
    }
}

private class IntroPage(val title: StringResource, val body: StringResource, val main: ImageVector, val around: List<ImageVector>)

private val PAGES = listOf(
    IntroPage(Res.string.web_intro_news_title, Res.string.web_intro_news_body, WebIcons.Newspaper, listOf(WebIcons.Campaign, WebIcons.Tender, WebIcons.Event)),
    IntroPage(Res.string.web_intro_services_title, Res.string.web_intro_services_body, WebIcons.Apps, listOf(WebIcons.Payment, WebIcons.Pharmacy, WebIcons.Map)),
    IntroPage(Res.string.web_intro_request_title, Res.string.web_intro_request_body, WebIcons.RequestIcon, listOf(WebIcons.Call, WebIcons.Phonebook, WebIcons.Quiz)),
)

/** What the app is for, in three pages; "Atla" leaves at any time. Says from the start that it is not official. */
@Composable
internal fun IntroScreen(onDone: () -> Unit, modifier: Modifier = Modifier) {
    val pager = rememberPagerState { PAGES.size }
    val scope = rememberCoroutineScope()
    val last = pager.currentPage == PAGES.lastIndex
    Column(
        modifier
            .fillMaxSize()
            .background(Brush.linearGradient(listOf(Color(0xFF0B5F63), KestelWebColors.Main, KestelWebColors.Navy)))
            // Touches must not reach the home page behind.
            .pointerInput(Unit) {}
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(vertical = Spacing.m),
    ) {
        Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.l), verticalAlignment = Alignment.CenterVertically) {
            BrandAssets.Logo(size = 48.dp)
            Spacer(Modifier.width(Spacing.m))
            Column(Modifier.weight(1f)) {
                Text("KESTELİM", style = MaterialTheme.typography.titleLarge, color = Color.White)
                Text(stringResource(Res.string.web_independent_title), style = MaterialTheme.typography.bodySmall, color = Color.White)
            }
            TextButton(onClick = onDone, colors = ButtonDefaults.textButtonColors(contentColor = Color.White), modifier = Modifier.heightIn(min = 48.dp)) {
                Text(stringResource(Res.string.web_intro_skip), style = MaterialTheme.typography.labelLarge)
            }
        }
        HorizontalPager(pager, Modifier.weight(1f)) { i ->
            val page = PAGES[i]
            Column(
                Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = Spacing.xl),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Picture(page)
                Spacer(Modifier.height(36.dp))
                Text(stringResource(page.title), style = MaterialTheme.typography.headlineMedium, color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.semantics { heading() })
                Spacer(Modifier.height(Spacing.m))
                Text(stringResource(page.body), style = MaterialTheme.typography.bodyLarge, color = Color.White, textAlign = TextAlign.Center)
            }
        }
        val position = stringResource(Res.string.web_news_page, "${pager.currentPage + 1}", "${PAGES.size}")
        Row(Modifier.align(Alignment.CenterHorizontally).padding(vertical = Spacing.l).clearAndSetSemantics { contentDescription = position }, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
            repeat(PAGES.size) { i ->
                val on = i == pager.currentPage
                Box(Modifier.height(8.dp).width(if (on) 28.dp else 8.dp).background(Color.White.copy(alpha = if (on) 1f else 0.5f), CircleShape))
            }
        }
        Button(
            onClick = { if (last) onDone() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = KestelWebColors.Main),
            modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.xl).heightIn(min = 56.dp),
        ) { Text(stringResource(if (last) Res.string.web_intro_start else Res.string.web_intro_next), style = MaterialTheme.typography.labelLarge) }
    }
}

@Composable
private fun Picture(page: IntroPage) {
    Box(Modifier.size(248.dp), contentAlignment = Alignment.Center) {
        Box(Modifier.size(232.dp).background(Color.White.copy(alpha = 0.08f), CircleShape))
        Box(Modifier.size(170.dp).background(Color.White.copy(alpha = 0.12f), CircleShape))
        Box(Modifier.size(112.dp).background(Color.White, CircleShape), contentAlignment = Alignment.Center) {
            Icon(page.main, null, tint = KestelWebColors.Main, modifier = Modifier.size(58.dp))
        }
        page.around.zip(listOf(Alignment.TopEnd to Tone.AMBER, Alignment.CenterStart to Tone.GREEN, Alignment.BottomEnd to Tone.RED)).forEach { (icon, place) ->
            Box(Modifier.align(place.first).padding(Spacing.s).size(58.dp).background(place.second.container, CircleShape), contentAlignment = Alignment.Center) {
                Icon(icon, null, tint = place.second.tint, modifier = Modifier.size(30.dp))
            }
        }
    }
}
