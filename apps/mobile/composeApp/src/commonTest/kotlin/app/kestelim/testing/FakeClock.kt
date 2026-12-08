package app.kestelim.testing

import kotlin.time.Clock
import kotlin.time.Duration
import kotlin.time.Instant

class FakeClock(var current: Instant) : Clock {
    override fun now(): Instant = current

    fun advance(by: Duration) {
        current += by
    }
}

fun instant(iso: String): Instant = Instant.parse(iso)
