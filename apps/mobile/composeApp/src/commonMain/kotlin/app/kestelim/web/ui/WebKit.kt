package app.kestelim.web.ui

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.clearText
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import kotlinx.coroutines.delay
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.BiasAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.shadow.Shadow
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpOffset
import androidx.compose.foundation.border
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import app.kestelim.core.locale.LocalAppLocale
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.resources.Res
import app.kestelim.resources.action_retry
import app.kestelim.resources.cd_back
import app.kestelim.resources.error_state_title
import app.kestelim.resources.web_brand_line
import app.kestelim.resources.web_cd_menu
import app.kestelim.resources.web_cd_search
import app.kestelim.resources.web_new
import app.kestelim.resources.web_news_page
import app.kestelim.resources.web_opens_site
import app.kestelim.resources.web_read_more
import app.kestelim.resources.web_search_clear
import app.kestelim.resources.web_search_hint
import app.kestelim.resources.web_see_all
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import app.kestelim.web.source.Covers
import app.kestelim.web.source.NewsItem
import app.kestelim.web.source.ReadingSize
import app.kestelim.web.source.SavedPages
import app.kestelim.web.source.SitePhotos
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.emptyFlow
import org.jetbrains.compose.resources.stringResource

/*
 * Building blocks of the website look (K-189), measured against the site's phone view: navy header with menu, brand
 * and search; banner, title and a square navy back button on inner pages; white cards with 15 px corners; navy
 * section titles with a green line under them.
 */

private val Navy = KestelWebColors.Navy
private val Main = KestelWebColors.Main
private val CardShape = RoundedCornerShape(15.dp)
private val TileShape = RoundedCornerShape(10.dp)

/** Widest a page's content gets: on a tablet or a phone held sideways, longer lines are hard to read. */
private val PageWidth = 720.dp

/** The sides of the screen a camera cut-out can cover when the phone is held sideways. */
@Composable
internal fun Modifier.sideInsets(): Modifier = windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal))

/** The page's side margins; content is centred when the screen is wider than [PageWidth]. */
/** What stays free at both edges of a page. */
internal val PageSide = 20.dp

@Composable
fun Modifier.pageSide(end: Dp = PageSide): Modifier =
    fillMaxWidth().sideInsets().wrapContentWidth().widthIn(max = PageWidth).padding(start = PageSide, end = end)

/** A row that scrolls sideways: no wider than the page's own column, so that on a wide window it starts under its title (K-225). */
@Composable
internal fun Modifier.sideScroll(): Modifier = fillMaxWidth().sideInsets().wrapContentWidth().widthIn(max = PageWidth)

/** What inner pages can ask of the shell. Defaults do nothing, so a screen can be drawn alone in tests. */
class WebActions(
    val back: () -> Unit = {},
    /**
     * Opens an address: inside the app when it is a page of the site the app can read, otherwise in the browser
     * sheet. [title] and [dateText] are what the list showed; the site's detail pages do not repeat the date.
     */
    val open: (url: String, title: String, dateText: String?) -> Unit = { _, _, _ -> },
    /** Shows a place on the app's own map; what is made by [MapLink]. */
    val map: (String) -> Unit = {},
)

/** Addresses of the news and announcements that are new to the user (K-200). */
val LocalNewItems = staticCompositionLocalOf<StateFlow<Set<String>>> { MutableStateFlow(emptySet()) }

@Composable
internal fun isNewItem(url: String): Boolean = url in LocalNewItems.current.collectAsStateWithLifecycle().value

/** Emits when the user taps the bottom tab they are already on: the screen goes back to its top (K-200). */
val LocalTopTaps = staticCompositionLocalOf<Flow<Unit>> { emptyFlow() }

/** The list state of a screen that follows [LocalTopTaps]. */
@Composable
internal fun rememberScreenListState(): LazyListState {
    val state = rememberLazyListState()
    val taps = LocalTopTaps.current
    LaunchedEffect(taps, state) { taps.collect { state.animateScrollToItem(0) } }
    return state
}

/** The site's red for what has just been published. */
@Composable
internal fun NewBadge(modifier: Modifier = Modifier) {
    Text(
        stringResource(Res.string.web_new),
        style = MaterialTheme.typography.labelMedium,
        color = Color.White,
        maxLines = 1,
        modifier = modifier.background(Color(0xFFB3261E), RoundedCornerShape(6.dp)).padding(horizontal = 9.dp, vertical = 4.dp),
    )
}

/** Pictures of the announcements (K-206); null where a screen is drawn alone. */
val LocalCovers = staticCompositionLocalOf<Covers?> { null }

/** The announcement's picture; null while its page is being read, "" when there is none to show. */
@Composable
internal fun rememberCover(url: String): String? {
    val covers = LocalCovers.current ?: return ""
    return produceState(remember(covers, url) { covers.known(url) }, covers, url) { if (value == null) value = covers.find(url).orEmpty() }.value
}

/** The text size the user chose for articles (K-205). */
val LocalReadingSize = staticCompositionLocalOf { ReadingSize(null) }

/** The pages the user kept; null where a screen is drawn alone. */
val LocalSavedPages = staticCompositionLocalOf<SavedPages?> { null }

val LocalWebActions = staticCompositionLocalOf { WebActions() }

// ---------- Header, page title ----------

/** Header of every screen, as on the site: menu, brand in the middle, search. Draws behind the status bar. */
@Composable
fun WebTopBar(onMenu: () -> Unit, onSearch: () -> Unit, modifier: Modifier = Modifier) {
    Surface(color = LocalOccasion.current?.look.bar(), contentColor = Color.White, modifier = modifier.fillMaxWidth()) {
        Row(
            Modifier.windowInsetsPadding(WindowInsets.statusBars).sideInsets().heightIn(min = 64.dp).padding(horizontal = Spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onMenu, modifier = Modifier.size(Sizes.minTouchTarget)) {
                Icon(WebIcons.Menu, stringResource(Res.string.web_cd_menu), modifier = Modifier.size(28.dp))
            }
            // The brand is a mark, not text to read: it grows with the font setting only as far as the bar allows.
            CappedFontScale(1.25f) {
                Row(
                    Modifier.weight(1f).semantics(mergeDescendants = true) {},
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    BrandAssets.Logo(size = 44.dp)
                    Spacer(Modifier.width(10.dp))
                    BrandName()
                }
            }
            IconButton(onClick = onSearch, modifier = Modifier.size(Sizes.minTouchTarget)) {
                Icon(WebIcons.Search, stringResource(Res.string.web_cd_search), modifier = Modifier.size(28.dp))
            }
        }
    }
}

/**
 * Limits the font scale inside a bar whose width cannot grow (brand, bottom tabs), as the platforms' own bars do.
 * The same words are always available elsewhere at full size: page titles and the side menu.
 */
@Composable
internal fun CappedFontScale(max: Float, content: @Composable () -> Unit) {
    val density = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(density.density, density.fontScale.coerceAtMost(max)), content = content)
}

/** A phone number or a date on one line: it gets smaller before it is cut in two. */
@Composable
internal fun FitLine(text: String, style: TextStyle, color: Color, modifier: Modifier = Modifier) =
    Text(text, modifier, style = style, color = color, maxLines = 1, softWrap = false, autoSize = TextAutoSize.StepBased(minFontSize = 9.sp, maxFontSize = style.fontSize))

@Composable
internal fun BrandName() {
    Column(verticalArrangement = Arrangement.spacedBy((-2).dp)) {
        Text("KESTELİM", style = MaterialTheme.typography.titleLarge, maxLines = 1, softWrap = false)
        FitLine(stringResource(Res.string.web_brand_line), MaterialTheme.typography.labelSmall, Color.White.copy(alpha = 0.86f))
    }
}

/** The photo at the top of a page, and the part of it that must stay in sight. */
internal class Banner(
    /** None while the page's own photo is not known yet. */
    val url: String?,
    val alignment: Alignment = Alignment.Center,
    val tall: Boolean = false,
    /** Drawn instead of the photo at [url]. */
    val picture: (@Composable (Modifier) -> Unit)? = null,
    /** Shown when [url] cannot be read. */
    val fallback: String? = null,
)

/** The banner photo of the site's inner pages. Loaded at run time, never shipped (K-197). */
internal val LocalSiteBanner = staticCompositionLocalOf { SQUARE_BANNER }

/** The banner photo under a turquoise-to-blue veil, as on the site. The drawn scene stands in while offline. */
@Composable
internal fun SiteBanner(modifier: Modifier = Modifier) {
    val banner = LocalSiteBanner.current
    Box(modifier) {
        when {
            banner.picture != null -> banner.picture.invoke(Modifier.matchParentSize())
            banner.url != null -> NewsPhoto(banner.url, Modifier.matchParentSize(), banner.alignment, fallback = banner.fallback)
            else -> Box(Modifier.matchParentSize().background(Brush.verticalGradient(listOf(KestelWebColors.Teal, Main))))
        }
        Box(Modifier.matchParentSize().background(Brush.horizontalGradient(listOf(Color(0x384DA7A0), Color(0x4D3370B6)))))
        // Dark enough at the bottom for white words over any photo.
        Box(Modifier.matchParentSize().background(Brush.verticalGradient(0f to Color(0x000F2A47), 0.35f to Color(0x4D0F2A47), 1f to Color(0xF00F2A47))))
    }
}

/** Top of a page: the photo with the title on it and, on an inner page, the way back at its left (K-216). */
@Composable
fun PageHeader(title: String, modifier: Modifier = Modifier, showBack: Boolean = true, actions: @Composable RowScope.() -> Unit = {}) {
    val back = LocalWebActions.current.back
    // A phone held sideways has little height: the content comes first.
    val low = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.height.toDp() } in 1.dp..480.dp
    Box(modifier.fillMaxWidth().padding(bottom = Spacing.xs).clip(RoundedCornerShape(bottomStart = 26.dp, bottomEnd = 26.dp)), contentAlignment = Alignment.BottomStart) {
        SiteBanner(Modifier.matchParentSize())
        Row(
            Modifier.heightIn(min = if (low) 64.dp else if (LocalSiteBanner.current.tall) 224.dp else if (showBack) 122.dp else 164.dp).pageSide().fillMaxWidth().padding(bottom = 14.dp, top = if (low) 8.dp else 44.dp),
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        ) {
            if (showBack) Surface(onClick = back, color = Color.White, contentColor = Main, shape = TileShape, modifier = Modifier.size(Sizes.minTouchTarget)) {
                Box(contentAlignment = Alignment.Center) { Icon(WebIcons.Back, stringResource(Res.string.cd_back)) }
            }
            CappedFontScale(1.35f) {
                Text(
                    title, style = if (showBack) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.headlineMedium, color = Color.White, fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f).heightIn(min = if (showBack) Sizes.minTouchTarget else 0.dp).wrapContentHeight().semantics { heading() },
                )
            }
            actions()
        }
    }
}

/** A square button at the right end of [PageHeader]; [lit] while what it stands for is on. */
@Composable
internal fun HeaderAction(icon: ImageVector, description: String, lit: Boolean = false, onClick: () -> Unit) {
    Surface(onClick = onClick, color = if (lit) KestelWebColors.Navy else Color.White, contentColor = if (lit) Color.White else Main, shape = TileShape, modifier = Modifier.size(Sizes.minTouchTarget)) {
        Box(contentAlignment = Alignment.Center) { Icon(icon, description, modifier = Modifier.size(24.dp)) }
    }
}

@Composable
fun BackSquare(onBack: () -> Unit, modifier: Modifier = Modifier) {
    Surface(onClick = onBack, color = Main, contentColor = Color.White, shape = TileShape, modifier = modifier.size(Sizes.minTouchTarget)) {
        Box(contentAlignment = Alignment.Center) { Icon(WebIcons.Back, stringResource(Res.string.cd_back)) }
    }
}

/** Section title of the home page: navy title, green explanation under it, optional "Tümünü gör". */
/** Capitals as Turkish writes them: i has its dot there. */
@Composable
internal fun capitals(text: String): String = (if (LocalAppLocale.current == "tr") text.replace('i', 'İ').replace('ı', 'I') else text).uppercase()

@Composable
fun SectionHeader(title: String, modifier: Modifier = Modifier, subtitle: String? = null, action: String? = null, onSeeAll: (() -> Unit)? = null) {
    Row(modifier.pageSide(end = Spacing.s).fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            CappedFontScale(1.5f) {
                Text(
                    capitals(title), style = MaterialTheme.typography.titleSmall.copy(letterSpacing = 1.6.sp), fontWeight = FontWeight.Bold, color = Main,
                    // Read out as a word, not letter by letter.
                    modifier = Modifier.clearAndSetSemantics { heading(); text = AnnotatedString(title) },
                )
            }
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = KestelWebColors.Teal)
        }
        if (onSeeAll != null) {
            TextButton(onClick = onSeeAll, modifier = Modifier.heightIn(min = Sizes.minTouchTarget)) {
                Text(action ?: stringResource(Res.string.web_see_all), style = MaterialTheme.typography.labelLarge, color = Main)
                Icon(WebIcons.Chevron, null, Modifier.padding(start = 2.dp).size(18.dp), tint = Main)
            }
        }
    }
}

// ---------- Cards, rows, buttons ----------

/** White card with the site's 15 px corners and soft shadow. */
@Composable
fun WebCard(onClick: (() -> Unit)?, modifier: Modifier = Modifier, padding: PaddingValues = PaddingValues(Spacing.l), content: @Composable () -> Unit) {
    val colors = CardDefaults.cardColors(containerColor = Color.White, contentColor = KestelWebColors.Text)
    val base = modifier.fillMaxWidth().softShadow()
    if (onClick != null) {
        Card(onClick = onClick, modifier = base.heightIn(min = Sizes.minTouchTarget), colors = colors, shape = CardShape) {
            Column(Modifier.padding(padding)) { content() }
        }
    } else {
        Card(modifier = base, colors = colors, shape = CardShape) { Column(Modifier.padding(padding)) { content() } }
    }
}

/** A wide, pale shadow like the site's `shadow-sm`; Material's own elevation is darker and tighter. */
internal fun Modifier.softShadow(radius: Dp = 10.dp, shape: RoundedCornerShape = CardShape): Modifier =
    dropShadow(shape, Shadow(radius = radius, color = Navy.copy(alpha = 0.11f), offset = DpOffset(0.dp, 3.dp)))

/** Icon in a pale navy rounded square, at the start of menu rows and cards. */
@Composable
fun IconBadge(icon: ImageVector, modifier: Modifier = Modifier, size: Dp = 42.dp, container: Color = KestelWebColors.Tint, tint: Color = Main) {
    Box(modifier.size(size).background(container, RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
        // White on a dark surface stays a plain glyph; elsewhere the app's own picture (K-218).
        if (tint == Color.White) Icon(icon, null, tint = tint, modifier = Modifier.size(size * 0.55f)) else ArtIcon(icon, size * 0.84f, tint)
    }
}

/** One line of a menu card. [external] rows open the municipality's own page and say so to screen readers. */
@Composable
fun MenuRow(title: String, icon: ImageVector, external: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val opens = stringResource(Res.string.web_opens_site)
    Row(
        modifier
            .fillMaxWidth()
            .clickable(role = Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { if (external) stateDescription = opens }
            .heightIn(min = 62.dp)
            .padding(horizontal = 14.dp, vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        IconBadge(icon)
        Text(title, style = MaterialTheme.typography.bodyLarge, color = KestelWebColors.Text, modifier = Modifier.weight(1f))
        Icon(
            if (external) WebIcons.OpenInNew else WebIcons.Chevron,
            null,
            tint = Color(0xFF8796A6),
            modifier = Modifier.size(if (external) 18.dp else 24.dp),
        )
    }
}

/** Rows in one white card with hairlines between them. */
@Composable
fun <T> RowGroup(items: List<T>, modifier: Modifier = Modifier, inset: Dp = 70.dp, row: @Composable (T) -> Unit) {
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(0.dp)) {
        items.forEachIndexed { i, item ->
            if (i > 0) HorizontalDivider(Modifier.padding(start = inset), color = Color(0xFFE6EBF0))
            row(item)
        }
    }
}

/** The photo at the top of a card: set in from its edges with its own round corners, the same on every page (K-241). */
internal fun Modifier.cardPhoto(ratio: Float): Modifier = padding(start = 8.dp, top = 8.dp, end = 8.dp).fillMaxWidth().aspectRatio(ratio).clip(RoundedCornerShape(12.dp))

/** The site's wide navy button ("TÜM DUYURULAR"). */
@Composable
fun NavyButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector? = null, container: Color = Main, busy: Boolean = false, oneLine: Boolean = false) {
    Button(
        onClick = onClick,
        enabled = !busy,
        modifier = modifier.fillMaxWidth().heightIn(min = 54.dp),
        shape = TileShape,
        colors = ButtonDefaults.buttonColors(containerColor = container, contentColor = Color.White),
    ) {
        if (busy) {
            CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.5.dp)
            Spacer(Modifier.width(10.dp))
        } else if (icon != null) {
            Icon(icon, null, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(10.dp))
        }
        if (oneLine) FitLine(text, MaterialTheme.typography.labelLarge, Color.White) else Text(text, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center)
    }
}

/** Round button for the one action of a list row (call, map). */
@Composable
fun RoundAction(icon: ImageVector, description: String, onClick: () -> Unit, modifier: Modifier = Modifier, container: Color = Main) {
    Surface(onClick = onClick, shape = CircleShape, color = container, contentColor = Color.White, modifier = modifier.size(Sizes.minTouchTarget)) {
        Box(contentAlignment = Alignment.Center) { Icon(icon, description, modifier = Modifier.size(22.dp)) }
    }
}

/** Small rounded label: amenity, date. */
@Composable
fun Chip(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, container: Color = KestelWebColors.Tint, content: Color = Main) {
    Row(
        modifier.background(container, RoundedCornerShape(8.dp)).padding(horizontal = 9.dp, vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        if (icon != null) Icon(icon, null, tint = content, modifier = Modifier.size(16.dp))
        Text(text, style = MaterialTheme.typography.labelMedium, color = content)
    }
}

/** Rounded white search field used by the search page and to filter long lists. */
@Composable
fun SearchField(value: String, onChange: (String) -> Unit, hint: String, modifier: Modifier = Modifier, focus: FocusRequester? = null) {
    val field = rememberTypedText(value, onChange)
    val keys = LocalSoftwareKeyboardController.current
    OutlinedTextField(
        state = field,
        placeholder = { Text(hint, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        lineLimits = TextFieldLineLimits.SingleLine,
        // The list below is filtered while typing: "Ara" on the keyboard only makes room for it.
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
        onKeyboardAction = { keys?.hide() },
        shape = RoundedCornerShape(14.dp),
        leadingIcon = { Icon(WebIcons.Search, null) },
        trailingIcon = if (field.text.isEmpty()) {
            null
        } else {
            {
                IconButton(onClick = { field.clearText() }, modifier = Modifier.size(Sizes.minTouchTarget)) {
                    Icon(WebIcons.Clear, stringResource(Res.string.web_search_clear))
                }
            }
        },
        colors = OutlinedTextFieldDefaults.colors(
            focusedContainerColor = Color.White,
            unfocusedContainerColor = Color.White,
            unfocusedBorderColor = Color(0xFFC3CEDA),
            unfocusedLeadingIconColor = Main,
            focusedLeadingIconColor = Main,
        ),
        // The hint disappears while typing; its words stay as the field's name for screen readers.
        modifier = modifier.fillMaxWidth().then(if (focus != null) Modifier.focusRequester(focus) else Modifier).semantics { contentDescription = hint },
    )
}

/**
 * Accents that tell groups of services apart; icons only, the words next to them say the same (WCAG 1.4.1).
 * Navy and green are the site's; amber and red come from the emblem.
 */
enum class Tone(val container: Color, val tint: Color) {
    NAVY(Color(0xFFE3ECF7), Color(0xFF1A3F6A)),
    GREEN(Color(0xFFDDF1EC), Color(0xFF0B7A66)),
    BLUE(Color(0xFFDDF1F7), Color(0xFF0F6F89)),
    AMBER(Color(0xFFFCEBD9), Color(0xFFA34E07)),
    RED(Color(0xFFFBE3E5), Color(0xFFB4182A)),
}

/** Box of the Hizmetler and Belediyemiz pages: name at the bottom left, icon in a circle at the top right. */
@Composable
fun ServiceTile(title: String, icon: ImageVector, external: Boolean, tone: Tone, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val opens = stringResource(Res.string.web_opens_site)
    Card(
        onClick = onClick,
        modifier = modifier.heightIn(min = 118.dp).softShadow().semantics { if (external) stateDescription = opens },
        shape = CardShape,
        colors = CardDefaults.cardColors(containerColor = Color.White, contentColor = KestelWebColors.Text),
    ) {
        Column(Modifier.fillMaxSize().padding(14.dp), verticalArrangement = Arrangement.SpaceBetween) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                if (external) Icon(WebIcons.OpenInNew, null, tint = Color(0xFF8796A6), modifier = Modifier.size(17.dp))
                Spacer(Modifier.weight(1f))
                Box(Modifier.size(50.dp).background(tone.container, CircleShape), contentAlignment = Alignment.Center) {
                    Icon(icon, null, tint = tone.tint, modifier = Modifier.size(27.dp))
                }
            }
            Text(title, style = MaterialTheme.typography.titleSmall, color = Navy, modifier = Modifier.padding(top = Spacing.s))
        }
    }
}

// ---------- Home ----------

/** Quick service box: the app's own picture over a short label. */
@Composable
fun QuickTile(label: String, icon: ImageVector, onClick: () -> Unit, modifier: Modifier = Modifier, busy: Boolean = false, tone: Tone = Tone.NAVY) {
    Card(
        onClick = onClick,
        modifier = modifier.heightIn(min = 116.dp).softShadow(7.dp, CardShape),
        shape = CardShape,
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, Color(0xFFE9EEF3)),
    ) {
        Column(
            Modifier.fillMaxSize().padding(horizontal = 6.dp).padding(top = 12.dp, bottom = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(Modifier.size(56.dp).background(KestelWebColors.Tint, RoundedCornerShape(18.dp)), contentAlignment = Alignment.Center) {
                if (busy) CircularProgressIndicator(Modifier.size(28.dp), strokeWidth = 3.dp) else ArtIcon(icon, 44.dp, if (tone == Tone.RED) tone.tint else Main)
            }
            Box(Modifier.fillMaxWidth().weight(1f).padding(top = 6.dp), contentAlignment = Alignment.Center) {
                // "Kütüphane" must stay one word on a small phone with the largest letters (K-272).
                CappedFontScale(1.6f) { Text(label, style = MaterialTheme.typography.labelMedium, color = KestelWebColors.Text, textAlign = TextAlign.Center) }
            }
        }
    }
}

private val WORD = 72.dp

/**
 * Tiles in equal-width rows; fewer columns when the letters are large for the width, so that labels do not break
 * mid-word (CLAUDE.md §9). [WORD] is the longest word of the menus, "Rezervasyon" (K-241).
 */
@Composable
fun <T> TileGrid(items: List<T>, modifier: Modifier = Modifier, wide: Int = 3, inset: Dp = PageSide, word: Dp = WORD, below: Dp = 10.dp, tile: @Composable (T, Modifier) -> Unit) {
    val scale = LocalDensity.current.fontScale
    BoxWithConstraints(if (inset > 0.dp) modifier.pageSide() else modifier.fillMaxWidth()) {
        val each = (maxWidth - 10.dp * (wide - 1)) / wide
        val columns = if (scale > 1.3f || wide > 2 && each < 12.dp + word * scale) wide - 1 else wide
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(below)) {
            items.chunked(columns).forEach { row ->
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    row.forEach { tile(it, Modifier.weight(1f).fillMaxHeight()) }
                    // One box left over in a two-column page fills its row; in the home grid it keeps its size.
                    if (columns > 2) repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}

/** A box of the home page: the picture in a white square, its name under it, four in a row (K-285). */
@Composable
internal fun HomeTile(label: String, icon: ImageVector, onClick: () -> Unit, modifier: Modifier = Modifier, busy: Boolean = false, tone: Tone = Tone.NAVY) {
    Column(modifier.clip(CardShape).clickable(role = Role.Button, onClick = onClick).padding(vertical = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        val shape = RoundedCornerShape(18.dp)
        Box(Modifier.size(62.dp).softShadow(5.dp, shape).background(Color.White, shape).border(1.dp, Color(0xFFE3E9F0), shape), contentAlignment = Alignment.Center) {
            if (busy) CircularProgressIndicator(Modifier.size(24.dp), strokeWidth = 3.dp) else ArtIcon(icon, 36.dp, if (tone == Tone.RED) tone.tint else Main)
        }
        CappedFontScale(1.45f) { Text(label, Modifier.padding(top = 10.dp), style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, color = KestelWebColors.Navy, textAlign = TextAlign.Center) }
    }
}

/** A news photo over the drawn scene, so a slow or failed picture never leaves an empty box. */
@Composable
fun NewsPhoto(url: String?, modifier: Modifier = Modifier, alignment: Alignment = Alignment.Center, sharp: Boolean = false, fallback: String? = null) {
    // [sharp]: the full photo behind the site's small copy, and the copy itself when that cannot be read.
    val sources = remember(url, sharp, fallback) { listOfNotNull(url?.takeIf { sharp }?.let(SitePhotos::original), url, fallback) }
    var tried by remember(sources) { mutableIntStateOf(0) }
    // One lost download must not leave the drawn scene there for good (K-283): all are asked for again, twice at most.
    var rounds by remember(sources) { mutableIntStateOf(0) }
    if (sources.isNotEmpty() && tried >= sources.size && rounds < 2) LaunchedEffect(sources, rounds) {
        delay(4_000L * (rounds + 1))
        rounds++
        tried = 0
    }
    Box(modifier) {
        KestelScene(Modifier.matchParentSize())
        // Seen while the first address is slow to answer.
        if (fallback != null && tried < sources.size - 1) RemoteImage(url = fallback, description = null, contentScale = ContentScale.Crop, alignment = alignment, modifier = Modifier.matchParentSize())
        sources.getOrNull(tried)?.let { source ->
            RemoteImage(url = source, description = null, contentScale = ContentScale.Crop, alignment = alignment, onError = { tried++ }, modifier = Modifier.matchParentSize())
        }
    }
}

/** News card as on the site: inset photo with the date at its top right, title, summary, "Devamını Oku". On a wide screen the photo stands at the left. */
@Composable
fun NewsCard(title: String, summary: String?, dateText: String, imageUrl: String?, onClick: () -> Unit, modifier: Modifier = Modifier, titleLines: Int = 3, isNew: Boolean = false) {
    WebCard(onClick = onClick, modifier = modifier, padding = PaddingValues(10.dp)) {
        BoxWithConstraints {
            if (maxWidth > 520.dp) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                    NewsCardPhoto(imageUrl, dateText, isNew, Modifier.weight(0.42f))
                    NewsCardText(title, summary, titleLines, Modifier.weight(0.58f))
                }
            } else {
                Column {
                    NewsCardPhoto(imageUrl, dateText, isNew, Modifier.fillMaxWidth())
                    NewsCardText(title, summary, titleLines, Modifier.padding(top = Spacing.m))
                }
            }
        }
    }
}

@Composable
private fun NewsCardPhoto(imageUrl: String?, dateText: String, isNew: Boolean, modifier: Modifier) {
    Box(modifier.aspectRatio(1.8f).clip(RoundedCornerShape(12.dp))) {
        NewsPhoto(imageUrl, Modifier.matchParentSize(), sharp = true)
        if (isNew) NewBadge(Modifier.align(Alignment.BottomStart).padding(10.dp))
        if (dateText.isNotBlank()) {
            Text(
                dateText,
                style = MaterialTheme.typography.labelMedium,
                color = Color.White,
                modifier = Modifier.align(Alignment.TopEnd).padding(10.dp).background(Main, RoundedCornerShape(6.dp)).padding(horizontal = 9.dp, vertical = 4.dp),
            )
        }
    }
}

@Composable
private fun NewsCardText(title: String, summary: String?, titleLines: Int, modifier: Modifier) {
    Column(modifier.padding(start = 6.dp, end = 6.dp, bottom = 6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(title, style = MaterialTheme.typography.titleMedium, color = Navy, minLines = if (summary == null) titleLines else 1, maxLines = titleLines, overflow = TextOverflow.Ellipsis)
        if (!summary.isNullOrBlank()) Text(summary, style = MaterialTheme.typography.bodyMedium, color = Color(0xFF4A5560), maxLines = 3, overflow = TextOverflow.Ellipsis)
        if (summary != null) ReadMore()
    }
}

@Composable
private fun ReadMore() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(stringResource(Res.string.web_read_more), style = MaterialTheme.typography.labelLarge, color = Main)
        Icon(WebIcons.Chevron, null, tint = Main, modifier = Modifier.size(20.dp))
    }
}

/** Announcement card as on the site: text on the left, navy block with a megaphone on the right. */
@Composable
fun AnnouncementCard(title: String, dateText: String?, onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector = WebIcons.Campaign, isNew: Boolean = false) {
    WebCard(onClick = onClick, modifier = modifier, padding = PaddingValues(Spacing.m)) {
        Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
            Column(Modifier.weight(1f).heightIn(min = 92.dp).padding(start = Spacing.xs), verticalArrangement = Arrangement.SpaceBetween) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = Navy, maxLines = 7, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.height(Spacing.s))
                Column {
                    if (isNew) NewBadge(Modifier.padding(bottom = Spacing.xs))
                    if (!dateText.isNullOrBlank()) Text(dateText, style = MaterialTheme.typography.labelMedium, color = Color(0xFF56616C))
                    ReadMore()
                }
            }
            Box(Modifier.width(92.dp).fillMaxHeight().background(Main, TileShape), contentAlignment = Alignment.Center) {
                Icon(icon, null, tint = Color.White, modifier = Modifier.size(42.dp))
            }
        }
    }
}

/** Compact announcement line on the home page. */
@Composable
fun AnnouncementRow(title: String, dateText: String?, onClick: () -> Unit, modifier: Modifier = Modifier, isNew: Boolean = false, cover: String? = null) {
    Row(
        modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).padding(horizontal = 14.dp, vertical = Spacing.m),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // The megaphone stays underneath: it shows until the picture is there, and when it cannot be loaded.
        Box(Modifier.size(64.dp).clip(RoundedCornerShape(12.dp)).background(Main), contentAlignment = Alignment.Center) {
            Icon(WebIcons.Campaign, null, tint = Color.White, modifier = Modifier.size(30.dp))
            var failed by remember(cover) { mutableStateOf(false) }
            if (!cover.isNullOrEmpty() && !failed) RemoteImage(cover, description = null, contentScale = ContentScale.Crop, onError = { failed = true }, modifier = Modifier.matchParentSize())
        }
        Column(Modifier.weight(1f)) {
            if (isNew) NewBadge(Modifier.padding(bottom = Spacing.xs))
            Text(title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Text, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (!dateText.isNullOrBlank()) Text(dateText, style = MaterialTheme.typography.labelMedium, color = Color(0xFF56616C))
        }
        Icon(WebIcons.Chevron, null, tint = Color(0xFF8796A6))
    }
}

/** Navy card with a large faint icon: events and projects on the home page. */
@Composable
fun PromoCard(title: String, subtitle: String, icon: ImageVector, onClick: () -> Unit, modifier: Modifier = Modifier, colors: List<Color> = listOf(Main, Color(0xFF24608F)), external: Boolean = true) {
    val opens = stringResource(Res.string.web_opens_site)
    Box(
        modifier
            .fillMaxWidth()
            .softShadow()
            .clip(CardShape)
            .background(Brush.linearGradient(colors))
            .clickable(role = Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { if (external) stateDescription = opens },
    ) {
        Icon(icon, null, tint = Color.White.copy(alpha = 0.13f), modifier = Modifier.align(Alignment.CenterEnd).padding(end = Spacing.s).size(96.dp))
        Row(Modifier.padding(Spacing.l).heightIn(min = 72.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            IconBadge(icon, size = 54.dp, container = Color.White)
            Column(Modifier.weight(1f)) {
                CappedFontScale(1.3f) { Text(title, style = MaterialTheme.typography.titleMedium, color = Color.White) }
                CappedFontScale(1.3f) { Text(subtitle, style = MaterialTheme.typography.bodySmall, color = Color.White) }
            }
            Icon(if (external) WebIcons.OpenInNew else WebIcons.Chevron, null, tint = Color.White, modifier = Modifier.size(if (external) 20.dp else 26.dp))
        }
    }
}

// ---------- Loading ----------

/** Loading placeholder: pulsing card instead of a lone spinner. */
@Composable
fun SkeletonCard(modifier: Modifier = Modifier, height: Dp = 120.dp) {
    val pulse by rememberInfiniteTransition(label = "skeleton").animateFloat(
        initialValue = 0.45f, targetValue = 0.95f,
        animationSpec = infiniteRepeatable(tween(850), RepeatMode.Reverse), label = "alpha",
    )
    Box(modifier.fillMaxWidth().height(height).alpha(pulse).background(Color(0xFFDFE6EE), CardShape))
}

/** A page or a list that could not be read, with the same button as everywhere else. */
@Composable
internal fun LoadError(message: String, onRetry: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth().padding(Spacing.l).semantics { liveRegion = LiveRegionMode.Polite }, verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        Text(stringResource(Res.string.error_state_title), style = MaterialTheme.typography.titleLarge, color = Main, modifier = Modifier.semantics { heading() })
        Text(message, style = MaterialTheme.typography.bodyLarge)
        NavyButton(stringResource(Res.string.action_retry), onClick = onRetry)
    }
}
