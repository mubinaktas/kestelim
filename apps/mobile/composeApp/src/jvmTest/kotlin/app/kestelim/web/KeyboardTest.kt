package app.kestelim.web

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.OutlinedTextField
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotFocused
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.runComposeUiTest
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.unit.dp
import app.kestelim.web.ui.KestelWebTheme
import app.kestelim.web.ui.WebFrame
import app.kestelim.web.ui.WebTab
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertTrue

/** The phone's keyboard (K-281): it can be put away without a key of its own, and leaves no empty strip above it. */
@OptIn(ExperimentalTestApi::class)
class KeyboardTest {
    private fun ComposeUiTest.page() = setContent {
        KestelWebTheme(darkTheme = false) {
            WebFrame(WebTab.entries.first()) { m ->
                LazyColumn(m.fillMaxSize().testTag("page")) {
                    item { OutlinedTextField(rememberTextFieldState(), Modifier.testTag("field")) }
                    items(30) { Box(Modifier.fillMaxWidth().height(80.dp).testTag("row$it")) }
                }
            }
        }
    }

    @Test
    fun aTouchBesideTheFieldClosesIt() = runComposeUiTest {
        page()
        onNodeWithTag("field").performClick()
        onNodeWithTag("field").assertIsFocused()
        onNodeWithTag("row2").performTouchInput { click() }
        onNodeWithTag("field").assertIsNotFocused()
    }

    @Test
    fun movingThePageClosesIt() = runComposeUiTest {
        page()
        onNodeWithTag("field").performClick()
        onNodeWithTag("page").performTouchInput { swipeUp(startY = centerY, endY = centerY - 40f) }
        onNodeWithTag("field").assertIsNotFocused()
    }

    @Test
    fun noStripBetweenThePageAndTheKeyboard() = runComposeUiTest {
        setContent {
            KestelWebTheme(darkTheme = false) {
                WebFrame(WebTab.entries.first()) { m -> Box(m.fillMaxSize().windowInsetsPadding(WindowInsets(bottom = 300.dp))) { Box(Modifier.fillMaxSize().testTag("rest")) } }
            }
        }
        val gap = onRoot().getBoundsInRoot().bottom - onNodeWithTag("rest").getBoundsInRoot().bottom
        assertTrue(abs(gap.value - 300f) < 1f, "the keyboard takes 300, the page leaves $gap")
    }
}
