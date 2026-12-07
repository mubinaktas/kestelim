package app.kestelim.data.auth

/** Errors the UI can explain; mirrors the API error codes (docs/API.md). */
enum class AuthError {
    PHONE_INVALID,
    OTP_INVALID,
    OTP_EXPIRED,
    OTP_TOO_MANY_ATTEMPTS,
    OTP_RATE_LIMITED,
    SMS_UNAVAILABLE,
    ACCOUNT_DISABLED,
    NETWORK,
    UNKNOWN;

    companion object {
        fun fromCode(code: String?): AuthError = entries.firstOrNull { it.name == code && it != NETWORK } ?: UNKNOWN
    }
}

sealed interface AuthResult<out T> {
    data class Success<T>(val value: T) : AuthResult<T>
    data class Failure(val error: AuthError) : AuthResult<Nothing>
}

data class LoginOutcome(val isNewUser: Boolean, val kvkkConsentRequired: Boolean)

interface AuthRepository {
    /** [phoneE164] must already be normalised (+905XXXXXXXXX). */
    suspend fun requestOtp(phoneE164: String): AuthResult<Unit>
    suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome>
    suspend fun logout()
}
