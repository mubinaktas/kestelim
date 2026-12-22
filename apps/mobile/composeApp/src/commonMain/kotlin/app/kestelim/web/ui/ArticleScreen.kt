package app.kestelim.web.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.kestelim.resources.Res
import app.kestelim.resources.web_open_original
import app.kestelim.resources.web_open_picture
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.Article
import org.jetbrains.compose.resources.stringResource

/**
 * A news or announcement page inside the app, laid out as on the site: picture, title, text, photo gallery and
 * attached documents. If the page cannot be read, the user can still open it on the site.
 */
@Composable
fun ArticleScreen(viewModel: WebContentViewModel<Article>, url: String, modifier: Modifier = Modifier) {
    val browser = LocalPageBrowser.current
    val openOnSite: @Composable () -> Unit = {
        SecondaryButton(
            text = stringResource(Res.string.web_open_original),
            onClick = { browser.open(url) },
            modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.xl),
        )
    }
    WebContent(viewModel, modifier, errorExtra = openOnSite) { article ->
        article.imageUrl?.let { item { SitePicture(it) } }
        item {
            Text(
                article.title,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.semantics { heading() },
            )
        }
        items(article.paragraphs) { Text(it, style = MaterialTheme.typography.bodyLarge) }
        items(article.gallery) { SitePicture(it) }
        items(article.attachments) { a ->
            WebCard(onClick = { browser.open(a.url) }) {
                Text(a.title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
            }
        }
    }
}

/** A site photo; the drawn placeholder when it cannot be loaded (offline). */
@Composable
private fun SitePicture(url: String) {
    var failed by remember(url) { mutableStateOf(false) }
    // Announcement pictures are often scanned documents: a tap opens the full-size image to zoom.
    val browser = LocalPageBrowser.current
    val label = stringResource(Res.string.web_open_picture)
    Box(
        Modifier.fillMaxWidth().height(220.dp).clip(MaterialTheme.shapes.medium)
            .clickable(onClickLabel = label) { browser.open(url) }
            .semantics { contentDescription = label },
    ) {
        if (failed) {
            ImagePlaceholder(Modifier.fillMaxWidth().height(220.dp))
        } else {
            RemoteImage(
                url = url,
                description = null,
                contentScale = ContentScale.Fit,
                onError = { failed = true },
                modifier = Modifier.fillMaxWidth().height(220.dp),
            )
        }
    }
}
