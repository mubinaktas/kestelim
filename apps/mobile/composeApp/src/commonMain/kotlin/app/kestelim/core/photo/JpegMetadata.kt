package app.kestelim.core.photo

/**
 * Removes every metadata segment from a JPEG on the phone, before anything is queued or sent
 * (CLAUDE.md §10.2: no GPS EXIF from citizens' photos; the server strips it again, K-068).
 *
 * Kept: SOI, JFIF (APP0), quantisation/Huffman tables, frame and scan data.
 * Dropped: APP1–APP15 (EXIF with GPS and device model, XMP, ICC, maker notes …) and COM.
 */
object JpegMetadata {

    /** The image without metadata, or null when [jpeg] is not a well-formed JPEG (then it is not used at all). */
    fun strip(jpeg: ByteArray): ByteArray? {
        if (jpeg.size < 4 || jpeg.u(0) != 0xFF || jpeg.u(1) != 0xD8) return null
        val out = ByteArray(jpeg.size)
        var n = 0
        fun copy(from: Int, to: Int) {
            jpeg.copyInto(out, n, from, to)
            n += to - from
        }
        copy(0, 2)
        var i = 2
        while (i + 1 < jpeg.size) {
            if (jpeg.u(i) != 0xFF) return null
            // Any number of 0xFF fill bytes may precede a marker.
            while (i + 1 < jpeg.size && jpeg.u(i + 1) == 0xFF) i++
            if (i + 1 >= jpeg.size) return null
            val marker = jpeg.u(i + 1)
            when {
                marker == EOI -> {
                    copy(i, i + 2)
                    return out.copyOf(n)
                }
                // Start of scan: entropy-coded data follows up to EOI; no metadata segments inside.
                marker == SOS -> {
                    copy(i, jpeg.size)
                    return out.copyOf(n)
                }
                marker in RST || marker == TEM -> {
                    copy(i, i + 2)
                    i += 2
                }
                else -> {
                    if (i + 3 >= jpeg.size) return null
                    val length = (jpeg.u(i + 2) shl 8) or jpeg.u(i + 3)
                    val end = i + 2 + length
                    if (length < 2 || end > jpeg.size) return null
                    if (!isMetadata(marker)) copy(i, end)
                    i = end
                }
            }
        }
        return null // no image data
    }

    /** True when [jpeg] still carries a segment [strip] would remove. */
    fun hasMetadata(jpeg: ByteArray): Boolean = strip(jpeg)?.size?.let { it != jpeg.size } ?: false

    fun isJpeg(bytes: ByteArray): Boolean = bytes.size >= 3 && bytes.u(0) == 0xFF && bytes.u(1) == 0xD8 && bytes.u(2) == 0xFF

    private fun isMetadata(marker: Int) = marker in APP1..APP15 || marker == COM

    private fun ByteArray.u(i: Int) = this[i].toInt() and 0xFF

    private const val EOI = 0xD9
    private const val SOS = 0xDA
    private const val TEM = 0x01
    private const val APP1 = 0xE1
    private const val APP15 = 0xEF
    private const val COM = 0xFE
    private val RST = 0xD0..0xD7
}
