package app.kestelim.web

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.web.ui.SearchField
import kotlin.test.Test
import kotlin.test.assertEquals

/** Letters keep their order even when the screen answers late (K-266). */
@OptIn(ExperimentalTestApi::class)
class QuickTypingTest {
    @Test
    fun lettersKeepTheirOrderAndOutsideChangesAreTakenOver() = runComposeUiTest {
        var value by mutableStateOf("")
        setContent { SearchField(value, { value = it }, "Ara") }
        val field = onNode(hasSetTextAction())
        mainClock.autoAdvance = false // the screen does not draw between two letters
        "yeni mahalle".forEach { field.performTextInput(it.toString()) }
        mainClock.autoAdvance = true
        waitForIdle()
        assertEquals("yeni mahalle", value)
        value = "kestel"
        waitForIdle()
        field.assertTextContains("kestel")
        field.performTextInput(" m")
        waitForIdle()
        assertEquals("kestel m", value)
        value = ""
        waitForIdle()
        field.performTextInput("ab")
        waitForIdle()
        assertEquals("ab", value)
    }
}
