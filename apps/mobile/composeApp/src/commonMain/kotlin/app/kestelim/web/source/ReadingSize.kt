package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.builtins.serializer

/** How large the text of an article is shown, on top of the phone's own text size (K-205). Kept on this phone. */
class ReadingSize(private val cache: JsonCache?) {
    enum class Step(val factor: Float) { NORMAL(1f), LARGE(1.2f), LARGEST(1.45f) }

    private val _step = MutableStateFlow(cache?.read(KEY, Int.serializer())?.value?.let { Step.entries.getOrNull(it) } ?: Step.NORMAL)
    val step: StateFlow<Step> = _step.asStateFlow()

    /** The next larger size; after the largest, the normal one again. */
    fun next() = set(Step.entries[(_step.value.ordinal + 1) % Step.entries.size])

    internal fun clear() = set(Step.NORMAL)

    private fun set(step: Step) {
        if (step == Step.NORMAL) cache?.remove(KEY) else cache?.write(KEY, Int.serializer(), step.ordinal)
        _step.value = step
    }

    private companion object {
        const val KEY = "web.readingSize"
    }
}
