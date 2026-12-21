package app.kestelim.web.ui

import app.kestelim.data.cache.CachedResult
import app.kestelim.ui.state.CachedContentViewModel
import kotlin.time.Clock

/** One read-only list/table of the official site, with the offline copy (K-184). */
class WebContentViewModel<T>(
    clock: Clock,
    load: suspend () -> CachedResult<T>,
) : CachedContentViewModel<T, T>(clock, load, { it })
