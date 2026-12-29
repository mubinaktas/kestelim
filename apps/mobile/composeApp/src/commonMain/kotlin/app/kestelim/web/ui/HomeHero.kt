package app.kestelim.web.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.graphics.drawscope.inset
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.kestelim.resources.*
import app.kestelim.resources.Res
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import app.kestelim.web.source.Occasion
import app.kestelim.web.source.Sky
import app.kestelim.web.source.Weather
import kotlinx.datetime.LocalDate
import kotlinx.datetime.isoDayNumber
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/* The head of the home page (K-285): the day, a greeting and the weather over Kestel's castle, drawn as the sky is now. */

/** What the head shows of the weather; null fields where nothing could be read. */
internal class HeroSky(val sky: Sky?, val night: Boolean, val now: Int? = null, val high: Int? = null, val low: Int? = null)

/** The coming day's highest and lowest as well: of a day half gone the service gives only the rest. */
internal fun heroSky(weather: Weather?, nowMs: Long, hour: Int): HeroSky {
    val at = weather?.at(nowMs) ?: return HeroSky(null, hour !in 7..18)
    val coming = weather.hours.filter { it.ms in at.ms..nowMs + 24 * 3_600_000L }.map { round(it.temp) }
    return HeroSky(at.sky, at.night || at.symbol?.endsWith("_day") == false && hour !in 7..18, round(at.temp), coming.max(), coming.min())
}

/** What every tab's head shows and leads to. */
internal class Head(val sky: HeroSky = HeroSky(null, false), val hour: Int = 12, val onWeather: () -> Unit = {}, val onSearch: () -> Unit = {}, val onMenu: () -> Unit = {})

/** The default is for a screen that is drawn alone. */
internal val LocalHead = staticCompositionLocalOf { Head() }

private fun round(t: Double) = kotlin.math.round(t).toInt()

internal fun greeting(hour: Int): StringResource = when (hour) {
    in 5..10 -> Res.string.web_hello_morning
    in 11..17 -> Res.string.web_hello_day
    in 18..21 -> Res.string.web_hello_evening
    else -> Res.string.web_hello_night
}

/**
 * The head of the home page. It stays while the page is read downwards (K-289): it grows smaller with the page, the picture
 * keeps standing on its lower edge, the large words fade and the small ones come. [gone] is how far the page has moved, in
 * pixels; [height] is the room the whole head needs, kept by the page;
 * [onHeight] tells it. Only the words that show are there, for a finger and a screen reader alike.
 */
@Composable
internal fun HomeHero(date: LocalDate, occasion: Occasion?, onEndTrial: (() -> Unit)?, gone: () -> Float, height: () -> Int, onHeight: (Int) -> Unit, modifier: Modifier = Modifier) {
    val sky = LocalHead.current.sky
    val time = fallTime(sky, moves = occasion == null)
    val slim = with(LocalDensity.current) { WindowInsets.statusBars.getTop(this) + SLIM.roundToPx() }
    // 0: the whole head, 1: as small as it gets.
    val done = { val way = height() - slim; if (way <= 0) 0f else (gone() / way).coerceIn(0f, 1f) }
    val small by remember(slim) { derivedStateOf { done() >= TURN } }
    CompositionLocalProvider(LocalContentColor provides Color.White) {
        Layout(
            content = {
                if (occasion == null) Canvas(Modifier.fillMaxSize()) {
                    // The upper part of the sky goes; the town with its castle steps back to the middle and into the dusk.
                    val far = done()
                    inset(0f, size.height - maxOf(height().toFloat(), size.height), 0f, 0f) { homeScene(sky, time.value, 1f - (1f - SMALL_TOWN) * far, aside = 17.dp.toPx() * far) }
                    // Late: the colours last nearly to the end.
                    dusk(far * far * far)
                } else Box(Modifier.fillMaxSize().background(occasion.look.bar()))
                if (small) SlimWords() else HeroWords(date, occasion, onEndTrial)
            },
            modifier = modifier.fillMaxWidth().clip(RoundedCornerShape(bottomStart = 30.dp, bottomEnd = 30.dp)).background(KestelWebColors.Navy),
        ) { (scene, words), limits ->
            val said = words.measure(limits.copy(minHeight = 0, maxHeight = Constraints.Infinity))
            if (!small) onHeight(said.height)
            val whole = if (small) height() else said.height
            val now = (whole - gone()).toInt().coerceIn(minOf(slim, whole), whole)
            val behind = scene.measure(Constraints.fixed(limits.maxWidth, now))
            layout(limits.maxWidth, now) {
                behind.place(0, 0)
                said.placeWithLayer(0, now - said.height) { alpha = if (small) (done() - TURN) / (1f - TURN) else 1f - done() / TURN }
            }
        }
    }
}

/** The head at its smallest, under the status bar; and where the small words take over from the large ones. */
private val SLIM = 74.dp
private const val TURN = 0.6f

/** The size of the town behind a small head. */
private const val SMALL_TOWN = 0.46f

/** The dark that makes the small words readable over the town; the lower edge keeps a little light. */
private fun DrawScope.dusk(much: Float) = drawRect(Brush.verticalGradient(0f to DUSK.copy(alpha = 0.74f * much), 0.55f to DUSK.copy(alpha = 0.58f * much), 0.80f to DUSK.copy(alpha = 0.32f * much), 1f to DUSK.copy(alpha = 0.18f * much)))
private val DUSK = Color(0xFF14284C)

@Composable
private fun HeroWords(date: LocalDate, occasion: Occasion?, onEndTrial: (() -> Unit)?) {
    val head = LocalHead.current
    val sky = head.sky
    Column {
        Column(Modifier.windowInsetsPadding(WindowInsets.statusBars).pageSide().padding(top = 14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(Modifier.weight(1f).semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) { CappedFontScale(1.25f) { BrandAssets.Logo(size = 46.dp); BrandName() } }
                HeadButtons(head)
            }
            Row(Modifier.padding(top = 20.dp), verticalAlignment = Alignment.Top) {
                CappedFontScale(1.5f) {
                    Column(Modifier.weight(1f)) {
                        val day = stringArrayResource(Res.array.web_weekdays).getOrNull(date.dayOfWeek.isoDayNumber - 1)
                        val month = stringArrayResource(Res.array.web_months).getOrNull(date.month.ordinal)
                        if (day != null && month != null) Text(capitals(stringResource(Res.string.web_hello_date, day, date.day.toString(), month)), style = MaterialTheme.typography.labelMedium.copy(letterSpacing = 1.4.sp), fontWeight = FontWeight.Medium, color = Color.White.copy(alpha = 0.86f), modifier = Modifier.padding(bottom = 4.dp))
                        Text(stringResource(greeting(head.hour)), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Color.White, modifier = Modifier.semantics { heading() })
                    }
                    if (sky.now != null) HeroWeather(sky, head.onWeather)
                }
            }
        }
        if (occasion == null) Spacer(Modifier.height(106.dp)) else OccasionBanner(occasion, trial = onEndTrial != null, onClose = { onEndTrial?.invoke() })
    }
}

/** How far what falls from the sky has come; it stands still on a phone set to show less motion. */
@Composable
private fun fallTime(sky: HeroSky, moves: Boolean): State<Float> =
    if (moves && sky.sky in listOf(Sky.RAIN, Sky.SLEET, Sky.SNOW, Sky.STORM) && !prefersLessMotion()) rememberFall(if (sky.sky == Sky.SNOW) 9_000 else 1_600) else remember { mutableFloatStateOf(0.35f) }

@Composable
private fun HeadButtons(head: Head) {
    HeroButton(WebIcons.Search, stringResource(Res.string.web_cd_search), head.onSearch)
    HeroButton(WebIcons.Menu, stringResource(Res.string.web_cd_menu), head.onMenu)
}

/** The head of the other tabs: the same sky and town behind the page's name; it stays while the page moves. */
@Composable
internal fun TabHead(title: String, line: String) {
    val head = LocalHead.current
    val occasion = LocalOccasion.current
    val time = fallTime(head.sky, moves = occasion == null)
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(bottomStart = 26.dp, bottomEnd = 26.dp)).background(occasion?.look?.bar() ?: KestelWebColors.Navy)) {
        if (occasion == null) Canvas(Modifier.matchParentSize()) { homeScene(head.sky, time.value, SMALL_TOWN); dusk(1f) }
        Row(Modifier.windowInsetsPadding(WindowInsets.statusBars).pageSide().padding(top = 10.dp, bottom = 14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CappedFontScale(1.3f) {
                Column(Modifier.weight(1f)) {
                    FitLine(line, MaterialTheme.typography.labelMedium, Color(0xFFCDE6F7))
                    FitLine(title, MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold), Color.White, Modifier.semantics { heading() })
                }
                if (head.sky.now != null) Row(Modifier.clip(RoundedCornerShape(12.dp)).clickable(role = Role.Button, onClick = head.onWeather).heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                    head.sky.sky?.let { SkyGlyph(it, head.sky.night, Modifier.size(24.dp)) }
                    Text(" ${head.sky.now}°", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.White)
                }
            }
            HeadButtons(head)
        }
    }
}

@Composable
private fun rememberFall(ms: Int): State<Float> = rememberInfiniteTransition().animateFloat(0f, 1f, infiniteRepeatable(tween(ms, easing = LinearEasing)))

@Composable
private fun HeroButton(icon: ImageVector, label: String, onClick: () -> Unit) {
    Surface(onClick = onClick, shape = RoundedCornerShape(15.dp), color = Color(0x660B2238), contentColor = Color.White, modifier = Modifier.size(48.dp)) {
        Box(contentAlignment = Alignment.Center) { Icon(icon, label, Modifier.size(25.dp)) }
    }
}

@Composable
private fun HeroWeather(sky: HeroSky, onClick: () -> Unit) {
    Column(Modifier.clip(RoundedCornerShape(16.dp)).clickable(role = Role.Button, onClick = onClick).semantics(mergeDescendants = true) {}.padding(start = Spacing.s), horizontalAlignment = Alignment.End) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            sky.sky?.let { SkyGlyph(it, sky.night, Modifier.size(34.dp)) }
            Text("${sky.now}°", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Color.White)
        }
        sky.sky?.let { Text(stringResource(it.label()), style = MaterialTheme.typography.titleSmall, color = Color.White) }
        if (sky.high != null && sky.low != null) Text("↑${sky.high}°  ↓${sky.low}°", style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.92f))
    }
}

/** What the head says when the page is read downwards. */
@Composable
private fun SlimWords() {
    val head = LocalHead.current
    val sky = head.sky
    Row(Modifier.windowInsetsPadding(WindowInsets.statusBars).pageSide().height(SLIM), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        BrandAssets.Logo(size = 38.dp)
        CappedFontScale(1.25f) {
            Column(Modifier.weight(1f)) {
                Text("KESTELİM", style = MaterialTheme.typography.titleMedium, maxLines = 1)
                // The picture says the weather; in words only for a screen reader, the castle stands there.
                if (sky.now != null) {
                    val words = listOfNotNull("${sky.now}°", sky.sky?.let { stringResource(it.label()) }).joinToString(" · ")
                    Row(Modifier.clickable(role = Role.Button, onClick = head.onWeather).clearAndSetSemantics { contentDescription = words; role = Role.Button; onClick { head.onWeather(); true } }, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        sky.sky?.let { SkyGlyph(it, sky.night, Modifier.size(18.dp)) }
                        Text("${sky.now}°", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, maxLines = 1)
                    }
                }
            }
        }
        HeadButtons(head)
    }
}

// ---------- The picture ----------

/** Top, bottom of the sky, the far hills, the town. White letters stand on the upper half: 4.5:1 and more. */
private fun colors(s: HeroSky): List<Color> = when {
    s.sky == Sky.STORM -> listOf(0xFF1C2838, 0xFF45566B, 0xFF33445A, 0xFF1B2839)
    s.night -> listOf(0xFF0B1B33, 0xFF2D4C78, 0xFF1F3A60, 0xFF0E2140)
    s.sky == Sky.RAIN || s.sky == Sky.SLEET -> listOf(0xFF26374C, 0xFF5B7590, 0xFF45607C, 0xFF24384F)
    s.sky == Sky.SNOW -> listOf(0xFF3A5674, 0xFF8FA9C0, 0xFFB4C6D6, 0xFF3B556F)
    s.sky == Sky.CLOUD || s.sky == Sky.FOG -> listOf(0xFF2F4F6F, 0xFF7E9DB6, 0xFF5F8099, 0xFF2C4A64)
    else -> listOf(0xFF155083, 0xFF6DB4D6, 0xFF4B8CA8, 0xFF1D5470)
}.map { Color(it) }

internal fun DrawScope.homeScene(s: HeroSky, time: Float, town: Float = 1f, aside: Float = 0f) {
    val (top, low, far, near) = colors(s)
    drawRect(Brush.verticalGradient(listOf(top, low)))
    val u = 1.dp.toPx()
    val w = size.width
    val ground = size.height
    if (s.night && s.sky in listOf(null, Sky.SUN, Sky.PART)) repeat(46) { i ->
        drawCircle(Color.White.copy(alpha = 0.25f + 0.5f * part(i * 7 + 3)), (0.6f + part(i) * 0.9f) * u, Offset(part(i * 13 + 1) * w, part(i * 29 + 5) * ground * 0.62f))
    }
    if (s.sky != null && s.sky != Sky.SUN) {
        val mist = Color.White.copy(alpha = if (s.night || s.sky == Sky.STORM) 0.07f else 0.13f)
        bank(mist, w * 0.80f, ground * 0.24f, 62 * u)
        if (s.sky != Sky.PART) bank(mist, w * 0.22f, ground * 0.46f, 50 * u)
    }
    // [aside]: into the gap between the small words and the buttons.
    translate(aside) { scale(town, Offset(w / 2, ground)) { land(s, far, near, u, (w / 2 + aside) / town) } }
    if (s.sky == Sky.SNOW || s.sky == Sky.SLEET) repeat(54) { n ->
        val y = (part(n * 17 + 3) + time * (1 + n % 2)) % 1f
        drawCircle(Color.White.copy(alpha = 0.75f), (1f + part(n * 5)) * u, Offset(((part(n * 23) + 0.02f * kotlin.math.sin(y * 12 + n)) * w), y * ground))
    }
    if (s.sky == Sky.RAIN || s.sky == Sky.SLEET || s.sky == Sky.STORM) repeat(38) { n ->
        val y = (part(n * 17 + 3) + time * (1 + n % 2)) % 1f * (ground + 20 * u) - 10 * u
        val at = part(n * 23) * w
        drawLine(Color.White.copy(alpha = 0.16f + 0.2f * part(n * 7)), Offset(at, y), Offset(at - 1.5f * u, y + (8 + 7 * part(n)) * u), strokeWidth = 1.2f * u, cap = StrokeCap.Round)
    }
}

/** Mountain, town and castle on the lower edge. [half] is how far they reach to each side: made smaller, more of the town fits in. */
private fun DrawScope.land(s: HeroSky, far: Color, near: Color, u: Float, half: Float) {
    val w = size.width
    val ground = size.height
    // Uludağ, white at the top.
    val ridge = listOf(-0.5f to 30f, -0.3f to 48f, -0.14f to 42f, 0f to 58f, 0.10f to 74f, 0.20f to 70f, 0.32f to 100f, 0.40f to 92f, 0.52f to 118f, 0.62f to 104f, 0.72f to 112f, 0.84f to 80f, 0.92f to 84f, 1f to 62f, 1.16f to 50f, 1.3f to 56f, 1.5f to 34f)
    fun height(x: Float): Float { val i = ridge.indexOfLast { it.first <= x }.coerceIn(0, ridge.size - 2); val (a, b) = ridge[i] to ridge[i + 1]; return a.second + (b.second - a.second) * (x - a.first) / (b.first - a.first) }
    drawPath(Path().apply { moveTo(-0.5f * w, ground); ridge.forEach { (x, h) -> lineTo(x * w, ground - h * u) }; lineTo(1.5f * w, ground); close() }, far.copy(alpha = 0.75f))
    drawPath(
        Path().apply {
            val snow = (28..76).map { it / 100f }
            snow.forEachIndexed { i, x -> val y = ground - height(x) * u; if (i == 0) moveTo(x * w, y) else lineTo(x * w, y) }
            snow.reversed().forEachIndexed { i, x -> lineTo(x * w, ground - (height(x) - (4 + (height(x) - 86).coerceAtLeast(0f) * 0.42f) * (if (i % 2 == 0) 1f else 0.5f)) * u) }
            close()
        },
        Color.White.copy(alpha = if (s.night) 0.22f else 0.42f),
    )
    val town = near.copy(alpha = 0.72f)
    val lit = if (s.night) Color(0xFFFFD98A) else Color.White.copy(alpha = 0.22f)
    // From the castle's hill outwards, as many houses as can be seen: none moves when the town grows smaller.
    for (side in 0..1) {
        var x = minOf(116 * u, w * 0.30f) + 4 * u
        var i = side * 40
        while (x < half) {
            val wide = (26 + part(i * 5 + 2) * 18) * u
            house(town, lit, if (side == 0) w / 2 - x - wide else w / 2 + x, ground, wide, (18 + part(i * 11 + 4) * 17) * u, u, i)
            x += wide + (2 + part(i * 3) * 9) * u
            i++
        }
    }
    mosque(town, w * 0.09f, ground, u)
    listOf(-0.36f, -0.21f, -0.07f, 0.02f, 0.185f, 0.86f, 0.90f, 0.965f, 1.12f, 1.27f, 1.4f).forEachIndexed { n, t -> tree(near, w * t, ground, (15 + part(n * 9) * 8) * u) }
    castle(w / 2, ground - 13 * u, u, s.night || s.sky == Sky.STORM)
    drawRect(near, Offset(w / 2 - half, ground - 4 * u), Size(half * 2, 4 * u))
}

/** The same "chance" on every draw. */
private fun part(i: Int): Float = ((i * 7919 + 104729) % 997) / 997f

private fun DrawScope.bank(color: Color, x: Float, y: Float, r: Float) = drawPath(
    Path().apply {
        // One outline: overlapping circles would show through each other.
        addRoundRect(androidx.compose.ui.geometry.RoundRect(Rect(x - 2.1f * r, y - 0.15f * r, x + 2.1f * r, y + 0.55f * r), CornerRadius(0.35f * r)))
        val puffs = Path().apply { addOval(Rect(Offset(x - 0.9f * r, y), 0.62f * r)); }
        val big = Path().apply { addOval(Rect(Offset(x + 0.25f * r, y - 0.2f * r), 0.92f * r)) }
        val right = Path().apply { addOval(Rect(Offset(x + 1.3f * r, y + 0.05f * r), 0.5f * r)) }
        listOf(puffs, big, right).forEach { op(this, it, androidx.compose.ui.graphics.PathOperation.Union) }
    },
    color,
)

private fun DrawScope.house(color: Color, lit: Color, x: Float, ground: Float, wide: Float, high: Float, u: Float, n: Int) {
    val roof = ground - high
    drawRect(color, Offset(x, roof), Size(wide, high))
    drawPath(Path().apply { moveTo(x - 2.5f * u, roof); lineTo(x + wide * 0.5f, roof - 8.5f * u); lineTo(x + wide + 2.5f * u, roof); close() }, color)
    val count = (wide / (9 * u)).toInt()
    for (k in 0 until count) if ((k + n) % 3 != 0) drawRect(lit, Offset(x + (k + 0.5f) * wide / count - 1.6f * u, roof + 6 * u), Size(3.2f * u, 5 * u))
}

private fun DrawScope.mosque(color: Color, x: Float, ground: Float, u: Float) {
    drawRect(color, Offset(x - 21 * u, ground - 27 * u), Size(42 * u, 27 * u))
    drawArc(color, 180f, 180f, true, Offset(x - 16.5f * u, ground - 43 * u), Size(33 * u, 33 * u))
    drawLine(color, Offset(x, ground - 42 * u), Offset(x, ground - 49 * u), 1.4f * u, StrokeCap.Round)
    val m = x + 28 * u
    drawRect(color, Offset(m - 2.2f * u, ground - 62 * u), Size(4.4f * u, 62 * u))
    drawRect(color, Offset(m - 4 * u, ground - 49 * u), Size(8 * u, 2.4f * u))
    drawPath(Path().apply { moveTo(m - 3 * u, ground - 62 * u); lineTo(m, ground - 76 * u); lineTo(m + 3 * u, ground - 62 * u); close() }, color)
}

private fun DrawScope.tree(color: Color, x: Float, ground: Float, r: Float) {
    drawRect(color, Offset(x - r * 0.07f, ground - r * 1.1f), Size(r * 0.14f, r * 1.1f))
    drawCircle(color, r * 0.62f, Offset(x, ground - r * 1.35f))
    drawCircle(color, r * 0.42f, Offset(x - r * 0.42f, ground - r * 1.02f))
    drawCircle(color, r * 0.42f, Offset(x + r * 0.42f, ground - r * 1.02f))
}

/**
 * Kestel Kalesi as it stands: a long low wall of pale rubble with thin courses of brick, a round tower in the middle and one at
 * each end hardly higher than the wall, battlements capped with brick all along, trees and a flag behind it.
 */
private fun DrawScope.castle(x: Float, foot: Float, u: Float, dim: Boolean) {
    fun c(v: Long) = Color(v).let { if (dim) Color(it.red * 0.74f, it.green * 0.76f, it.blue * 0.86f) else it }
    val stone = c(0xFFDCCBAB); val joint = c(0xFFC2AD88); val brick = c(0xFFB9785A); val shade = c(0xFF9C8562); val leaf = c(0xFF3F6B4A); val leaf2 = c(0xFF55835A); val grass = c(0xFF6E9A5B)
    val half = minOf(116 * u, size.width * 0.30f)
    // Trees inside the walls.
    for (i in 0..10) { val t = -0.88f + i * 0.176f; if (i != 7) crown(if (i % 2 == 0) leaf else leaf2, x + t * half, foot - (27 + part(i * 3 + 1) * 7) * u, (9.5f + part(i * 7) * 4f) * u) }
    val pole = x + half * 0.36f
    drawLine(c(0xFFE8ECEF), Offset(pole, foot - 24 * u), Offset(pole, foot - 60 * u), 1.1f * u, StrokeCap.Round)
    drawPath(Path().apply { moveTo(pole, foot - 60 * u); quadraticTo(pole + 5 * u, foot - 62 * u, pole + 13 * u, foot - 59 * u); lineTo(pole + 13 * u, foot - 51 * u); quadraticTo(pole + 5 * u, foot - 54 * u, pole, foot - 52 * u); close() }, c(0xFFE30A17))
    drawCircle(Color.White, 2.1f * u, Offset(pole + 5.4f * u, foot - 56.3f * u)); drawCircle(c(0xFFE30A17), 1.7f * u, Offset(pole + 6.1f * u, foot - 56.3f * u)); drawCircle(Color.White, 0.7f * u, Offset(pole + 8.4f * u, foot - 56.2f * u))
    fun wall(l: Float, r: Float, high: Float, round: Boolean) {
        val top = foot - high * u
        drawRect(stone, Offset(l, top), Size(r - l, high * u + 3 * u))
        // Rubble: a joint here and there in every course.
        var y = 4f; var row = 0
        while (y < high - 1) {
            var at = l + (2 + part(row * 13 + 5) * 6) * u; var n = 0
            while (at < r - 4 * u) { drawLine(joint, Offset(at, top + y * u), Offset(at + 2.6f * u, top + y * u), 0.8f * u, StrokeCap.Round); at += (6 + part(row * 31 + n * 7) * 7) * u; n++ }
            y += 3.1f; row++
        }
        var b = 7f
        while (b < high) { drawRect(brick.copy(alpha = 0.72f), Offset(l, top + b * u), Size(r - l, 1.1f * u)); b += 7.6f }
        val count = ((r - l) / (6.6f * u)).toInt().coerceAtLeast(3)
        val step = (r - l) / count
        for (i in 0 until count) {
            drawRect(stone, Offset(l + (i + 0.17f) * step, top - 4 * u), Size(step * 0.66f, 4.4f * u))
            drawRect(brick, Offset(l + (i + 0.10f) * step, top - 5.1f * u), Size(step * 0.80f, 1.5f * u))
        }
        if (round) drawRect(Brush.horizontalGradient(0f to shade.copy(alpha = 0.55f), 0.35f to Color.Transparent, 0.6f to Color.Transparent, 1f to shade.copy(alpha = 0.75f), startX = l, endX = r), Offset(l, top - 5 * u), Size(r - l, (high + 8) * u))
    }
    wall(x - half * 0.94f, x + half * 0.94f, 24f, round = false)
    wall(x - half * 1.02f, x - half * 0.80f, 26.5f, round = true)
    wall(x + half * 0.80f, x + half * 1.02f, 26.5f, round = true)
    wall(x - 21 * u, x + 21 * u, 30f, round = true)
    drawPath(Path().apply { moveTo(x - half * 1.3f, foot + 18 * u); quadraticTo(x - half * 0.9f, foot - 1 * u, x - half * 0.5f, foot + 0.5f * u); lineTo(x + half * 0.5f, foot + 0.5f * u); quadraticTo(x + half * 0.9f, foot - 1 * u, x + half * 1.3f, foot + 18 * u); close() }, grass)
    for (i in 0..5) crown(leaf, x + (-0.72f + i * 0.29f) * half, foot + 0.5f * u, (3.2f + part(i * 5 + 2) * 1.6f) * u)
}

/** A round crown without its trunk. */
private fun DrawScope.crown(color: Color, x: Float, y: Float, r: Float) {
    drawCircle(color, r, Offset(x, y)); drawCircle(color, r * 0.68f, Offset(x - r * 0.75f, y + r * 0.35f)); drawCircle(color, r * 0.68f, Offset(x + r * 0.75f, y + r * 0.35f))
}
