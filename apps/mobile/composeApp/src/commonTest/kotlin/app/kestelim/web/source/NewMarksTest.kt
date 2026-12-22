package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Duration.Companion.days

class NewMarksTest {
    private val clock = FakeClock(instant("2026-12-21T09:00:00Z"))
    private val cache = JsonCache(InMemoryKeyValueStore(), clock)
    private val marks = NewMarks(cache, clock)

    private fun read(vararg urls: String) = marks.observe(NewMarks.NEWS, urls.toList())

    @Test
    fun theFirstReadingHasNothingNew() {
        read("b", "a")
        assertEquals(emptySet(), marks.new.value)
    }

    @Test
    fun whatIsAddedOnTopIsNewUntilOpenedAlsoAfterARestart() {
        read("b", "a")
        read("d", "c", "b", "a")
        assertEquals(setOf("c", "d"), marks.new.value)
        marks.opened("d")
        read("d", "c", "b", "a")
        assertEquals(setOf("c"), NewMarks(cache, clock).new.value)
    }

    @Test
    fun anOldEntryThatMovesUpFromTheNextPageIsNotNew() {
        read("c", "b")
        read("b", "a")
        assertEquals(emptySet(), marks.new.value)
    }

    @Test
    fun afterThreeDaysNothingIsNewAnyMore() {
        read("a")
        read("b", "a")
        clock.advance(4.days)
        read("b", "a")
        assertEquals(emptySet(), marks.new.value)
    }

    @Test
    fun theTwoListsDoNotDisturbEachOther() {
        read("a")
        marks.observe(NewMarks.ANNOUNCEMENTS, listOf("x"))
        marks.observe(NewMarks.ANNOUNCEMENTS, listOf("y", "x"))
        assertEquals(setOf("y"), marks.new.value)
    }
}
