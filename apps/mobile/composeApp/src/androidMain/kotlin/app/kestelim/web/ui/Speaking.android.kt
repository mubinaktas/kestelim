package app.kestelim.web.ui

import android.content.Context
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import java.util.Locale
import kotlinx.coroutines.flow.MutableStateFlow

@Composable
internal actual fun rememberSpeaker(): Speaker {
    val context = LocalContext.current.applicationContext
    val speaker = remember(context) { AndroidSpeaker(context) }
    DisposableEffect(speaker) { onDispose { speaker.close() } }
    return speaker
}

/** The speech service is started by the first [speak], not when a page is opened. */
private class AndroidSpeaker(private val context: Context) : Speaker {
    override val state = MutableStateFlow(SpeechState.IDLE)
    private var engine: TextToSpeech? = null
    private var ready = false
    private var waiting: List<String>? = null

    override fun speak(parts: List<String>) {
        if (parts.isEmpty()) return
        waiting = parts
        state.value = SpeechState.SPEAKING
        if (engine == null) {
            val new = TextToSpeech(context) { status -> started(status) }
            // Without any speech service the answer comes before the constructor returns.
            if (state.value == SpeechState.NO_VOICE) new.shutdown() else engine = new
        } else if (ready) {
            say()
        }
    }

    private fun started(status: Int) {
        val voice = engine?.takeIf { status == TextToSpeech.SUCCESS } ?: return fail()
        if (voice.setLanguage(Locale.forLanguageTag("tr-TR")) < TextToSpeech.LANG_AVAILABLE) return fail()
        voice.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) = Unit
            override fun onDone(id: String?) { if (id == LAST) state.value = SpeechState.IDLE }
            @Deprecated("Deprecated in Java")
            override fun onError(id: String?) { state.value = SpeechState.IDLE }
        })
        ready = true
        say()
    }

    private fun say() {
        val parts = waiting ?: return
        waiting = null
        parts.forEachIndexed { i, text ->
            engine?.speak(text, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD, null, if (i == parts.lastIndex) LAST else "part")
        }
    }

    /** Next time a new start is tried: the user may have installed the voice meanwhile. */
    private fun fail() {
        engine?.shutdown()
        engine = null
        waiting = null
        state.value = SpeechState.NO_VOICE
    }

    override fun stop() {
        waiting = null
        engine?.stop()
        state.value = SpeechState.IDLE
    }

    fun close() {
        stop()
        engine?.shutdown()
        engine = null
        ready = false
    }

    private companion object {
        const val LAST = "last"
    }
}
