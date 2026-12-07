package app.kestelim.data.network

import kotlinx.serialization.Serializable
import retrofit2.http.Body
import retrofit2.http.POST

/** Mirrors packages/api-contract/openapi.json (auth tag). */
interface AuthApi {
    @POST("api/v1/auth/otp/request")
    suspend fun requestOtp(@Body body: RequestOtpBody): RequestOtpResponse

    @POST("api/v1/auth/otp/verify")
    suspend fun verifyOtp(@Body body: VerifyOtpBody): LoginResponse

    @POST("api/v1/auth/logout")
    suspend fun logout(@Body body: RefreshTokenBody)
}

@Serializable
data class RequestOtpBody(val phone: String)

@Serializable
data class RequestOtpResponse(val phone: String, val expiresInSeconds: Int)

@Serializable
data class DeviceBody(
    val installationId: String,
    val platform: String,
    val appVersion: String? = null,
    val model: String? = null,
    val fcmToken: String? = null,
)

@Serializable
data class VerifyOtpBody(val phone: String, val code: String, val device: DeviceBody)

@Serializable
data class LoginUser(val id: String, val isNewUser: Boolean, val kvkkConsentRequired: Boolean)

@Serializable
data class LoginResponse(
    val accessToken: String,
    val accessTokenExpiresIn: Int,
    val refreshToken: String,
    val refreshTokenExpiresAt: String,
    val user: LoginUser,
)

@Serializable
data class RefreshTokenBody(val refreshToken: String)

/** Standard API error body: { code, message, requestId } (CLAUDE.md §15). */
@Serializable
data class ApiErrorBody(val code: String, val message: String? = null, val requestId: String? = null)
