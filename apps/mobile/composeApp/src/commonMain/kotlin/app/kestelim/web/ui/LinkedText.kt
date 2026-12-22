package app.kestelim.web.ui

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink
import app.kestelim.core.ExternalLinks

/** Telephone numbers and e-mail addresses inside the site's texts (K-199). Web addresses stay plain text (K-192). */
internal object ContactLinks {
    // Eleven digits written as people write them: 0224 373 10 30, 0(224) 373 10 30, 02243731030.
    private val pattern = Regex(
        "(?<!\\d)0 ?\\(?[2-5]\\d{2}\\)?[ .-]?\\d{3}[ .-]?\\d{2}[ .-]?\\d{2}(?!\\d)|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}",
    )

    fun find(text: String): List<Pair<IntRange, String>> =
        pattern.findAll(text).map { it.range to if ('@' in it.value) "mailto:${it.value}" else ExternalLinks.tel(it.value) }.toList()
}

private val LinkLook = TextLinkStyles(SpanStyle(color = KestelWebColors.Main, fontWeight = FontWeight.Bold, textDecoration = TextDecoration.Underline))

/** A text of the site whose telephone numbers call and whose e-mail addresses open the mail app. */
@Composable
internal fun LinkedText(text: String, style: TextStyle, color: Color = Color.Unspecified, modifier: Modifier = Modifier) {
    val uri = LocalUriHandler.current
    val linked = remember(text, uri) {
        val found = ContactLinks.find(text)
        if (found.isEmpty()) AnnotatedString(text)
        else buildAnnotatedString {
            var at = 0
            found.forEach { (range, address) ->
                append(text.substring(at, range.first))
                withLink(LinkAnnotation.Clickable(address, LinkLook) { runCatching { uri.openUri(address) } }) { append(text.substring(range)) }
                at = range.last + 1
            }
            append(text.substring(at))
        }
    }
    Text(linked, style = style, color = color, modifier = modifier)
}
