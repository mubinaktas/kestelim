package app.kestelim.data.complaint

import app.kestelim.core.photo.BlobStore
import app.kestelim.data.network.ApiJson
import app.kestelim.data.storage.KeyValueStore
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer

/** A complaint that could not be sent yet (K-064). */
@Serializable
data class PendingComplaint(
    /** Also the Idempotency-Key: every retry is the same submission for the server. */
    val key: String,
    val body: CreateComplaintBody,
    val createdAtMs: Long,
    /** Set when the server refused it (error code); such items wait for the user, not for the network. */
    val rejectedCode: String? = null,
    /** Names of the queued photo files in the [BlobStore] (K-068); already resized and without EXIF. */
    val photos: List<String> = emptyList(),
)

/**
 * Pending complaints in the secure store (Keystore / Keychain), because the text may hold personal
 * details; their photos as app-private files next to it (too large for the Keystore / Keychain).
 * Small and bounded; cleared on logout.
 */
class ComplaintOutbox(private val store: KeyValueStore, private val photoFiles: BlobStore) {

    fun all(): List<PendingComplaint> = try {
        store.getString(KEY)?.let { ApiJson.decodeFromString(SERIALIZER, it) }.orEmpty()
    } catch (e: Exception) {
        store.remove(KEY)
        photoFiles.clear()
        emptyList()
    }

    /** False when the outbox is full; the caller tells the user instead of dropping anything. */
    fun add(item: PendingComplaint, photos: List<ByteArray> = emptyList()): Boolean {
        val items = all().filterNot { it.key == item.key }
        if (items.size >= MAX_ITEMS) return false
        val names = photos.indices.map { photoName(item.key, it) }
        try {
            names.zip(photos).forEach { (name, bytes) -> photoFiles.write(name, bytes) }
        } catch (e: Exception) {
            names.forEach(photoFiles::delete) // e.g. storage full: nothing half-saved, the user is told
            return false
        }
        save(items + item.copy(photos = names))
        return true
    }

    /** The queued photos; a file that went missing is skipped rather than blocking the complaint. */
    fun photosOf(item: PendingComplaint): List<ByteArray> = item.photos.mapNotNull { photoFiles.read(it) }

    fun update(item: PendingComplaint) = save(all().map { if (it.key == item.key) item else it })

    fun remove(key: String) {
        val items = all()
        items.filter { it.key == key }.forEach { item -> item.photos.forEach(photoFiles::delete) }
        save(items.filterNot { it.key == key })
    }

    fun clear() {
        store.remove(KEY)
        photoFiles.clear()
    }

    private fun save(items: List<PendingComplaint>) {
        if (items.isEmpty()) store.remove(KEY) else store.putString(KEY, ApiJson.encodeToString(SERIALIZER, items))
    }

    companion object {
        const val MAX_ITEMS = 10
        private const val KEY = "complaint_outbox"
        private val SERIALIZER = ListSerializer(PendingComplaint.serializer())

        /** Keys are client UUIDs; anything else is reduced to safe file-name characters. */
        internal fun photoName(key: String, index: Int) = "${key.filter { it in 'a'..'z' || it in 'A'..'Z' || it in '0'..'9' || it == '-' }.take(128)}-$index.jpg"
    }
}
