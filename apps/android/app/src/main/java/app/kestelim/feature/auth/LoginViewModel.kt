package app.kestelim.feature.auth

import androidx.annotation.StringRes
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.R
import app.kestelim.core.PhoneNumbers
import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LoginUiState(
    val step: Step = Step.PHONE,
    val phoneInput: String = "",
    val codeInput: String = "",
    /** Set once the server accepted the number. */
    val phoneE164: String? = null,
    val isLoading: Boolean = false,
    @StringRes val errorRes: Int? = null,
    val completed: Boolean = false,
) {
    enum class Step { PHONE, CODE }

    val canSubmitPhone: Boolean get() = !isLoading && phoneInput.isNotBlank()
    val canSubmitCode: Boolean get() = !isLoading && codeInput.length == CODE_LENGTH

    companion object {
        const val CODE_LENGTH = 6
    }
}

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val repository: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(LoginUiState())
    val state: StateFlow<LoginUiState> = _state.asStateFlow()

    fun onPhoneChange(value: String) {
        val cleaned = value.filter { it.isDigit() || it in " +()-" }.take(20)
        _state.update { it.copy(phoneInput = cleaned, errorRes = null) }
    }

    fun onCodeChange(value: String) {
        val cleaned = value.filter(Char::isDigit).take(LoginUiState.CODE_LENGTH)
        _state.update { it.copy(codeInput = cleaned, errorRes = null) }
    }

    fun submitPhone() {
        val current = _state.value
        if (current.isLoading) return
        val phone = PhoneNumbers.normalizeTrMobile(current.phoneInput)
        if (phone == null) {
            _state.update { it.copy(errorRes = R.string.error_phone_invalid) }
            return
        }
        requestCode(phone)
    }

    fun resendCode() {
        val phone = _state.value.phoneE164 ?: return
        if (_state.value.isLoading) return
        requestCode(phone)
    }

    fun submitCode() {
        val current = _state.value
        val phone = current.phoneE164 ?: return
        if (!current.canSubmitCode) return
        _state.update { it.copy(isLoading = true, errorRes = null) }
        viewModelScope.launch {
            when (val result = repository.verifyOtp(phone, current.codeInput)) {
                is AuthResult.Success -> _state.update { it.copy(isLoading = false, completed = true) }
                is AuthResult.Failure -> _state.update {
                    it.copy(isLoading = false, errorRes = result.error.messageRes(), codeInput = "")
                }
            }
        }
    }

    fun changeNumber() {
        _state.update { it.copy(step = LoginUiState.Step.PHONE, codeInput = "", errorRes = null) }
    }

    private fun requestCode(phone: String) {
        _state.update { it.copy(isLoading = true, errorRes = null) }
        viewModelScope.launch {
            when (val result = repository.requestOtp(phone)) {
                is AuthResult.Success -> _state.update {
                    it.copy(isLoading = false, step = LoginUiState.Step.CODE, phoneE164 = phone, codeInput = "")
                }
                is AuthResult.Failure -> _state.update {
                    it.copy(isLoading = false, errorRes = result.error.messageRes())
                }
            }
        }
    }
}

@StringRes
fun AuthError.messageRes(): Int = when (this) {
    AuthError.PHONE_INVALID -> R.string.error_phone_invalid
    AuthError.OTP_INVALID -> R.string.error_otp_invalid
    AuthError.OTP_EXPIRED -> R.string.error_otp_expired
    AuthError.OTP_TOO_MANY_ATTEMPTS -> R.string.error_otp_too_many
    AuthError.OTP_RATE_LIMITED -> R.string.error_otp_rate_limited
    AuthError.SMS_UNAVAILABLE -> R.string.error_sms_unavailable
    AuthError.ACCOUNT_DISABLED -> R.string.error_account_disabled
    AuthError.NETWORK -> R.string.error_network
    AuthError.UNKNOWN -> R.string.error_unknown
}
