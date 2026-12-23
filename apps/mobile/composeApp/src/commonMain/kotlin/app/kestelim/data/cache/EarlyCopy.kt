package app.kestelim.data.cache

import kotlin.coroutines.AbstractCoroutineContextElement
import kotlin.coroutines.CoroutineContext

/**
 * Put around a load by a screen that has nothing to show yet: the copy on the phone is handed over at once, while the
 * network is asked (K-209). [show] gets the same type the load itself returns, and may be called on any thread.
 */
class EarlyCopy(val show: (Any) -> Unit) : AbstractCoroutineContextElement(EarlyCopy) {
    companion object Key : CoroutineContext.Key<EarlyCopy>
}
