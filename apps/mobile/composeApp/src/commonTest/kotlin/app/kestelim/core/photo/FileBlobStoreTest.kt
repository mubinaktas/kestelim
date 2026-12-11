package app.kestelim.core.photo

import kotlin.random.Random
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlinx.io.files.Path
import kotlinx.io.files.SystemFileSystem
import kotlinx.io.files.SystemTemporaryDirectory

class FileBlobStoreTest {
    private val dir = Path(SystemTemporaryDirectory, "kestelim-blob-test-${Random.nextLong().toULong()}")
    private val store = FileBlobStore(dir.toString())

    @AfterTest
    fun cleanUp() {
        store.clear()
        runCatching { SystemFileSystem.delete(dir, mustExist = false) }
    }

    @Test
    fun writeReadDeleteAndClear() {
        val bytes = TestJpeg.clean()
        store.write("k1-0.jpg", bytes)
        store.write("k1-1.jpg", byteArrayOf(1, 2, 3))

        assertContentEquals(bytes, store.read("k1-0.jpg"))

        store.delete("k1-0.jpg")
        assertNull(store.read("k1-0.jpg"))

        store.clear()
        assertNull(store.read("k1-1.jpg"))
        assertNull(store.read("never-written.jpg"))
    }

    @Test
    fun namesCannotLeaveTheDirectory() {
        assertFailsWith<IllegalArgumentException> { store.write("../escape.jpg", byteArrayOf(1)) }
        assertFailsWith<IllegalArgumentException> { store.write("..", byteArrayOf(1)) }
        assertFailsWith<IllegalArgumentException> { store.write("a/b.jpg", byteArrayOf(1)) }
    }
}
