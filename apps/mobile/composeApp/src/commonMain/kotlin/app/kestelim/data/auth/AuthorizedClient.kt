package app.kestelim.data.auth

import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.RefreshTokenBody
import io.ktor.client.HttpClient
import io.ktor.client.plugins.ClientRequestException
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.request
import io.ktor.client.statement.HttpResponse
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/** Thrown when a call needs a logged-in user and there is no (longer a) session. */
class NotLoggedInException : Exception("not logged in")

/**
 * Sends requests with the access token and refreshes it once on 401.
 *
 * Refresh is single-flight behind a [Mutex] (docs/API.md): the server treats a reused refresh token
 * as stolen and ends the session, so two screens that hit 401 together must not both refresh.
 * The second caller sees that the stored access token already changed and just retries with it.
 */
class AuthorizedClient(
    private val client: HttpClient,
    private val authApi: AuthApi,
    private val tokenStore: TokenStore,
) {
    private val refreshMutex = Mutex()

    suspend fun request(configure: HttpRequestBuilder.() -> Unit): HttpResponse {
        val tokens = tokenStore.read() ?: throw NotLoggedInException()
        return try {
            send(tokens.accessToken, configure)
        } catch (e: ClientRequestException) {
            if (e.response.status != HttpStatusCode.Unauthorized) throw e
            val fresh = refreshAfter(tokens.accessToken) ?: throw NotLoggedInException()
            send(fresh, configure)
        }
    }

    private suspend fun send(accessToken: String, configure: HttpRequestBuilder.() -> Unit): HttpResponse =
        client.request {
            configure()
            bearerAuth(accessToken)
        }

    /** Returns a usable access token, or null when the session is over (tokens are then cleared). */
    private suspend fun refreshAfter(rejectedAccessToken: String): String? = refreshMutex.withLock {
        val current = tokenStore.read() ?: return null
        if (current.accessToken != rejectedAccessToken) return current.accessToken // refreshed meanwhile
        try {
            val pair = authApi.refresh(RefreshTokenBody(current.refreshToken))
            tokenStore.save(StoredTokens(pair.accessToken, pair.refreshToken))
            pair.accessToken
        } catch (e: CancellationException) {
            throw e
        } catch (e: ClientRequestException) {
            // REFRESH_INVALID / REFRESH_REUSED / account deleted: the session is over on this device.
            tokenStore.clear()
            null
        }
        // Network errors propagate unchanged: the session may still be valid, try again later.
    }
}
