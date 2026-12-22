package app.kestelim.web

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.doubleClick
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.a11y.A11yHost
import app.kestelim.data.cache.CachedResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import app.kestelim.web.source.SitePageParser
import app.kestelim.web.source.WebFixtures
import app.kestelim.web.ui.ImageViewer
import app.kestelim.web.ui.SitePageScreen
import app.kestelim.web.ui.WebContentViewModel
import kotlin.test.Test

/** From the small picture of a page to the full screen and back (K-194). */
@OptIn(ExperimentalTestApi::class)
class ImageViewerTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val url = "https://www.kestel.bel.tr/haberler/ornek"

    private fun SemanticsNodeInteraction.tap(test: ComposeUiTest) {
        val click = fetchSemanticsNode().config[SemanticsActions.OnClick].action!!
        test.runOnUiThread { click() }
        test.waitForIdle()
    }

    @Test
    fun aGalleryPictureOpensAtItsPlaceAndTheButtonsTurnZoomAndClose() = runComposeUiTest {
        val page = SitePageParser.parse(WebFixtures.NEWS_DETAIL, url, 0)!!.copy(images = (1..5).map { "https://www.kestel.bel.tr/upload/$it.webp" })
        val vm = WebContentViewModel(clock) { CachedResult(page, clock.now(), null) }
        setContent { A11yHost(1f) { SitePageScreen(vm, url, "Haber", article = true) } }
        waitForIdle()
        onNode(hasScrollToNodeAction()).performScrollToNode(hasContentDescription("Görsel 3 / 5"))
        onNodeWithContentDescription("Görsel 3 / 5").tap(this)
        onNodeWithText("3 / 5").assertExists()
        onNodeWithContentDescription("Sonraki görsel").tap(this)
        onNodeWithText("4 / 5").assertExists()
        onNodeWithContentDescription("Önceki görsel").tap(this)
        onNodeWithText("3 / 5").assertExists()
        onNodeWithContentDescription("Yakınlaştır").tap(this)
        onNodeWithContentDescription("Uzaklaştır").tap(this)
        onNodeWithContentDescription("Görseli kapat").tap(this)
        onNodeWithText("3 / 5").assertDoesNotExist()
    }

    @Test
    fun aDoubleTapEnlargesAndASecondOneShowsTheWholePictureAgain() = runComposeUiTest {
        setContent { A11yHost(1f) { ImageViewer(listOf("https://www.kestel.bel.tr/upload/1.webp", "https://www.kestel.bel.tr/upload/2.webp"), 0, onClose = {}) } }
        waitForIdle()
        onRoot().performTouchInput { doubleClick(center) }
        waitForIdle()
        onNodeWithContentDescription("Uzaklaştır").assertExists()
        onRoot().performTouchInput { doubleClick(center) }
        waitForIdle()
        onNodeWithContentDescription("Yakınlaştır").assertExists()
    }
}
