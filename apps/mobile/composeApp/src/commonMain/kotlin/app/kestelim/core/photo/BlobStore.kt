package app.kestelim.core.photo

import kotlinx.io.buffered
import kotlinx.io.files.FileSystem
import kotlinx.io.files.Path
import kotlinx.io.files.SystemFileSystem
import kotlinx.io.readByteArray

/** Small binary files by name (queued complaint photos, K-068). */
interface BlobStore {
    fun write(name: String, bytes: ByteArray)
    fun read(name: String): ByteArray?
    fun delete(name: String)
    fun clear()
}

/**
 * Files in one app-private directory that is excluded from backups
 * (Android: noBackupFilesDir; iOS: Application Support, excluded from iCloud backup).
 */
class FileBlobStore(directory: String, private val fs: FileSystem = SystemFileSystem) : BlobStore {

    private val dir = Path(directory)

    override fun write(name: String, bytes: ByteArray) {
        val target = path(name)
        fs.createDirectories(dir)
        val tmp = Path(dir, "$name.tmp")
        fs.sink(tmp).buffered().use { it.write(bytes) }
        fs.atomicMove(tmp, target) // a crash never leaves half a photo under the real name
    }

    override fun read(name: String): ByteArray? = try {
        fs.source(path(name)).buffered().use { it.readByteArray() }
    } catch (e: Exception) {
        null
    }

    override fun delete(name: String) {
        runCatching { fs.delete(path(name), mustExist = false) }
    }

    override fun clear() {
        if (!fs.exists(dir)) return
        runCatching { fs.list(dir).forEach { fs.delete(it, mustExist = false) } }
    }

    private fun path(name: String): Path {
        require(SAFE_NAME.matches(name)) { "bad blob name" }
        return Path(dir, name)
    }

    private companion object {
        val SAFE_NAME = Regex("[A-Za-z0-9_-][A-Za-z0-9_.-]{0,159}")
    }
}
