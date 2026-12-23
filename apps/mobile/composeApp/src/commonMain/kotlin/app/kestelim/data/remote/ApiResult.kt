package app.kestelim.data.remote

import app.kestelim.data.network.ApiErrorBody
import app.kestelim.data.network.ApiJson
import app.kestelim.data.auth.NotLoggedInException
import io.ktor.client.plugins.ResponseException
import io.ktor.client.statement.bodyAsText
import kotlinx.coroutines.CancellationException
import kotlinx.io.IOException

/**
 * Why a call failed, in terms the UI can explain. [code] and [requestId] come from the standard
 * error body `{ code, message, requestId }` (CLAUDE.md §15); the Turkish text is chosen by the app.
 */
data class ApiError(val kind: Kind, val code: String? = null, val requestId: String? = null) {
    val isUnauthenticated: Boolean get() = code == UNAUTHENTICATED

    companion object {
        const val UNAUTHENTICATED = "UNAUTHENTICATED"
    }

    enum class Kind {
        /** No connection, DNS, timeout: the user can fix it or wait. */
        NETWORK,

        /** The server answered with an error status. */
        SERVER,

        /** Unexpected response shape or anything else; never crashes the screen. */
        UNKNOWN,
    }
}

sealed interface ApiResult<out T> {
    data class Success<T>(val value: T) : ApiResult<T>
    data class Failure(val error: ApiError) : ApiResult<Nothing>
}

/** The server was reached and answered with an error: not the user's connection. */
class HttpStatusException(val status: Int) : IOException("HTTP $status")

/** Runs one API call and turns every non-cancellation failure into an [ApiError]. */
suspend fun <T> apiCall(block: suspend () -> T): ApiResult<T> = try {
    ApiResult.Success(block())
} catch (e: CancellationException) {
    throw e
} catch (e: NotLoggedInException) {
    ApiResult.Failure(ApiError(ApiError.Kind.SERVER, ApiError.UNAUTHENTICATED))
} catch (e: ResponseException) {
    val body = errorBody(e)
    ApiResult.Failure(ApiError(ApiError.Kind.SERVER, body?.code, body?.requestId))
} catch (e: HttpStatusException) {
    ApiResult.Failure(ApiError(ApiError.Kind.SERVER, "HTTP_${e.status}"))
} catch (e: IOException) {
    ApiResult.Failure(ApiError(ApiError.Kind.NETWORK))
} catch (e: Exception) {
    ApiResult.Failure(ApiError(ApiError.Kind.UNKNOWN))
}

private suspend fun errorBody(error: ResponseException): ApiErrorBody? = try {
    ApiJson.decodeFromString(ApiErrorBody.serializer(), error.response.bodyAsText())
} catch (e: CancellationException) {
    throw e
} catch (e: Exception) {
    null
}
