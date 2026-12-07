package app.kestelim.feature.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kestelim.core.PhoneNumbers
import app.kestelim.data.auth.AuthError
import app.kestelim.data.auth.AuthRepository
import app.kestelim.data.auth.AuthResult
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
    /** Mapped to a Turkish message by the screen (see [message]). */
    val error: AuthError? = null,
    val completed: Boolean = false,
) {
    enum class Step { PHONE, CODE }

    val canSubmitPhone: Boolean get() = !isLoading && phoneInput.isNotBlank()
    val canSubmitCode: Boolean get() = !isLoading && codeInput.length == CODE_LENGTH

    companion object {
        const val CODE_LENGTH = 6
    }
}

class LoginViewModel(
    private val repository: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(LoginUiState())
    val state: StateFlow<LoginUiState> = _state.asStateFlow()

    fun onPhoneChange(value: String) {
        val cleaned = value.filter { it.isDigit() || it in " +()-" }.take(20)
        _state.update { it.copy(phoneInput = cleaned, error = null) }
    }

    fun onCodeChange(value: String) {
        val cleaned = value.filter(Char::isDigit).take(LoginUiState.CODE_LENGTH)
        _state.update { it.copy(codeInput = cleaned, error = null) }
    }

    fun submitPhone() {
        val current = _state.value
        if (current.isLoading) return
        val phone = PhoneNumbers.normalizeTrMobile(current.phoneInput)
        if (phone == null) {
            _state.update { it.copy(error = AuthError.PHONE_INVALID) }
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
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val result = repository.verifyOtp(phone, current.codeInput)) {
                is AuthResult.Success -> _state.update { it.copy(isLoading = false, completed = true) }
                is AuthResult.Failure -> _state.update {
                    it.copy(isLoading = false, error = result.error, codeInput = "")
                }
            }
        }
    }

    fun changeNumber() {
        _state.update { it.copy(step = LoginUiState.Step.PHONE, codeInput = "", error = null) }
    }

    private fun requestCode(phone: String) {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val result = repository.requestOtp(phone)) {
                is AuthResult.Success -> _state.update {
                    it.copy(isLoading = false, step = LoginUiState.Step.CODE, phoneE164 = phone, codeInput = "")
                }
                is AuthResult.Failure -> _state.update {
                    it.copy(isLoading = false, error = result.error)
                }
            }
        }
    }
}
