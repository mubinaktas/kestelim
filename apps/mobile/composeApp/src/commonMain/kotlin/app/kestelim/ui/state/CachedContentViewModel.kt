package app.kestelim.ui.state

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.EarlyCopy
import app.kestelim.data.remote.ApiError
import kotlin.time.Clock
import kotlin.time.Instant
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** Screen state for a read-only list that may come from the offline copy. */
data class ContentState<T>(
    val isLoading: Boolean = true,
    val content: T? = null,
    val now: Instant? = null,
    /** Set when [content] is the copy saved on the phone because the network call failed. */
    val offlineSavedAt: Instant? = null,
    /** Set only when there is nothing to show. */
    val error: ApiError? = null,
)

/**
 * Loads once on creation, keeps showing the last content while refreshing, and maps the raw
 * answer with [map] (a mapping failure counts as an unexpected response, never a crash).
 */
open class CachedContentViewModel<D, T>(
    private val clock: Clock,
    private val load: suspend () -> CachedResult<D>,
    private val map: (D) -> T,
) : ViewModel() {

    private val _state = MutableStateFlow(ContentState<T>())
    val state: StateFlow<ContentState<T>> = _state.asStateFlow()

    init {
        refresh()
    }

    private var job: Job? = null

    /** Asked again while the answer is on its way (an impatient second tap), it does nothing. */
    fun refresh() {
        if (job?.isActive == true) return
        _state.update { it.copy(isLoading = true, error = null) }
        job = viewModelScope.launch {
            val result = try {
                withContext(EarlyCopy(::showEarly)) { load() }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                CachedResult(null, null, ApiError(ApiError.Kind.UNKNOWN)) // a mistake of ours is a screen with "Tekrar dene", not a closed app
            }
            val content = result.value?.let { runCatching { map(it) }.getOrNull() }
            _state.update {
                if (content == null) {
                    it.copy(isLoading = false, now = clock.now(), error = result.error ?: ApiError(ApiError.Kind.UNKNOWN))
                } else {
                    it.copy(
                        isLoading = false,
                        content = content,
                        now = clock.now(),
                        offlineSavedAt = if (result.isFromCache) result.savedAt else null,
                        error = null,
                    )
                }
            }
        }
    }

    /** The copy on the phone, until the answer comes; never in the place of something already shown. */
    @Suppress("UNCHECKED_CAST")
    private fun showEarly(saved: Any) {
        val content = runCatching { map(saved as D) }.getOrNull() ?: return
        _state.update { if (it.content == null && it.isLoading) it.copy(content = content, now = clock.now()) else it }
    }
}
