package app.kestelim.data.settings

import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class MyNeighborhoodTest {
    @Test
    fun choiceSurvivesARestartAndCanBeCleared() {
        val prefs = InMemoryKeyValueStore()
        MyNeighborhood(prefs).set(NeighborhoodRef("n1", "[ÖRNEK] Mahalle"))
        val again = MyNeighborhood(prefs)
        assertEquals(NeighborhoodRef("n1", "[ÖRNEK] Mahalle"), again.state.value)
        again.set(null)
        assertNull(MyNeighborhood(prefs).state.value)
    }

    @Test
    fun corruptValueIsDropped() {
        val prefs = InMemoryKeyValueStore().apply { putString("settings.myNeighborhood", "{oops") }
        assertNull(MyNeighborhood(prefs).state.value)
        assertNull(prefs.getString("settings.myNeighborhood"))
    }
}
