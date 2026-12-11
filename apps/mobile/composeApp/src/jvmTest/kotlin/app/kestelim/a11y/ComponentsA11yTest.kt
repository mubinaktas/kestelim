package app.kestelim.a11y

import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.Text
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.ui.components.EmergencyCallout
import app.kestelim.ui.components.ErrorState
import app.kestelim.ui.components.InfoBanner
import app.kestelim.ui.components.PrimaryButton
import app.kestelim.ui.components.ScreenScaffold
import app.kestelim.ui.components.SecondaryButton
import app.kestelim.ui.components.StatusBadge
import app.kestelim.ui.components.StatusTone
import kotlin.test.Test
import kotlin.test.assertTrue

@OptIn(ExperimentalTestApi::class)
class ComponentsA11yTest {

    @Test
    fun sharedComponentsAreLabelledAndBigEnough() = runComposeUiTest {
        setContent {
            A11yHost {
                Column {
                    PrimaryButton("Randevu al", onClick = {})
                    SecondaryButton("Telefonla ulaşın", onClick = {}, icon = Icons.Filled.Call)
                    ErrorState(message = "Bağlantı yok", onRetry = {}, onCallAlternative = {})
                    InfoBanner(title = "Güncel olmayabilir", tone = StatusTone.WARNING, actionLabel = "Ara", onAction = {})
                    StatusBadge("Dolu", StatusTone.ERROR)
                    EmergencyCallout()
                }
            }
        }
        assertTrue(clickableCount() >= 5)
        assertAccessible(density)
        onNodeWithText("Randevu al").assertHasClickAction()
    }

    @Test
    fun backButtonIsAnnounced() = runComposeUiTest {
        setContent { A11yHost { ScreenScaffold(title = "Eczaneler", onBack = {}) { Text("içerik") } } }
        assertAccessible(density)
        onNodeWithContentDescription("Geri").assertHasClickAction()
    }
}
