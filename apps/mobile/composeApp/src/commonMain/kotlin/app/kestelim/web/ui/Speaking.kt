package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import kotlinx.coroutines.flow.StateFlow

internal enum class SpeechState { IDLE, SPEAKING, /** The phone has no Turkish voice. */ NO_VOICE }

/** Reads a page aloud with the phone's own Turkish voice (K-202); nothing is sent anywhere by the app. */
internal interface Speaker {
    val state: StateFlow<SpeechState>
    fun speak(parts: List<String>)
    fun stop()
}

/** Stops when the screen that remembers it goes away. */
@Composable
internal expect fun rememberSpeaker(): Speaker

internal object SpeechText {
    /** Android refuses a single text of 4000 characters or more. */
    private const val MAX = 3000
    private val sentenceEnd = Regex("(?<=[.!?…])\\s+")

    /** The title and the texts under it, long ones divided between sentences. */
    fun parts(title: String?, texts: List<String>): List<String> =
        (listOfNotNull(title) + texts).map { it.trim() }.filter { it.isNotEmpty() }.flatMap(::divide)

    private fun divide(text: String): List<String> {
        if (text.length <= MAX) return listOf(text)
        val parts = mutableListOf<String>()
        var now = ""
        text.split(sentenceEnd).flatMap { it.chunked(MAX) }.forEach { sentence ->
            if (now.length + sentence.length + 1 > MAX) {
                parts += now
                now = sentence
            } else {
                now = if (now.isEmpty()) sentence else "$now $sentence"
            }
        }
        return (parts + now).filter { it.isNotEmpty() }
    }
}
