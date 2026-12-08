package app.kestelim.core.photo

import kotlin.test.Test
import kotlin.test.assertEquals

class PhotoRulesTest {

    @Test
    fun largePhotosShrinkToTheLongEdgeKeepingTheRatio() {
        assertEquals(1600 to 1200, PhotoRules.fitWithin(4000, 3000))
        assertEquals(900 to 1600, PhotoRules.fitWithin(2250, 4000))
        assertEquals(1600 to 1, PhotoRules.fitWithin(8000, 2), "very thin images keep at least one pixel")
    }

    @Test
    fun smallPhotosAreNeverUpscaled() {
        assertEquals(800 to 600, PhotoRules.fitWithin(800, 600))
        assertEquals(1600 to 1600, PhotoRules.fitWithin(1600, 1600))
    }

    @Test
    fun decoderSubsamplingStaysAboveTheTarget() {
        assertEquals(2, PhotoRules.sampleSize(4000, 3000)) // 2000 px ≥ 1600, 1000 px would be too small
        assertEquals(4, PhotoRules.sampleSize(8000, 6000))
        assertEquals(1, PhotoRules.sampleSize(3000, 2000))
        assertEquals(1, PhotoRules.sampleSize(640, 480))
    }
}
