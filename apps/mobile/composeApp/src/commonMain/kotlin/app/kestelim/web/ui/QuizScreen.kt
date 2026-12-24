package app.kestelim.web.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconToggleButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.*
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.TourismMap
import app.kestelim.web.source.Visited
import org.jetbrains.compose.resources.stringResource
import kotlin.random.Random

internal class PhotoQuestion(val photo: PlacePhoto, val answer: MapPlace, val choices: List<MapPlace>)

/** "Burası neresi?": a photo and four villages (K-235). Everything comes from the photos of the places' own pages. */
internal object PhotoQuiz {
    const val LENGTH = 10

    /** These show the same lake. */
    private val ALIKE = setOf("Gölbaşı", "Turan")

    /** The town's neighbourhoods stay out: the castle is both "Kale" and "Kestel Merkez". */
    private val pool = TourismMap.PLACES.associateWith { p -> PlacePhotos.of(p).filter { !it.isFromAbove } }.filterValues { it.isNotEmpty() }

    /** [LENGTH] photos, each of another place. */
    fun round(random: Random): List<PhotoQuestion> = pool.keys.shuffled(random).take(LENGTH).map { answer ->
        val wrong = (pool.keys - answer).filter { answer.name !in ALIKE || it.name !in ALIKE }.shuffled(random).take(3)
        PhotoQuestion(pool.getValue(answer).random(random), answer, (wrong + answer).shuffled(random))
    }
}

private val Right = Color(0xFF12873A)
private val Wrong = Color(0xFFB3261E)

@Composable
internal fun QuizScreen(visited: Visited, modifier: Modifier = Modifier, seed: Int = Random.nextInt(), onPlace: (MapPlace) -> Unit = {}) {
    var game by rememberSaveable { mutableIntStateOf(seed) }
    var at by rememberSaveable { mutableIntStateOf(0) }
    var chosen by rememberSaveable { mutableIntStateOf(-1) }
    var points by rememberSaveable { mutableIntStateOf(0) }
    val round = remember(game) { PhotoQuiz.round(Random(game)) }
    val best by visited.best.collectAsStateWithLifecycle()
    fun next() { at++; chosen = -1; if (at == round.size) visited.scored(points) }
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_quiz)) }
        val question = round.getOrNull(at)
        if (question == null) padded("end") {
            WebCard(onClick = null) {
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    Text("$points / ${round.size}", style = MaterialTheme.typography.displayMedium, color = KestelWebColors.Teal)
                    Text(
                        stringResource(if (points >= 9) Res.string.web_quiz_top else if (points >= 6) Res.string.web_quiz_good else Res.string.web_quiz_more),
                        style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, textAlign = TextAlign.Center,
                    )
                    Text(stringResource(Res.string.web_quiz_best, "$best"), style = MaterialTheme.typography.bodyMedium, color = Grey)
                    NavyButton(stringResource(Res.string.web_quiz_again), onClick = { game = Random.nextInt(); at = 0; chosen = -1; points = 0 }, icon = WebIcons.Play)
                }
            }
        } else {
            padded("progress") {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(stringResource(Res.string.web_quiz_number, "${at + 1}", "${round.size}"), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                    Text(stringResource(Res.string.web_quiz_points, "$points"), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Teal)
                }
                Bar(at.toFloat() / round.size, Modifier.padding(top = 6.dp))
            }
            padded("photo$at") {
                var failed by remember(question) { mutableStateOf(false) }
                val told = stringResource(Res.string.web_quiz_photo)
                if (failed) WebCard(onClick = null) {
                    Text(stringResource(Res.string.web_quiz_no_photo), style = MaterialTheme.typography.bodyLarge)
                    NavyButton(stringResource(Res.string.web_quiz_next), onClick = ::next, modifier = Modifier.padding(top = Spacing.m))
                } else RemoteImage(
                    question.photo.url, told, Modifier.fillMaxWidth().aspectRatio(1.5f).clip(RoundedCornerShape(16.dp)).background(KestelWebColors.Tint),
                    alignment = if (question.photo.top) Alignment.TopCenter else Alignment.Center, onError = { failed = true },
                )
            }
            question.choices.chunked(2).forEachIndexed { r, pair ->
                padded("choices$r") {
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        pair.forEachIndexed { c, place ->
                            val index = r * 2 + c
                            Choice(place.name, done = chosen >= 0, right = place == question.answer, mine = chosen == index, Modifier.weight(1f)) {
                                chosen = index
                                if (place == question.answer) points++
                            }
                        }
                    }
                }
            }
            if (chosen >= 0) padded("told") {
                val right = question.choices[chosen] == question.answer
                WebCard(onClick = null) {
                    Column(Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
                        Text(stringResource(if (right) Res.string.web_quiz_right else Res.string.web_quiz_wrong, question.answer.name), style = MaterialTheme.typography.titleMedium, color = if (right) Right else Wrong)
                        Text(question.photo.shows, style = MaterialTheme.typography.bodyLarge)
                        question.photo.credit?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = Grey) }
                    }
                    NavyButton(stringResource(if (at + 1 == round.size) Res.string.web_quiz_finish else Res.string.web_quiz_next), onClick = ::next, modifier = Modifier.padding(top = Spacing.m))
                    NavyButton(stringResource(Res.string.web_quiz_place, question.answer.name), onClick = { onPlace(question.answer) }, modifier = Modifier.padding(top = Spacing.s), container = KestelWebColors.Teal)
                }
            }
        }
    }
}

@Composable
private fun Bar(part: Float, modifier: Modifier = Modifier) =
    LinearProgressIndicator(progress = { part }, modifier = modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)), color = KestelWebColors.Teal, trackColor = KestelWebColors.Tint, drawStopIndicator = {})

@Composable
private fun Choice(name: String, done: Boolean, right: Boolean, mine: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val ground = if (done && right) Right else if (done && mine) Wrong else Color.White
    val ink = if (ground == Color.White) KestelWebColors.Navy else Color.White
    Row(
        modifier.clip(RoundedCornerShape(12.dp)).background(ground).clickable(enabled = !done, role = Role.Button, onClick = onClick).heightIn(min = 56.dp).padding(horizontal = Spacing.m, vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center,
    ) {
        // Not by colour alone.
        if (done && (right || mine)) Icon(if (right) WebIcons.Check else WebIcons.Clear, null, tint = ink, modifier = Modifier.padding(end = 6.dp).size(20.dp))
        Text(name, style = MaterialTheme.typography.titleMedium, color = ink, textAlign = TextAlign.Center)
    }
}

/** "Gezdiğim Yerler": which of Kestel's villages and neighbourhoods the user has seen; marked by hand, no location is read (K-235). */
@Composable
internal fun VisitedScreen(visited: Visited, modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}) {
    val seen by visited.names.collectAsStateWithLifecycle()
    val all = MyPlace.CHOICES
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") { PageHeader(stringResource(Res.string.web_item_visited)) }
        padded("sum") {
            WebCard(onClick = null) {
                Text("${seen.size} / ${all.size}", style = MaterialTheme.typography.displaySmall, color = KestelWebColors.Teal)
                Text(
                    stringResource(when { seen.isEmpty() -> Res.string.web_visited_none; seen.size == all.size -> Res.string.web_visited_all; else -> Res.string.web_visited_some }),
                    style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(bottom = Spacing.m),
                )
                Bar(seen.size.toFloat() / all.size)
            }
        }
        padded("places") {
            RowGroup(all, inset = 98.dp) { place ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        Modifier.weight(1f).clickable(role = Role.Button) { onPlace(place) }.heightIn(min = 72.dp).padding(start = 14.dp, top = Spacing.s, bottom = Spacing.s),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        PlacePicture(place, Modifier.size(70.dp, 56.dp).clip(RoundedCornerShape(10.dp)))
                        Text(place.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
                    }
                    val label = stringResource(Res.string.web_visited_mark, place.name)
                    IconToggleButton(place.name in seen, onCheckedChange = { visited.toggle(place) }, modifier = Modifier.padding(horizontal = Spacing.s).size(48.dp).semantics { contentDescription = label }) {
                        val on = place.name in seen
                        Icon(WebIcons.Check, null, tint = if (on) Color.White else Color(0xFF8A97A3), modifier = Modifier.background(if (on) Right else KestelWebColors.Tint, RoundedCornerShape(50)).padding(7.dp).size(22.dp))
                    }
                }
            }
        }
    }
}
