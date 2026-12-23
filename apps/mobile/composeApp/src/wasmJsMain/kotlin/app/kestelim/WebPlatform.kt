package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import kotlinx.coroutines.flow.MutableStateFlow

/** A link to another site opens in a new tab; a click on a real link is what browsers always allow. */
@Composable
internal actual fun rememberPageOpener(toolbarColor: Color): (url: String) -> Boolean = { openTab(it); true }

private fun openTab(url: String): Unit =
    js("{ const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }")

/** The browser's share sheet, or the address on the clipboard with a word about it. */
@Composable
internal actual fun rememberSharer(): (title: String, url: String) -> Unit = { title, url -> share(title, url) }

private fun share(title: String, url: String): Unit = js(
    """{
    const copy = () => navigator.clipboard.writeText(url).then(() => window.kestelimNote && window.kestelimNote('Bağlantı kopyalandı')).catch(() => {});
    if (navigator.share) navigator.share({ title: title, url: url }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy();
    }""",
)

@Composable
internal actual fun rememberSpeaker(): Speaker {
    val speaker = remember { BrowserSpeaker() }
    DisposableEffect(speaker) { onDispose { speaker.stop() } }
    return speaker
}

private class BrowserSpeaker : Speaker {
    override val state = MutableStateFlow(SpeechState.IDLE)
    private var turn = 0

    override fun speak(parts: List<String>) {
        val mine = ++turn
        state.value = SpeechState.SPEAKING
        say(parts.joinToString("\n")) { ok -> if (mine == turn) state.value = if (ok) SpeechState.IDLE else SpeechState.NO_VOICE }
    }

    override fun stop() {
        turn++
        hush()
        state.value = SpeechState.IDLE
    }
}

private fun say(text: String, done: (Boolean) -> Unit): Unit = js(
    """{
    if (!window.speechSynthesis) { done(false); return; }
    speechSynthesis.cancel();
    const parts = text.match(/[^.!?…\n]+[.!?…\n]*/g) || [text];
    parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p); u.lang = 'tr-TR';
        if (i === parts.length - 1) u.onend = () => done(true);
        u.onerror = e => { if (e.error !== 'canceled' && e.error !== 'interrupted') { speechSynthesis.cancel(); done(false); } };
        speechSynthesis.speak(u);
    });
    }""",
)

private fun hush(): Unit = js("{ if (window.speechSynthesis) speechSynthesis.cancel(); }")
