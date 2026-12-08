package app.kestelim.feature.profile

import kotlin.test.Test
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class ProfileRulesTest {
    @Test
    fun namesFollowTheApiRule() {
        assertTrue(ProfileRules.isValidName("Ayşe Yılmaz"))
        assertTrue(ProfileRules.isValidName("  Çağrı Öz-Demir "))
        assertTrue(ProfileRules.isValidName("M. Ali O'Neil"))
        assertFalse(ProfileRules.isValidName("A"))
        assertFalse(ProfileRules.isValidName("-Ali"))
        assertFalse(ProfileRules.isValidName("Ali 2"))
        assertFalse(ProfileRules.isValidName("a".repeat(101)))
    }
}
