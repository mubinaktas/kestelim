package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer

/**
 * Which news items and announcements appeared since the user last looked (K-200). Kept on this phone only. What the
 * first reading finds is not new. An entry stops being new when it is opened, or after [NEW_FOR].
 */
class NewMarks(private val cache: JsonCache, private val clock: Clock) {
    @Serializable
    private data class Known(val url: String, val sinceMs: Long)

    private val serializer = ListSerializer(Known.serializer())
    private val _new = MutableStateFlow(fresh(KINDS.flatMap { read(it).orEmpty() }))

    /** Addresses of the entries to mark "Yeni". */
    val new: StateFlow<Set<String>> = _new.asStateFlow()

    /** [urls]: the first page of a list as the site shows it, newest first. */
    internal fun observe(kind: String, urls: List<String>) {
        val known = read(kind)
        val old = known.orEmpty().map { it.url }.toSet()
        // Only what stands above the first known entry is new; an old one can come back when another is deleted.
        val added = if (known == null) emptySet() else urls.takeWhile { it !in old }.toSet()
        val now = clock.now().toEpochMilliseconds()
        write(kind, urls.filter { it !in old }.map { Known(it, if (it in added) now else 0) } + known.orEmpty())
    }

    fun opened(url: String) {
        if (url !in _new.value) return
        KINDS.forEach { kind -> read(kind)?.takeIf { l -> l.any { it.url == url } }?.let { l -> write(kind, l.map { if (it.url == url) Known(url, 0) else it }) } }
    }

    internal fun clear() {
        KINDS.forEach { cache.remove("web.known.$it") }
        _new.value = emptySet()
    }

    private fun read(kind: String) = cache.read("web.known.$kind", serializer)?.value

    private fun write(kind: String, items: List<Known>) {
        cache.write("web.known.$kind", serializer, items.take(MAX))
        _new.value = fresh(KINDS.flatMap { read(it).orEmpty() })
    }

    private fun fresh(items: List<Known>): Set<String> {
        val from = (clock.now() - NEW_FOR).toEpochMilliseconds()
        return items.filter { it.sinceMs > from }.map { it.url }.toSet()
    }

    internal companion object {
        const val NEWS = "news"
        const val ANNOUNCEMENTS = "announcements"
        private val KINDS = listOf(NEWS, ANNOUNCEMENTS)
        private const val MAX = 200
        private val NEW_FOR = 3.days
    }
}
