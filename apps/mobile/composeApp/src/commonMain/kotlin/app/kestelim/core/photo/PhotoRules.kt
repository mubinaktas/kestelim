package app.kestelim.core.photo

import kotlin.math.max
import kotlin.math.roundToInt

/** Complaint photo limits shared by Android and iOS (CLAUDE.md §6.4, K-068). */
object PhotoRules {
    /** Same as the API (MAX_PHOTOS_PER_KIND). */
    const val MAX_PHOTOS = 5

    /** Long edge after resizing: enough to see a pothole, small on a slow connection. */
    const val MAX_EDGE_PX = 1600

    /** JPEG qualities tried in order until the file is under [TARGET_BYTES]. */
    val QUALITY_STEPS = listOf(80, 65, 50)

    /** Aim per photo; five photos stay around 2–3 MB in total on a 3G connection. */
    const val TARGET_BYTES = 700_000

    /** Server limit (MAX_UPLOAD_BYTES); larger results are not attached. */
    const val SERVER_MAX_BYTES = 8 * 1024 * 1024

    /** Size that fits [width]×[height] within [maxEdge] on the long side, keeping the aspect ratio; never upscales. */
    fun fitWithin(width: Int, height: Int, maxEdge: Int = MAX_EDGE_PX): Pair<Int, Int> {
        require(width > 0 && height > 0) { "empty image" }
        val longEdge = max(width, height)
        if (longEdge <= maxEdge) return width to height
        val scale = maxEdge.toDouble() / longEdge
        return max(1, (width * scale).roundToInt()) to max(1, (height * scale).roundToInt())
    }

    /**
     * Power-of-two decoder subsampling that keeps the long edge at least [maxEdge], so a 12 MP photo
     * is never fully decoded into memory on a 2 GB phone (CLAUDE.md §9).
     */
    fun sampleSize(width: Int, height: Int, maxEdge: Int = MAX_EDGE_PX): Int {
        val longEdge = max(width, height)
        var sample = 1
        while (longEdge / (sample * 2) >= maxEdge) sample *= 2
        return sample
    }
}
