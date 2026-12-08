package app.kestelim.data.auth

import app.kestelim.core.PlatformInfo
import app.kestelim.data.network.ApiErrorBody
import app.kestelim.data.network.ApiJson
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.DeviceBody
import app.kestelim.data.network.RefreshTokenBody
import app.kestelim.data.network.RequestOtpBody
import app.kestelim.data.network.VerifyOtpBody
import io.ktor.client.plugins.ResponseException
import io.ktor.client.statement.bodyAsText
import kotlinx.coroutines.CancellationException
import kotlinx.io.IOException

class NetworkAuthRepository(
    private val api: AuthApi,
    private val tokenStore: TokenStore,
    private val installationId: () -> String,
    private val platform: PlatformInfo,
    /** Clears personal data kept on the phone (e.g. the complaint outbox, K-064). */
    private val onLogout: () -> Unit = {},
) : AuthRepository {

    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> = call {
        api.requestOtp(RequestOtpBody(phoneE164))
    }

    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> = call {
        val response = api.verifyOtp(
            VerifyOtpBody(
                phone = phoneE164,
                code = code,
                device = DeviceBody(
                    installationId = installationId(),
                    platform = platform.platform,
                    appVersion = platform.appVersion?.take(32),
                    model = platform.model?.take(64),
                ),
            ),
        )
        tokenStore.save(StoredTokens(response.accessToken, response.refreshToken))
        LoginOutcome(response.user.isNewUser, response.user.kvkkConsentRequired)
    }

    override suspend fun logout() {
        val tokens = tokenStore.read()
        // Local logout always succeeds; the server call is best-effort.
        tokenStore.clear()
        onLogout()
        if (tokens != null) {
            try {
                api.logout(RefreshTokenBody(tokens.refreshToken))
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // Server-side session expires on its own (refresh token TTL).
            }
        }
    }

    private suspend fun <T> call(block: suspend () -> T): AuthResult<T> = try {
        AuthResult.Success(block())
    } catch (e: CancellationException) {
        throw e
    } catch (e: ResponseException) {
        AuthResult.Failure(AuthError.fromCode(errorCode(e)))
    } catch (e: IOException) {
        AuthResult.Failure(AuthError.NETWORK)
    } catch (e: Exception) {
        // Unexpected response shape etc. — never crash the screen.
        AuthResult.Failure(AuthError.UNKNOWN)
    }

    private suspend fun errorCode(error: ResponseException): String? = try {
        ApiJson.decodeFromString(ApiErrorBody.serializer(), error.response.bodyAsText()).code
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        null
    }
}
