package app.kestelim.web.source

import app.kestelim.data.cache.JsonCache
import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.test.runTest

class CoversTest {
    private val cache = JsonCache(InMemoryKeyValueStore())
    private val url = "https://www.kestel.bel.tr/duyurular/x"
    private var asked = 0
    private fun covers(vararg images: String, online: Boolean = true) = Covers(cache) { address ->
        asked++
        if (online) SitePageParser.parse(WebFixtures.ANN_DETAIL, address, 0)!!.copy(images = images.toList()) else null
    }

    @Test
    fun thePageIsReadOnceAlsoAfterARestart() = runTest {
        assertEquals("https://www.kestel.bel.tr/a.webp", covers("https://www.kestel.bel.tr/a.webp", "b").find(url))
        assertEquals("https://www.kestel.bel.tr/a.webp", covers().find(url))
        assertEquals(1, asked)
    }

    @Test
    fun aPageWithoutAPictureIsNotAskedAgain() = runTest {
        assertEquals("", covers().find(url))
        assertEquals("", covers("later").find(url))
        assertEquals(1, asked)
    }

    @Test
    fun withoutInternetItIsTriedAgainNextTime() = runTest {
        assertEquals(null, covers("a", online = false).find(url))
        assertEquals("a", covers("a").find(url))
    }
}
