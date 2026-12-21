package app.kestelim.feature.onboarding

import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class OnboardingTest {
    @Test
    fun shownUntilMarkedSeenAndRemembered() {
        val prefs = InMemoryKeyValueStore()
        assertFalse(OnboardingState(prefs).isSeen)

        OnboardingState(prefs).markSeen()

        assertTrue(OnboardingState(prefs).isSeen, "a new instance (app restart) must still know")
    }

    @Test
    fun pagesStopAtTheLastOne() {
        assertEquals(1, OnboardingPages.next(0))
        assertEquals(2, OnboardingPages.next(1))
        assertEquals(2, OnboardingPages.next(2))
        assertFalse(OnboardingPages.isLast(1))
        assertTrue(OnboardingPages.isLast(2))
    }
}
