package app.kestelim.ui.components

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ButtonColors
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import app.kestelim.resources.Res
import app.kestelim.resources.cd_loading
import app.kestelim.ui.theme.Sizes
import app.kestelim.ui.theme.Spacing
import org.jetbrains.compose.resources.stringResource

/** Main action of a screen: 56dp tall, label wraps instead of being cut at large font sizes. */
@Composable
fun PrimaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: ImageVector? = null,
    colors: ButtonColors = ButtonDefaults.buttonColors(),
    loading: Boolean = false,
) {
    val loadingDescription = stringResource(Res.string.cd_loading)
    Button(
        // A button that is busy must not be pressed twice (double submit).
        onClick = { if (!loading) onClick() },
        enabled = enabled,
        colors = colors,
        modifier = modifier.heightIn(min = Sizes.buttonHeight),
    ) {
        if (loading) {
            CircularProgressIndicator(
                strokeWidth = Sizes.progressStroke,
                color = LocalContentColor.current,
                modifier = Modifier.size(Sizes.icon).semantics { contentDescription = loadingDescription },
            )
        } else {
            ButtonContent(text, icon)
        }
    }
}

/** Secondary action next to a [PrimaryButton] (e.g. "Telefonla ulaşın"). */
@Composable
fun SecondaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: ImageVector? = null,
) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.heightIn(min = Sizes.buttonHeight),
    ) {
        ButtonContent(text, icon)
    }
}

@Composable
private fun ButtonContent(text: String, icon: ImageVector?) {
    icon?.let {
        Icon(it, contentDescription = null, modifier = Modifier.size(Sizes.icon))
        Spacer(Modifier.width(Spacing.s))
    }
    Text(text, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center)
}
