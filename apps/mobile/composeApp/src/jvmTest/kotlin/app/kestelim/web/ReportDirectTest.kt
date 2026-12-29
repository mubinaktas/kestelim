package app.kestelim.web

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.core.locale.LocalAppLocale
import app.kestelim.data.network.createHttpClient
import app.kestelim.web.request.ReportSender
import app.kestelim.web.request.guestAnswer
import app.kestelim.web.source.ReportDraft
import app.kestelim.web.ui.ReportScreen
import app.kestelim.web.ui.ReportViewModel
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.io.IOException

/** "Belediyeye gönder" (K-279): the report lands in the panel, a lost connection never makes two of it. */
@OptIn(ExperimentalTestApi::class)
class ReportDirectTest {
    private val draft = ReportDraft("Yol ve kaldırım", "Kale", "", "[ÖRNEK] Kaldırım taşı kırık.", "")

    @Test
    fun arrivesAfterALostConnectionWithTheSameKey() = runComposeUiTest {
        val keys = mutableListOf<String?>()
        val arrived = mutableListOf<String>()
        val sender = ReportSender(createHttpClient(MockEngine { r ->
            keys += r.headers[ReportSender.KEY]
            if (keys.size == 1) throw IOException("lost")
            respond(guestAnswer(), HttpStatusCode.Created, headersOf(HttpHeaders.ContentType, "application/json"))
        }, "https://api.example.test/"))
        setContent {
            CompositionLocalProvider(LocalAppLocale provides "tr") {
                ReportScreen(ReportViewModel(), draft = draft, sender = sender, onArrived = { _, s, _ -> arrived += s.trackingNo })
            }
        }
        val list = onNode(hasScrollToNodeAction())
        toTheLastStep()
        list.performScrollToNode(hasText("Ad soyad"))
        onNode(hasText("Ad soyad")).performTextInput("[ÖRNEK] Vatandaş")
        // Nothing goes out before the notice is ticked (K-282).
        list.performScrollToNode(hasText("Belediyeye gönder"))
        onNodeWithText("Belediyeye gönder").performClick()
        waitForIdle()
        assertEquals(0, keys.size)
        list.performScrollToNode(hasText("Okudum", substring = true))
        onNode(hasText("Okudum", substring = true)).performClick()
        list.performScrollToNode(hasText("Belediyeye gönder"))
        onNodeWithText("Belediyeye gönder").performClick()
        waitUntil(timeoutMillis = 10_000) { onAllNodes(hasText("Bağlantı kurulamadı", substring = true)).fetchSemanticsNodes().isNotEmpty() }
        assertEquals(emptyList(), arrived)

        onNodeWithText("Belediyeye gönder").performClick()
        waitUntil(timeoutMillis = 10_000) { onAllNodesWithText("KST-2026-000012").fetchSemanticsNodes().isNotEmpty() }
        assertEquals(2, keys.size)
        assertEquals(keys[0], keys[1])
        assertEquals(listOf("KST-2026-000012"), arrived)

        // The next one starts from an empty form.
        onNodeWithText("Yeni istek veya şikâyet yaz").performClick()
        waitForIdle()
        onAllNodesWithText("[ÖRNEK] Kaldırım taşı kırık.").assertCountEquals(0)
    }

    @Test
    fun withoutAServerOnlyMailAndWhatsAppAreOffered() = runComposeUiTest {
        setContent { CompositionLocalProvider(LocalAppLocale provides "tr") { ReportScreen(ReportViewModel(), draft = draft) } }
        toTheLastStep()
        onNode(hasScrollToNodeAction()).performScrollToNode(hasText("E-postayla gönder"))
        onAllNodesWithText("Belediyeye gönder").assertCountEquals(0)
    }

    /** From the photo over the subject to the name. */
    private fun ComposeUiTest.toTheLastStep() {
        val list = onNode(hasScrollToNodeAction())
        listOf("Fotoğrafsız devam et", "Devam et").forEach {
            list.performScrollToNode(hasText(it))
            onNodeWithText(it).performClick()
            waitForIdle()
        }
    }

    @Test
    fun aStepWithoutItsAnswersDoesNotLetGo() = runComposeUiTest {
        setContent { CompositionLocalProvider(LocalAppLocale provides "tr") { ReportScreen(ReportViewModel()) } }
        toTheLastStep()
        onAllNodesWithText("Ad soyad").assertCountEquals(0)
        onNode(hasScrollToNodeAction()).performScrollToNode(hasText("Bir konu seçin."))
    }
}
