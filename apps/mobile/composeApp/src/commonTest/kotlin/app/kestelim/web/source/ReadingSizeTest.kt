package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals

class ReadingSizeTest {
    @Test
    fun growsStepByStepThenStartsAgainAndIsRemembered() {
        val cache = JsonCache(InMemoryKeyValueStore())
        val size = ReadingSize(cache)
        assertEquals(ReadingSize.Step.NORMAL, size.step.value)
        size.next()
        size.next()
        assertEquals(ReadingSize.Step.LARGEST, ReadingSize(cache).step.value)
        size.next()
        assertEquals(ReadingSize.Step.NORMAL, ReadingSize(cache).step.value)
    }
}
