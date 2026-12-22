package app.kestelim.web.ui

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/** Enlarging a picture (K-194). */
class ZoomStateTest {
    private val size = Size(400f, 800f)

    @Test
    fun thePointUnderTheFingersStaysThere() {
        val z = ZoomState()
        val finger = Offset(300f, 300f)
        z.transform(size, finger, Offset.Zero, 2f)
        // Where a point of the picture is drawn: centre + (point - centre) * scale + offset.
        val center = Offset(200f, 400f)
        assertEquals(finger, center + (finger - center) * z.scale + z.offset)
    }

    @Test
    fun thePictureCannotBePushedOffTheScreenOrShrunk() {
        val z = ZoomState()
        z.transform(size, Offset(200f, 400f), Offset(5000f, -5000f), 2f)
        assertEquals(Offset(200f, -400f), z.offset)
        z.transform(size, Offset(200f, 400f), Offset.Zero, 0.01f)
        assertEquals(1f, z.scale)
        assertEquals(Offset.Zero, z.offset)
        z.transform(size, Offset(200f, 400f), Offset.Zero, 100f)
        assertEquals(5f, z.scale)
    }

    @Test
    fun theButtonEnlargesAroundTheMiddleAndBack() {
        val z = ZoomState()
        z.toggle()
        assertTrue(z.zoomed)
        assertEquals(Offset.Zero, z.offset)
        z.toggle()
        assertFalse(z.zoomed)
    }
}
