package app.kestelim.web

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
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
import app.kestelim.web.source.ReportDraft
import app.kestelim.web.ui.ReportScreen
import app.kestelim.web.ui.ReportViewModel
import kotlin.test.Test
import kotlin.test.assertEquals

/** A form that is left half-way comes back as it was (K-269). */
@OptIn(ExperimentalTestApi::class)
class ReportDraftTest {
    @Test
    fun whatWasWrittenComesBackAndCanBeCleared() = runComposeUiTest {
        var kept: ReportDraft? = null
        var open by mutableStateOf(true)
        setContent { CompositionLocalProvider(LocalAppLocale provides "tr") { if (open) ReportScreen(ReportViewModel(), draft = kept, onDraft = { kept = it }) } }
        val list = onNode(hasScrollToNodeAction())
        list.performScrollToNode(hasText("Fotoğrafsız devam et"))
        onNodeWithText("Fotoğrafsız devam et").performClick()
        waitForIdle()
        list.performScrollToNode(hasText("Açıklama"))
        onNodeWithText("Açıklama").performTextInput("Lamba yanmıyor.")
        waitForIdle()
        assertEquals(null, kept) // the pause after the last letter is not over yet
        open = false

        waitForIdle()
        assertEquals("Lamba yanmıyor.", kept?.text)

        open = true
        waitForIdle()
        onNodeWithText("Baştan başla").performClick()
        mainClock.advanceTimeBy(1_000)
        waitForIdle()
        assertEquals("", kept?.text)
        onAllNodesWithText("Baştan başla").assertCountEquals(0)
    }
}
