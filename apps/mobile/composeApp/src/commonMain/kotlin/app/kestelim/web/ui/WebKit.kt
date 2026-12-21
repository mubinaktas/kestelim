package app.kestelim.web.ui

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.cd_back
import app.kestelim.resources.web_cd_menu
import app.kestelim.resources.web_cd_search
import app.kestelim.resources.web_read_more
import app.kestelim.resources.web_see_all
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.brand.BrandAssets
import org.jetbrains.compose.resources.stringResource

/*
 * Building blocks of the website-style look (K-185): navy top bar with menu / brand / search, rounded shadowed cards,
 * navy square tiles, a drawn hero landscape (no photograph: no licensed photo exists yet, K-137) and an image
 * placeholder so a news card never shows an empty box offline.
 */

private val Navy = KestelWebColors.Navy
private val Main = KestelWebColors.Main

/** Top bar of the four main tabs: menu on the left, brand in the middle, search on the right. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WebTopBar(onMenu: () -> Unit, onSearch: () -> Unit, modifier: Modifier = Modifier) {
    TopAppBar(
        modifier = modifier,
        windowInsets = WindowInsets(0),
        colors = TopAppBarDefaults.topAppBarColors(containerColor = Navy, titleContentColor = Color.White),
        navigationIcon = {
            IconButton(onClick = onMenu, modifier = Modifier.size(Sizes.minTouchTarget)) {
                Icon(Icons.Filled.Menu, stringResource(Res.string.web_cd_menu), tint = Color.White)
            }
        },
        title = {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                BrandAssets.Logo(size = 32.dp)
                Spacer(Modifier.width(Spacing.s))
                Text("KESTELİM", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
            }
        },
        actions = {
            IconButton(onClick = onSearch, modifier = Modifier.size(Sizes.minTouchTarget)) {
                Icon(Icons.Filled.Search, stringResource(Res.string.web_cd_search), tint = Color.White)
            }
        },
    )
}

/** Sub-screen frame: navy bar with a back arrow and the section title, as on the site's inner pages. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WebScaffold(title: String, onBack: (() -> Unit)?, modifier: Modifier = Modifier, content: @Composable (PaddingValues) -> Unit) {
    Scaffold(
        modifier = modifier,
        contentWindowInsets = WindowInsets(0),
        topBar = {
            TopAppBar(
                windowInsets = WindowInsets(0),
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Navy, titleContentColor = Color.White, navigationIconContentColor = Color.White),
                title = { Text(title, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.semantics { heading() }) },
                navigationIcon = {
                    if (onBack != null) {
                        IconButton(onClick = onBack, modifier = Modifier.size(Sizes.minTouchTarget)) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, stringResource(Res.string.cd_back))
                        }
                    }
                },
            )
        },
        content = content,
    )
}

/** Section heading with an optional "Tümünü gör" action. */
@Composable
fun SectionHeader(title: String, modifier: Modifier = Modifier, onSeeAll: (() -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(horizontal = Spacing.l), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.width(4.dp).height(22.dp).background(KestelWebColors.Accent, RoundedCornerShape(2.dp)))
        Spacer(Modifier.width(Spacing.s))
        Text(title, style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary, modifier = Modifier.weight(1f).semantics { heading() })
        if (onSeeAll != null) TextButton(onClick = onSeeAll) { Text(stringResource(Res.string.web_see_all)) }
    }
}

/** Hero: a drawn Kestel-style landscape (sky, layered hills, sun) under the greeting. No photograph is used. */
@Composable
fun HeroBanner(title: String, subtitle: String, modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().height(200.dp)) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(Brush.verticalGradient(listOf(Navy, Main, KestelWebColors.Accent), endY = size.height))
            drawCircle(Color(0xFFFFE9A8), radius = size.height * 0.11f, center = Offset(size.width * 0.80f, size.height * 0.62f))
            fun hill(color: Color, base: Float, amp: Float, phase: Float) {
                val p = Path().apply {
                    moveTo(0f, size.height)
                    lineTo(0f, size.height * base)
                    val steps = 24
                    for (i in 0..steps) {
                        val x = size.width * i / steps
                        val y = size.height * base - amp * size.height * kotlin.math.sin(i * 0.5f + phase).toFloat().let { (it + 1f) / 2f }
                        lineTo(x, y)
                    }
                    lineTo(size.width, size.height)
                    close()
                }
                drawPath(p, color)
            }
            hill(Color(0x663E7CB1), 0.62f, 0.28f, 0.6f)
            hill(Color(0xFF2E6B5A), 0.78f, 0.18f, 2.0f)
            hill(Color(0xFF1F4D3F), 0.90f, 0.10f, 4.0f)
        }
        Column(Modifier.align(Alignment.TopStart).padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Text(title, style = MaterialTheme.typography.headlineMedium, color = Color.White, fontWeight = FontWeight.Bold)
            Text(subtitle, style = MaterialTheme.typography.bodyLarge, color = Color.White)
        }
    }
}

/** Square quick-access tile: round navy badge with the icon, label under it ("Hızlı Menü" of the site). */
@Composable
fun QuickTile(label: String, icon: ImageVector, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Card(
        onClick = onClick,
        modifier = modifier.heightIn(min = 104.dp),
        shape = MaterialTheme.shapes.medium,
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
    ) {
        Column(Modifier.fillMaxSize().padding(Spacing.s), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Top) {
            Spacer(Modifier.height(Spacing.xs))
            Box(Modifier.size(48.dp).background(Main, CircleShape), contentAlignment = Alignment.Center) {
                Icon(icon, null, tint = Color.White, modifier = Modifier.size(Sizes.icon))
            }
            Spacer(Modifier.height(Spacing.s))
            Text(label, style = MaterialTheme.typography.labelLarge, color = KestelWebColors.Text, maxLines = 3, overflow = TextOverflow.Ellipsis, textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
    }
}

/** Tiles in equal-width rows; fewer columns at large font sizes so labels do not break mid-word (CLAUDE.md §9). */
@Composable
fun <T> TileGrid(items: List<T>, modifier: Modifier = Modifier, tile: @Composable (T, Modifier) -> Unit) {
    val columns = if (LocalDensity.current.fontScale > 1.3f) 2 else 3
    Column(modifier.fillMaxWidth().padding(horizontal = Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        items.chunked(columns).forEach { row ->
            Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(Spacing.m)) {
                row.forEach { tile(it, Modifier.weight(1f).fillMaxHeight()) }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

/** Drawn stand-in for a news photo (offline, slow network, or no picture): never an empty box. */
@Composable
fun ImagePlaceholder(modifier: Modifier = Modifier) {
    Box(modifier.background(Brush.linearGradient(listOf(Color(0xFFD6E4F7), Color(0xFFB6D3EA)))), contentAlignment = Alignment.Center) {
        Icon(Icons.Filled.Star, null, tint = Color.White.copy(alpha = 0.9f), modifier = Modifier.size(48.dp))
    }
}

/** Large news card: wide picture with the date as a label on it, title and summary below. */
@Composable
fun NewsCard(title: String, summary: String?, dateText: String, imageUrl: String?, onClick: () -> Unit, modifier: Modifier = Modifier) {
    var failed by remember(imageUrl) { mutableStateOf(false) }
    Card(
        onClick = onClick,
        modifier = modifier.fillMaxWidth(),
        shape = MaterialTheme.shapes.medium,
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
    ) {
        Column {
            Box(Modifier.fillMaxWidth().height(170.dp).clip(RoundedCornerShape(topStart = 15.dp, topEnd = 15.dp))) {
                if (imageUrl != null && !failed) {
                    RemoteImage(url = imageUrl, description = null, contentScale = ContentScale.Crop, onError = { failed = true }, modifier = Modifier.fillMaxSize())
                } else {
                    ImagePlaceholder(Modifier.fillMaxSize())
                }
                if (dateText.isNotBlank()) {
                    Text(
                        dateText,
                        style = MaterialTheme.typography.labelMedium,
                        color = Color.White,
                        modifier = Modifier.align(Alignment.TopStart).padding(Spacing.m).background(Navy, RoundedCornerShape(6.dp)).padding(horizontal = Spacing.s, vertical = Spacing.xs),
                    )
                }
            }
            Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy, maxLines = 3, overflow = TextOverflow.Ellipsis)
                if (!summary.isNullOrBlank()) Text(summary, style = MaterialTheme.typography.bodyMedium, color = KestelWebColors.Text, maxLines = 3, overflow = TextOverflow.Ellipsis)
                Text(stringResource(Res.string.web_read_more), style = MaterialTheme.typography.labelLarge, color = Main)
            }
        }
    }
}

/** Announcement card as on the site: text on the left, navy square with a megaphone-style icon on the right. */
@Composable
fun AnnouncementCard(title: String, dateText: String?, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Card(
        onClick = onClick,
        modifier = modifier.fillMaxWidth(),
        shape = MaterialTheme.shapes.medium,
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
    ) {
        Row(Modifier.height(IntrinsicSize.Min)) {
            Column(Modifier.weight(1f).heightIn(min = 104.dp).padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy, maxLines = 4, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.weight(1f))
                Row {
                    Text(stringResource(Res.string.web_read_more), style = MaterialTheme.typography.labelMedium, color = Main, modifier = Modifier.weight(1f))
                    dateText?.let { Text(it, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                }
            }
            Box(Modifier.width(88.dp).fillMaxHeight().background(Main, RoundedCornerShape(topEnd = 15.dp, bottomEnd = 15.dp)), contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.Notifications, null, tint = Color.White, modifier = Modifier.size(36.dp))
            }
        }
    }
}

/** Loading placeholder: pulsing grey card instead of a lone spinner. */
@Composable
fun SkeletonCard(modifier: Modifier = Modifier, height: androidx.compose.ui.unit.Dp = 120.dp) {
    val pulse by rememberInfiniteTransition(label = "skeleton").animateFloat(
        initialValue = 0.35f, targetValue = 0.75f,
        animationSpec = infiniteRepeatable(tween(800), RepeatMode.Reverse), label = "alpha",
    )
    Box(modifier.fillMaxWidth().height(height).alpha(pulse).background(Color(0xFFE5E5E5), MaterialTheme.shapes.medium))
}

/** Splash: navy background, brand mark and name (shown briefly at start). */
@Composable
fun WebSplash(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxSize().background(Navy), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
            BrandAssets.Logo(size = 96.dp)
            Text("KESTELİM", style = MaterialTheme.typography.headlineLarge, color = Color.White, fontWeight = FontWeight.Bold)
            Text("Kestel", style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Accent)
        }
    }
}
