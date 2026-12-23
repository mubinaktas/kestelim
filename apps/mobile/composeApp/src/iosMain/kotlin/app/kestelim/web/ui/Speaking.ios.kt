package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import kotlin.time.Duration.Companion.seconds
import kotlin.time.TimeSource
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.coroutines.flow.MutableStateFlow
import platform.AVFAudio.AVAudioSession
import platform.AVFAudio.AVAudioSessionCategoryPlayback
import platform.AVFAudio.AVSpeechBoundary
import platform.AVFAudio.AVSpeechSynthesisVoice
import platform.AVFAudio.AVSpeechSynthesizer
import platform.AVFAudio.AVSpeechSynthesizerDelegateProtocol
import platform.AVFAudio.AVSpeechUtterance
import platform.AVFAudio.setActive
import platform.darwin.NSObject

@Composable
internal actual fun rememberSpeaker(): Speaker {
    val speaker = remember { IosSpeaker() }
    DisposableEffect(speaker) { onDispose { speaker.stop() } }
    return speaker
}

@OptIn(ExperimentalForeignApi::class)
private class IosSpeaker : Speaker {
    override val state = MutableStateFlow(SpeechState.IDLE)
    private var last: AVSpeechUtterance? = null
    private var begun = TimeSource.Monotonic.markNow()

    // Kept here: the synthesizer does not hold on to its delegate.
    private val ends = object : NSObject(), AVSpeechSynthesizerDelegateProtocol {
        override fun speechSynthesizer(synthesizer: AVSpeechSynthesizer, didFinishSpeechUtterance: AVSpeechUtterance) {
            if (didFinishSpeechUtterance != last) return
            finish()
            // iOS names a voice whose sound is not on the phone, and then "finishes" at once without a word.
            if (begun.elapsedNow() < 1.seconds) state.value = SpeechState.NO_VOICE
        }
    }
    private val synthesizer by lazy { AVSpeechSynthesizer().also { it.delegate = ends } }

    override fun speak(parts: List<String>) {
        if (parts.isEmpty()) return
        val voice = AVSpeechSynthesisVoice.voiceWithLanguage("tr-TR")
        if (voice == null) {
            state.value = SpeechState.NO_VOICE
            return
        }
        // Heard also when the phone's side switch is on silent: the user asked for it.
        AVAudioSession.sharedInstance().setCategory(AVAudioSessionCategoryPlayback, null)
        state.value = SpeechState.SPEAKING
        begun = TimeSource.Monotonic.markNow()
        parts.forEach { text ->
            val utterance = AVSpeechUtterance.speechUtteranceWithString(text)
            utterance.voice = voice
            last = utterance
            synthesizer.speakUtterance(utterance)
        }
    }

    override fun stop() {
        if (state.value != SpeechState.SPEAKING) return
        last = null
        synthesizer.stopSpeakingAtBoundary(AVSpeechBoundary.AVSpeechBoundaryImmediate)
        finish()
    }

    private fun finish() {
        state.value = SpeechState.IDLE
        AVAudioSession.sharedInstance().setActive(false, null)
    }
}
