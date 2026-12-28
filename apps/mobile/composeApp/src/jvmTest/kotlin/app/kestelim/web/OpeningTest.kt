package app.kestelim.web

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.click
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.runComposeUiTest
import androidx.compose.ui.unit.Density
import app.kestelim.core.locale.LocalAppLocale
import app.kestelim.web.ui.KestelWebTheme
import app.kestelim.web.ui.OPENING_MS
import app.kestelim.web.ui.Opening
import app.kestelim.web.ui.OpeningScene
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import org.jetbrains.skia.EncodedImageFormat

/** The opening (K-280): it ends by itself, a touch ends it sooner, and every moment of it can be drawn. */
@OptIn(ExperimentalTestApi::class)
class OpeningTest {
    @Test
    fun ends_by_itself() = runComposeUiTest {
        var done = 0
        setContent { KestelWebTheme(darkTheme = false) { Opening({ done++ }) } }
        waitUntil(timeoutMillis = 10_000) { done > 0 }
        assertEquals(1, done)
    }

    @Test
    fun a_touch_ends_it() = runComposeUiTest {
        mainClock.autoAdvance = false
        var done = 0
        setContent { KestelWebTheme(darkTheme = false) { Opening({ done++ }, Modifier.testTag("opening")) } }
        mainClock.advanceTimeBy(300)
        assertEquals(0, done)
        onNodeWithTag("opening").performTouchInput { click() }
        mainClock.advanceTimeBy(500)
        assertTrue(done > 0)
    }

    /** With KESTELIM_OPENING set to a directory, also keeps the pictures there. */
    @Test
    fun draws_every_moment() {
        val dpr = if (System.getenv("KESTELIM_OPENING_STEP") != null) 2 else 1
        val out = System.getenv("KESTELIM_OPENING")?.let(::File)
        for ((w, h) in listOf(390 to 844, 844 to 390, 320 to 480)) {
            for (ms in 0..OPENING_MS.toInt() step (System.getenv("KESTELIM_OPENING_STEP")?.toInt() ?: 180)) {
                val scene = ImageComposeScene(w * dpr, h * dpr, Density(dpr.toFloat())) {
                    CompositionLocalProvider(LocalAppLocale provides "tr") { KestelWebTheme(darkTheme = false) { OpeningScene({ ms.toFloat() }, Modifier.fillMaxSize()) } }
                }
                try {
                    scene.render()
                    val png = scene.render(200_000_000L).encodeToData(EncodedImageFormat.PNG)!!.bytes
                    if (out != null) File(out.apply { mkdirs() }, "${w}x$h-${ms.toString().padStart(4, '0')}.png").writeBytes(png)
                } finally {
                    scene.close()
                }
            }
        }
    }
}
