package app.kestelim.feature.auth

import app.kestelim.R
import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
import app.kestelim.data.auth.LoginOutcome
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

private class FakeAuthRepository : AuthRepository {
    var requestedPhones = mutableListOf<String>()
    var requestResult: AuthResult<Unit> = AuthResult.Success(Unit)
    var validCode = "123456"

    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> {
        requestedPhones += phoneE164
        return requestResult
    }

    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> =
        if (code == validCode) AuthResult.Success(LoginOutcome(isNewUser = true, kvkkConsentRequired = true))
        else AuthResult.Failure(AuthError.OTP_INVALID)

    override suspend fun logout() = Unit
}

@OptIn(ExperimentalCoroutinesApi::class)
class LoginViewModelTest {
    private lateinit var repo: FakeAuthRepository
    private lateinit var vm: LoginViewModel

    @Before
    fun setUp() {
        Dispatchers.setMain(UnconfinedTestDispatcher())
        repo = FakeAuthRepository()
        vm = LoginViewModel(repo)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun `invalid phone shows an error without calling the server`() {
        vm.onPhoneChange("0224 123 45 67")
        vm.submitPhone()
        assertEquals(R.string.error_phone_invalid, vm.state.value.errorRes)
        assertTrue(repo.requestedPhones.isEmpty())
    }

    @Test
    fun `valid phone is normalised and moves to the code step`() {
        vm.onPhoneChange("0532 123 45 67")
        vm.submitPhone()
        val s = vm.state.value
        assertEquals(LoginUiState.Step.CODE, s.step)
        assertEquals("+905321234567", s.phoneE164)
        assertEquals(listOf("+905321234567"), repo.requestedPhones)
        assertFalse(s.isLoading)
    }

    @Test
    fun `server error is mapped to a message`() {
        repo.requestResult = AuthResult.Failure(AuthError.OTP_RATE_LIMITED)
        vm.onPhoneChange("05321234567")
        vm.submitPhone()
        assertEquals(R.string.error_otp_rate_limited, vm.state.value.errorRes)
        assertEquals(LoginUiState.Step.PHONE, vm.state.value.step)
    }

    @Test
    fun `code input keeps digits only, max 6`() {
        vm.onCodeChange("12a3 45678")
        assertEquals("123456", vm.state.value.codeInput)
    }

    @Test
    fun `wrong code shows error and clears the field, right code completes`() {
        vm.onPhoneChange("05321234567")
        vm.submitPhone()

        vm.onCodeChange("000000")
        vm.submitCode()
        assertEquals(R.string.error_otp_invalid, vm.state.value.errorRes)
        assertEquals("", vm.state.value.codeInput)
        assertFalse(vm.state.value.completed)

        vm.onCodeChange("123456")
        assertNull(vm.state.value.errorRes)
        vm.submitCode()
        assertTrue(vm.state.value.completed)
    }
}
