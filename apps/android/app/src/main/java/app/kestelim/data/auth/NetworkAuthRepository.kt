package app.kestelim.data.auth

import android.os.Build
import app.kestelim.BuildConfig
import app.kestelim.data.network.ApiErrorBody
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.DeviceBody
import app.kestelim.data.network.RefreshTokenBody
import app.kestelim.data.network.RequestOtpBody
import app.kestelim.data.network.VerifyOtpBody
import java.io.IOException
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.serialization.json.Json
import retrofit2.HttpException

@Singleton
class NetworkAuthRepository @Inject constructor(
    private val api: AuthApi,
    private val tokenStore: TokenStore,
    private val installationId: InstallationIdProvider,
    private val json: Json,
) : AuthRepository {

    override suspend fun requestOtp(phoneE164: String): AuthResult<Unit> = call {
        api.requestOtp(RequestOtpBody(phoneE164))
        Unit
    }

    override suspend fun verifyOtp(phoneE164: String, code: String): AuthResult<LoginOutcome> = call {
        val response = api.verifyOtp(
            VerifyOtpBody(
                phone = phoneE164,
                code = code,
                device = DeviceBody(
                    installationId = installationId.get(),
                    platform = "ANDROID",
                    appVersion = BuildConfig.VERSION_NAME.take(32),
                    model = Build.MODEL?.take(64),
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
        if (tokens != null) {
            runCatching { api.logout(RefreshTokenBody(tokens.refreshToken)) }
        }
    }

    private suspend fun <T> call(block: suspend () -> T): AuthResult<T> = try {
        AuthResult.Success(block())
    } catch (e: HttpException) {
        AuthResult.Failure(AuthError.fromCode(errorCode(e)))
    } catch (e: IOException) {
        AuthResult.Failure(AuthError.NETWORK)
    }

    private fun errorCode(e: HttpException): String? = runCatching {
        e.response()?.errorBody()?.string()?.let { json.decodeFromString(ApiErrorBody.serializer(), it).code }
    }.getOrNull()
}
