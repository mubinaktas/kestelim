package app.kestelim.data.network

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.serialization.Serializable

/** Mirrors packages/api-contract/openapi.json (auth tag). Paths are relative to the base URL. */
class AuthApi(private val client: HttpClient) {

    suspend fun requestOtp(body: RequestOtpBody): RequestOtpResponse = postJson("api/v1/auth/otp/request", body).body()

    suspend fun verifyOtp(body: VerifyOtpBody): LoginResponse = postJson("api/v1/auth/otp/verify", body).body()

    suspend fun refresh(body: RefreshTokenBody): TokenPairResponse = postJson("api/v1/auth/refresh", body).body()

    suspend fun logout(body: RefreshTokenBody) {
        postJson("api/v1/auth/logout", body)
    }

    private suspend inline fun <reified T : Any> postJson(path: String, body: T) = client.post(path) {
        contentType(ContentType.Application.Json)
        setBody(body)
    }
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

@Serializable
data class TokenPairResponse(
    val accessToken: String,
    val accessTokenExpiresIn: Int,
    val refreshToken: String,
    val refreshTokenExpiresAt: String,
)

/** Standard API error body: { code, message, requestId } (CLAUDE.md §15). */
@Serializable
data class ApiErrorBody(val code: String, val message: String? = null, val requestId: String? = null)
