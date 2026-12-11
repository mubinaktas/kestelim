package app.kestelim.ui.security

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SensitiveScreenTrackerTest {
    @Test
    fun overlappingScreensKeepProtectionUntilTheLastLeaves() {
        val t = SensitiveScreenTracker()
        assertFalse(t.isActive)

        t.enter() // e.g. login
        t.enter() // next screen enters before the previous one leaves (transition)
        t.exit()
        assertTrue(t.isActive)

        t.exit()
        assertFalse(t.isActive)
    }

    @Test
    fun extraExitNeverGoesNegative() {
        val t = SensitiveScreenTracker()
        t.exit()
        t.enter()
        assertTrue(t.isActive)
        assertEquals(1, t.countForTest.value)
    }
}
