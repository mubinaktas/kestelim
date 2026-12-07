package app.kestelim.feature.auth

import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
import app.kestelim.data.auth.LoginOutcome
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

private class FakeAuthRepository : AuthRepository {
    val requestedPhones = mutableListOf<String>()
    var requestResult: AuthResult<Unit> = AuthResult.Success(Unit)
    var validCode = "123456"

    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> {
        requestedPhones += phoneE164
        return requestResult
    }

    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> =
        if (code == validCode) {
            AuthResult.Success(LoginOutcome(isNewUser = true, kvkkConsentRequired = true))
        } else {
            AuthResult.Failure(AuthError.OTP_INVALID)
        }

    override suspend fun logout() = Unit
}

// Names are camelCase: Kotlin/Native (iOS tests) does not accept every character JVM test names allow.
@OptIn(ExperimentalCoroutinesApi::class)
class LoginViewModelTest {
    private lateinit var repo: FakeAuthRepository
    private lateinit var vm: LoginViewModel

    @BeforeTest
    fun setUp() {
        Dispatchers.setMain(UnconfinedTestDispatcher())
        repo = FakeAuthRepository()
        vm = LoginViewModel(repo)
    }

    @AfterTest
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun invalidPhoneShowsErrorWithoutCallingServer() {
        vm.onPhoneChange("0224 123 45 67")
        vm.submitPhone()
        assertEquals(AuthError.PHONE_INVALID, vm.state.value.error)
        assertTrue(repo.requestedPhones.isEmpty())
    }

    @Test
    fun validPhoneIsNormalisedAndMovesToCodeStep() {
        vm.onPhoneChange("0532 123 45 67")
        vm.submitPhone()
        val s = vm.state.value
        assertEquals(LoginUiState.Step.CODE, s.step)
        assertEquals("+905321234567", s.phoneE164)
        assertEquals(listOf("+905321234567"), repo.requestedPhones)
        assertFalse(s.isLoading)
    }

    @Test
    fun serverErrorIsShownAndStepStays() {
        repo.requestResult = AuthResult.Failure(AuthError.OTP_RATE_LIMITED)
        vm.onPhoneChange("05321234567")
        vm.submitPhone()
        assertEquals(AuthError.OTP_RATE_LIMITED, vm.state.value.error)
        assertEquals(LoginUiState.Step.PHONE, vm.state.value.step)
    }

    @Test
    fun codeInputKeepsDigitsOnlyMaxSix() {
        vm.onCodeChange("12a3 45678")
        assertEquals("123456", vm.state.value.codeInput)
    }

    @Test
    fun wrongCodeShowsErrorAndClearsFieldRightCodeCompletes() {
        vm.onPhoneChange("05321234567")
        vm.submitPhone()

        vm.onCodeChange("000000")
        vm.submitCode()
        assertEquals(AuthError.OTP_INVALID, vm.state.value.error)
        assertEquals("", vm.state.value.codeInput)
        assertFalse(vm.state.value.completed)

        vm.onCodeChange("123456")
        assertNull(vm.state.value.error)
        vm.submitCode()
        assertTrue(vm.state.value.completed)
    }
}
