package app.kestelim.testing

import app.kestelim.core.photo.BlobStore

class InMemoryBlobStore : BlobStore {
    val files = linkedMapOf<String, ByteArray>()
    var failWrites = false

    override fun write(name: String, bytes: ByteArray) {
        if (failWrites) throw IllegalStateException("disk full")
        files[name] = bytes.copyOf()
    }

    override fun read(name: String) = files[name]?.copyOf()

    override fun delete(name: String) {
        files.remove(name)
    }

    override fun clear() = files.clear()
}
