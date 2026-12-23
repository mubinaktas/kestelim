package app.kestelim

import androidx.compose.ui.ExperimentalComposeUiApi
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
        apiBaseUrl = "https://localhost/", // the website-derived edition never calls it
        httpEngine = Js.create(),
        secureStore = MemoryStore(), // nothing secret is ever written to a browser
        prefsStore = BrowserStore,
        platformInfo = PlatformInfo(platform = "WEB", appVersion = "web", model = null),
        complaintPhotoStore = NoBlobs,
    )
    ComposeViewport(viewportContainerId = "app") { KestelimRoot(container) }
    ready()
}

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
