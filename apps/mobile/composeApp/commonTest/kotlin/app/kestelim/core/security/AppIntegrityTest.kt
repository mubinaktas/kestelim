package app.kestelim.core.security

import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals

class AppIntegrityTest {
    @Test
    fun defaultReportsNotConfiguredInsteadOfFailingLogin() = runTest {
        assertEquals(
            IntegrityResult.Unavailable(IntegrityResult.Reason.NOT_CONFIGURED),
            NoAppIntegrity.attest("nonce"),
        )
    }
}
