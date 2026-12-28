package app.kestelim

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.window.ComposeViewport
import app.kestelim.core.PlatformInfo
import app.kestelim.core.photo.BlobStore
import app.kestelim.data.storage.KeyValueStore
import app.kestelim.di.AppContainer
import io.ktor.client.engine.js.Js

/**
 * The app in a browser (K-208). The municipality's sites do not let other sites read them from a browser, so the
 * page that hosts the app decides where their pages come from: see `fetch` in resources/index.html.
 */
@OptIn(ExperimentalComposeUiApi::class)
fun main() {
    val container = AppContainer(
        apiBaseUrl = serverAddress(),
        httpEngine = Js.create(),
        secureStore = MemoryStore(), // nothing secret is ever written to a browser
        prefsStore = BrowserStore,
        platformInfo = PlatformInfo(platform = "WEB", appVersion = "web", model = null),
        complaintPhotoStore = NoBlobs,
    )
    ComposeViewport(viewportContainerId = "app") {
        CompositionLocalProvider(LocalUriHandler provides BrowserLinks) { KestelimRoot(container) }
    }
    ready()
}

/**
 * Pages open in a new tab. Mail and phone links do nothing, or leave an empty tab, where the app runs inside another
 * page (K-249), so the address or number is also shown and copied.
 */
private object BrowserLinks : UriHandler {
    override fun openUri(uri: String) {
        val contact = uri.startsWith("mailto:") || uri.startsWith("tel:")
        if (contact) openContact(uri, uri.substringAfter(':').substringBefore('?')) else openPage(uri)
    }
}

private fun openPage(url: String): Unit =
    js("{ const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }")

private fun openContact(url: String, contact: String): Unit = js(
    """{
    const note = (t) => window.kestelimNote && window.kestelimNote(t);
    navigator.clipboard.writeText(contact).then(() => note(contact + ' kopyalandı'), () => note(contact));
    if (window.self === window.top) { const a = document.createElement('a'); a.href = url; document.body.appendChild(a); a.click(); a.remove(); }
    }""",
)

/** The page that hosts the app says where the municipality's panel is, if there is one (K-279). */
private fun serverAddress(): String = js("window.kestelimServer || 'https://yok.invalid/'")

private fun ready(): Unit = js("window.kestelimReady && window.kestelimReady()")

private class MemoryStore : KeyValueStore {
    private val values = mutableMapOf<String, String>()
    override fun getString(key: String) = values[key]
    override fun putString(key: String, value: String) { values[key] = value }
    override fun remove(key: String) { values -= key }
}

/** The browser's own storage; when it is full or refused the app works on, without remembering. */
private object BrowserStore : KeyValueStore {
    override fun getString(key: String): String? = read(key)
    override fun putString(key: String, value: String) = write(key, value)
    override fun remove(key: String) = delete(key)
}

private fun read(key: String): String? = js("{ try { return localStorage.getItem('kestelim.' + key) } catch (e) { return null } }")
private fun write(key: String, value: String): Unit = js("{ try { localStorage.setItem('kestelim.' + key, value) } catch (e) {} }")
private fun delete(key: String): Unit = js("{ try { localStorage.removeItem('kestelim.' + key) } catch (e) {} }")

private object NoBlobs : BlobStore {
    override fun write(name: String, bytes: ByteArray) = Unit
    override fun read(name: String): ByteArray? = null
    override fun delete(name: String) = Unit
    override fun clear() = Unit
}
