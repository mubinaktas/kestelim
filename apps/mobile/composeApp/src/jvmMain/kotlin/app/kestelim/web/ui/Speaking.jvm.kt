package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlinx.coroutines.flow.MutableStateFlow

/** The JVM target only runs tests (K-095): it "speaks" until it is stopped. */
@Composable
internal actual fun rememberSpeaker(): Speaker = remember {
    object : Speaker {
        override val state = MutableStateFlow(SpeechState.IDLE)
        override fun speak(parts: List<String>) { state.value = SpeechState.SPEAKING }
        override fun stop() { state.value = SpeechState.IDLE }
    }
}
