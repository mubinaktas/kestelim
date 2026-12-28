package app.kestelim.web.ui

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow

/**
 * The text of a field, kept by the field itself while the user types; [onChange] hears of every change (K-266). A field that
 * waits for the screen to hand its own text back loses the race against quick fingers on a slow phone: "yeni mahalle" came
 * out as "yeni mhallea". Only a [value] that this field did not send (cleared, chosen from the list) is taken over.
 */
@Composable
internal fun rememberTypedText(value: String, onChange: (String) -> Unit): TextFieldState {
    val field = remember { TextFieldState(value) }
    val sent = remember { ArrayDeque<String>() }
    val tell by rememberUpdatedState(onChange)
    val known = remember { Known(value) }
    LaunchedEffect(value) {
        val at = sent.lastIndexOf(value)
        if (at >= 0) {
            repeat(at + 1) { sent.removeAt(0) }
        } else if (field.text.toString() != value) {
            sent.clear()
            known.text = value
            field.setTextAndPlaceCursorAtEnd(value)
        }
    }
    LaunchedEffect(field) {
        snapshotFlow { field.text.toString() }.collect { text ->
            if (text != known.text) {
                known.text = text
                sent += text
                tell(text)
            }
        }
    }
    return field
}

/** The last text both sides know. */
private class Known(var text: String)
