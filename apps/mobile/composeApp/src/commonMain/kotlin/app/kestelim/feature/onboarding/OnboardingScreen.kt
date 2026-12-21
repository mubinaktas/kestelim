package app.kestelim.feature.onboarding

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import app.kestelim.resources.Res
import app.kestelim.resources.onboarding_1_body
import app.kestelim.resources.onboarding_1_title
import app.kestelim.resources.onboarding_2_body
import app.kestelim.resources.onboarding_2_title
import app.kestelim.resources.onboarding_3_body
import app.kestelim.resources.onboarding_3_title
import app.kestelim.resources.onboarding_next
import app.kestelim.resources.onboarding_page_cd
import app.kestelim.resources.onboarding_skip
import app.kestelim.resources.onboarding_start
import app.kestelim.ui.theme.HeroBottom
import app.kestelim.ui.theme.HeroTop
import app.kestelim.ui.theme.OnHero
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.stringResource

private class Page(val icon: ImageVector, val title: StringResource, val body: StringResource)

private val PAGES = listOf(
    Page(Icons.Filled.DateRange, Res.string.onboarding_1_title, Res.string.onboarding_1_body),
    Page(Icons.Filled.Edit, Res.string.onboarding_2_title, Res.string.onboarding_2_body),
    Page(Icons.Filled.LocationOn, Res.string.onboarding_3_title, Res.string.onboarding_3_body),
)

/**
 * Three-page introduction shown once on first launch (CLAUDE.md §7: Randevu · Şikayet · Yerel bilgi).
 * "Atla" is always available, so nobody is forced through it.
 */
@Composable
fun OnboardingScreen(onFinish: () -> Unit) {
    var index by rememberSaveable { mutableStateOf(0) }
    val page = PAGES[index]
    val isLast = OnboardingPages.isLast(index)
    // Fixed dark gradient in both themes: all text on it is white (≥ 4.5:1).
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(HeroTop, HeroBottom)))
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(Spacing.l),
    ) {
        Column(
            modifier = Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(Spacing.l, Alignment.CenterVertically),
        ) {
            Box(
                modifier = Modifier.size(Sizes.onboardingIllustration).background(OnHero.copy(alpha = 0.15f), CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(page.icon, contentDescription = null, tint = OnHero, modifier = Modifier.size(Sizes.onboardingIcon))
            }
            Text(
                stringResource(page.title),
                style = MaterialTheme.typography.headlineMedium,
                color = OnHero,
                textAlign = TextAlign.Center,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                stringResource(page.body),
                style = MaterialTheme.typography.bodyLarge,
                color = OnHero,
                textAlign = TextAlign.Center,
            )
            PageDots(index)
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            // Hidden on the last page; the primary button already finishes there.
            if (isLast) {
                Box(Modifier.size(Sizes.minTouchTarget))
            } else {
                TextButton(
                    onClick = onFinish,
                    modifier = Modifier.heightIn(min = Sizes.minTouchTarget),
                    colors = ButtonDefaults.textButtonColors(contentColor = OnHero),
                ) { Text(stringResource(Res.string.onboarding_skip), style = MaterialTheme.typography.labelLarge) }
            }
            Button(
                onClick = { if (isLast) onFinish() else index = OnboardingPages.next(index) },
                modifier = Modifier.heightIn(min = Sizes.buttonHeight),
                colors = ButtonDefaults.buttonColors(containerColor = OnHero, contentColor = HeroBottom),
            ) {
                Text(
                    stringResource(if (isLast) Res.string.onboarding_start else Res.string.onboarding_next),
                    style = MaterialTheme.typography.labelLarge,
                )
            }
        }
    }
}

/** Dots plus a spoken "Sayfa 2 / 3" so the position is not only visual. */
@Composable
private fun PageDots(index: Int) {
    val label = stringResource(Res.string.onboarding_page_cd, index + 1, OnboardingPages.COUNT)
    Row(
        modifier = Modifier.semantics(mergeDescendants = true) { contentDescription = label },
        horizontalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        repeat(OnboardingPages.COUNT) { i ->
            Box(
                modifier = Modifier
                    .size(Sizes.pageDot)
                    .background(if (i == index) OnHero else OnHero.copy(alpha = 0.4f), CircleShape),
            )
        }
    }
}
