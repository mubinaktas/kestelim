package app.kestelim.core.photo

import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

internal object TestJpeg {
    private fun seg(marker: Int, payload: ByteArray): ByteArray {
        val len = payload.size + 2
        return byteArrayOf(0xFF.toByte(), marker.toByte(), (len shr 8).toByte(), len.toByte()) + payload
    }

    val SOI = byteArrayOf(0xFF.toByte(), 0xD8.toByte())
    val EOI = byteArrayOf(0xFF.toByte(), 0xD9.toByte())
    val JFIF = seg(0xE0, "JFIF".encodeToByteArray() + byteArrayOf(0, 1, 1, 0, 0, 1, 0, 1, 0, 0))
    val EXIF_GPS = seg(0xE1, "Exif".encodeToByteArray() + byteArrayOf(0, 0) + "GPSLatitude 40.19 GPSLongitude 29.21".encodeToByteArray())
    val XMP = seg(0xE1, "http://ns.adobe.com/xap/1.0/".encodeToByteArray() + byteArrayOf(0) + "<x:xmpmeta/>".encodeToByteArray())
    val ICC = seg(0xE2, "ICC_PROFILE".encodeToByteArray() + byteArrayOf(0, 1, 1))
    val COMMENT = seg(0xFE, "Kamera: Telefon X".encodeToByteArray())
    val DQT = seg(0xDB, ByteArray(65) { it.toByte() })
    val SOF0 = seg(0xC0, byteArrayOf(8, 0, 16, 0, 16, 1, 1, 0x11, 0))
    val DHT = seg(0xC4, ByteArray(20) { 1 })

    /** Scan data may contain stuffed 0xFF00 and restart markers; it must be copied untouched. */
    val SCAN = seg(0xDA, byteArrayOf(1, 1, 0, 0, 0x3F, 0)) +
        byteArrayOf(0x12, 0xFF.toByte(), 0x00, 0x34, 0xFF.toByte(), 0xD0.toByte(), 0x56, 0x78)

    fun withMetadata() = SOI + JFIF + EXIF_GPS + XMP + ICC + COMMENT + DQT + SOF0 + DHT + SCAN + EOI
    fun clean() = SOI + JFIF + DQT + SOF0 + DHT + SCAN + EOI
}

class JpegMetadataTest {

    @Test
    fun removesExifGpsXmpIccAndComments() {
        val stripped = JpegMetadata.strip(TestJpeg.withMetadata())

        assertContentEquals(TestJpeg.clean(), stripped)
        assertFalse(stripped!!.decodeToString().contains("GPS"), "no location left in the file")
    }

    @Test
    fun aCleanJpegIsUnchanged() {
        assertContentEquals(TestJpeg.clean(), JpegMetadata.strip(TestJpeg.clean()))
        assertFalse(JpegMetadata.hasMetadata(TestJpeg.clean()))
        assertTrue(JpegMetadata.hasMetadata(TestJpeg.withMetadata()))
    }

    @Test
    fun fillBytesBeforeAMarkerAreAccepted() {
        val withFill = TestJpeg.SOI + byteArrayOf(0xFF.toByte()) + TestJpeg.EXIF_GPS + TestJpeg.DQT + TestJpeg.SCAN + TestJpeg.EOI
        assertContentEquals(TestJpeg.SOI + TestJpeg.DQT + TestJpeg.SCAN + TestJpeg.EOI, JpegMetadata.strip(withFill))
    }

    @Test
    fun notAJpegOrBrokenIsRefused() {
        assertNull(JpegMetadata.strip("‰PNG....".encodeToByteArray()))
        assertNull(JpegMetadata.strip(ByteArray(0)))
        // Segment length points past the end of the file.
        assertNull(JpegMetadata.strip(TestJpeg.SOI + byteArrayOf(0xFF.toByte(), 0xE1.toByte(), 0x7F, 0x00, 1, 2)))
        // Garbage instead of a marker.
        assertNull(JpegMetadata.strip(TestJpeg.SOI + byteArrayOf(0x00, 0x11, 0x22, 0x33)))
        // Metadata but no image data at all.
        assertNull(JpegMetadata.strip(TestJpeg.SOI + TestJpeg.EXIF_GPS))
    }
}
