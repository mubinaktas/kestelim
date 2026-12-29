package app.kestelim.web.ui

import app.kestelim.core.location.GeoPoint
import app.kestelim.core.location.LocationProvider
import app.kestelim.core.location.LocationResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import app.kestelim.web.source.Locating
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest

/** The user's position (K-290): asked only when wanted, never kept. */
class WhereaboutsTest {
    private val store = InMemoryKeyValueStore()
    private val cache = JsonCache(store, FakeClock(instant("2026-12-29T09:00:00Z")))
    private var answer: LocationResult = LocationResult.Found(GeoPoint(40.2, 29.21))
    private var may = false
    private val phone = object : LocationProvider {
        override suspend fun current() = answer
        override fun allowed() = may
    }
    private fun where() = Whereabouts(phone, Locating(cache))

    @Test
    fun theHomePageAsksNothingUntilAListWasOpenedAndAllowed() = runTest {
        where().let { it.arriveQuietly(); assertFalse(it.on) }
        where().let { it.arrive(); assertTrue(it.on); it.look(); assertEquals(Whereabouts.State.FOUND, it.state) }
        where().let { it.arriveQuietly(); assertFalse(it.on) }
        may = true
        where().let { it.arriveQuietly(); assertTrue(it.on) }
    }

    @Test
    fun turnedOffItStaysOffAlsoAfterARestart() = runTest {
        val w = where()
        w.arrive(); w.look()
        assertEquals(0, w.metresTo(40.2, 29.21))
        w.turnOff()
        assertNull(w.metresTo(40.2, 29.21))
        assertFalse(where().also { it.arrive() }.on)
    }

    @Test
    fun aRefusalEndsTheAskingAndAShortLossKeepsThePlace() = runTest {
        val w = where()
        w.arrive(); w.look()
        answer = LocationResult.Unavailable
        w.look()
        assertEquals(Whereabouts.State.FOUND, w.state)
        answer = LocationResult.Denied
        w.look()
        assertFalse(w.on)
        assertNull(w.point)
        assertEquals(Whereabouts.State.DENIED, w.state)
    }

    @Test
    fun thePositionIsNotKept() = runTest {
        where().run { arrive(); look() }
        assertFalse(listOf("web.locating").any { store.getString(it).orEmpty().contains("40.2") })
        assertNull(where().point)
    }
}
