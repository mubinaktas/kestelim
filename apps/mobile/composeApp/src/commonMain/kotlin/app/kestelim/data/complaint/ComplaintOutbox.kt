package app.kestelim.data.complaint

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
)

/**
 * Pending complaints in the secure store (Keystore / Keychain), because the text may hold personal
 * details. Small and bounded; cleared on logout.
 */
class ComplaintOutbox(private val store: KeyValueStore) {

    fun all(): List<PendingComplaint> = try {
        store.getString(KEY)?.let { ApiJson.decodeFromString(SERIALIZER, it) }.orEmpty()
    } catch (e: Exception) {
        store.remove(KEY)
        emptyList()
    }

    /** False when the outbox is full; the caller tells the user instead of dropping anything. */
    fun add(item: PendingComplaint): Boolean {
        val items = all().filterNot { it.key == item.key }
        if (items.size >= MAX_ITEMS) return false
        save(items + item)
        return true
    }

    fun update(item: PendingComplaint) = save(all().map { if (it.key == item.key) item else it })

    fun remove(key: String) = save(all().filterNot { it.key == key })

    fun clear() = store.remove(KEY)

    private fun save(items: List<PendingComplaint>) {
        if (items.isEmpty()) store.remove(KEY) else store.putString(KEY, ApiJson.encodeToString(SERIALIZER, items))
    }

    companion object {
        const val MAX_ITEMS = 10
        private const val KEY = "complaint_outbox"
        private val SERIALIZER = ListSerializer(PendingComplaint.serializer())
    }
}
