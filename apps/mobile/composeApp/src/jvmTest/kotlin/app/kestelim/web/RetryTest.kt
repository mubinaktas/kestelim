package app.kestelim.web

import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.remote.ApiError
import app.kestelim.testing.FakeClock
import app.kestelim.testing.instant
import app.kestelim.web.ui.RetryOnReturn
import app.kestelim.web.ui.WebContentViewModel
import kotlin.test.Test
import kotlin.test.assertEquals

/** An open screen recovers by itself when the connection returns, and gives up after a few tries (K-199). */
@OptIn(ExperimentalTestApi::class)
class RetryTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))

    private fun calls(answer: (Int) -> CachedResult<String>, check: (advance: (Long) -> Int) -> Unit) = runComposeUiTest {
        var calls = 0
        val vm = WebContentViewModel(clock) { calls++; answer(calls) }
        setContent { RetryOnReturn(vm) }
        waitForIdle()
        val shown = calls
        check { ms -> mainClock.advanceTimeBy(ms); waitForIdle(); calls - shown }
    }

    private val failed = CachedResult<String>(null, null, ApiError(ApiError.Kind.NETWORK))

    @Test
    fun itStopsAfterThreeTries() = calls({ failed }) { advance ->
        assertEquals(0, advance(4_000))
        assertEquals(1, advance(2_000))
        assertEquals(2, advance(16_000))
        assertEquals(3, advance(46_000))
        assertEquals(3, advance(300_000))
    }

    @Test
    fun nothingIsAskedAgainOnceThePageIsThere() {
        var total = 0
        calls({ total = it; if (it < 4) failed else CachedResult("ok", clock.now(), null) }) { advance ->
            repeat(3) { advance(50_000) }
            assertEquals(4, total)
            advance(300_000)
            assertEquals(4, total)
        }
    }
}
