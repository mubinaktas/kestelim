package app.kestelim.a11y

import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.lostfound.LostFoundPhotoDto
import app.kestelim.feature.home.GalleryPhoto
import app.kestelim.feature.home.HeroGallery
import app.kestelim.feature.lostfound.LostFoundPhotoStrip
import kotlin.test.Test

/** Remote photos (K-137): captions, pause control and thumbnails are labelled and ≥ 48dp, at 100 % and 200 %. */
@OptIn(ExperimentalTestApi::class)
class MediaA11yTest {

    // Unresolvable on purpose: tests never touch the network, the placeholder stays visible.
    private val photos = listOf(
        GalleryPhoto("1", "Kestel Kalesi", "Kale Mahallesi", "Ayşe Örnek", "https://example.invalid/1.webp"),
        GalleryPhoto("2", "Uludağ eteği", null, "Mehmet Örnek", "https://example.invalid/2.webp"),
    )

    @Test
    fun heroGalleryCaptionAndPauseButton() = scales { scale ->
        mainClock.autoAdvance = false
        setContent { A11yHost(scale) { HeroGallery(photos) } }
        // String resources load asynchronously; stay well below the 8 s slideshow interval.
        waitUntil(timeoutMillis = 5_000) {
            mainClock.advanceTimeByFrame()
            onAllNodesWithText("Kale Mahallesi · Fotoğraf: Ayşe Örnek").fetchSemanticsNodes().isNotEmpty()
        }
        onNodeWithText("Kestel Kalesi").assertExists()
        onNodeWithText("Kale Mahallesi · Fotoğraf: Ayşe Örnek").assertExists()
        onNodeWithText("1 / 2").assertExists()
        onNodeWithContentDescription("Fotoğraf geçişini durdur").assertHasClickAction().performClick()
        mainClock.advanceTimeByFrame()
        onNodeWithContentDescription("Fotoğraf geçişini başlat").assertExists()
        assertAccessible(density)
    }

    @Test
    fun emptyGalleryShowsPlaceholderWithoutControls() = scales { scale ->
        setContent { A11yHost(scale) { HeroGallery(emptyList()) } }
        onNodeWithText("Kestel").assertExists()
        onNodeWithContentDescription("Fotoğraf geçişini durdur").assertDoesNotExist()
        assertAccessible(density)
    }

    @Test
    fun singlePhotoHasNoSlideshowControl() = scales { scale ->
        setContent { A11yHost(scale) { HeroGallery(photos.take(1)) } }
        onNodeWithText("1 / 1").assertDoesNotExist()
        onNodeWithContentDescription("Fotoğraf geçişini durdur").assertDoesNotExist()
        assertAccessible(density)
    }

    @Test
    fun lostFoundThumbnailsOpenFullScreenViewer() = scales { scale ->
        val dto = listOf(
            LostFoundPhotoDto("a", "image/jpeg", url = "https://example.invalid/a.jpg", thumbUrl = "https://example.invalid/a_t.jpg"),
            LostFoundPhotoDto("b", "image/jpeg", url = null),
            LostFoundPhotoDto("c", "image/jpeg", url = "https://example.invalid/c.jpg"),
        )
        setContent { A11yHost(scale) { LostFoundPhotoStrip(dto) } }
        // The photo without a link is skipped, numbering stays continuous.
        onNodeWithContentDescription("Fotoğraf 2, büyütmek için dokunun").assertHasClickAction()
        onNodeWithContentDescription("Fotoğraf 3, büyütmek için dokunun").assertDoesNotExist()
        assertAccessible(density)
        onNodeWithContentDescription("Fotoğraf 1, büyütmek için dokunun").performClick()
        waitForIdle()
        onNodeWithContentDescription("Fotoğrafı kapat").assertHasClickAction().performClick()
        waitForIdle()
        onNodeWithContentDescription("Fotoğrafı kapat").assertDoesNotExist()
    }

    private fun scales(block: androidx.compose.ui.test.ComposeUiTest.(Float) -> Unit) {
        for (scale in listOf(1f, 2f)) runComposeUiTest { block(scale) }
    }
}
