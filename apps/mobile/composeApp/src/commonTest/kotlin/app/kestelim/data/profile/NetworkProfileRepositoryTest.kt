package app.kestelim.data.profile

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.InMemoryKeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.jsonObject

/** Shape of the API's ProfileDto (PR #42, apps/api/src/account/account.dto.ts). */
internal fun profileJson(consentRequired: Boolean = false, name: String? = "Ayşe Yılmaz") = """
{ "id": "u1", "phone": "+905320000000", "fullName": ${name?.let { "\"$it\"" } ?: "null"},
  "neighborhood": { "id": "n1", "name": "[ÖRNEK] Mahalle" },
  "kvkk": { "currentVersion": "1.0", "acceptedVersion": null, "acceptedAt": null, "consentRequired": $consentRequired },
  "notificationSettings": { "appointmentReminders": true, "complaintUpdates": true, "announcements": false, "outages": false,
                            "events": false, "marketDay": false, "pharmacyMorning": false, "emergency": true },
  "createdAt": "2026-12-08T06:00:00.000Z" }
"""

class NetworkProfileRepositoryTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")
    private val tokenStore = SecureTokenStore(InMemoryKeyValueStore())
    private val bodies = mutableMapOf<String, String>()

    private fun repo(deleteStatus: HttpStatusCode = HttpStatusCode.NoContent): NetworkProfileRepository {
        val engine = MockEngine { request ->
            bodies["${request.method.value} ${request.url.encodedPath}"] = request.body.toByteArray().decodeToString()
            if (request.method == HttpMethod.Delete || request.url.encodedPath.endsWith("logout-all")) respond("", deleteStatus) else respond(profileJson(), HttpStatusCode.OK, jsonHeaders)
        }
        val http = createHttpClient(engine, "https://api.test/")
        return NetworkProfileRepository(ProfileApi(AuthorizedClient(http, AuthApi(http), tokenStore)), tokenStore)
    }

    @Test
    fun clearingTheNeighbourhoodSendsAnExplicitNull() = runTest {
        tokenStore.save(StoredTokens("a", "r"))

        repo().update("  Ayşe Yılmaz ", neighborhoodId = null)

        val body = Json.parseToJsonElement(bodies.getValue("PATCH /api/v1/me")).jsonObject
        assertEquals(JsonNull, body["neighborhoodId"])
        assertEquals("\"Ayşe Yılmaz\"", body["fullName"].toString())
    }

    @Test
    fun notificationPutSendsAllSevenTopicsWithoutEmergency() = runTest {
        tokenStore.save(StoredTokens("a", "r"))
        val settings = NotificationSettingsDto(true, true, false, false, false, true, false)

        repo().setNotifications(settings)

        val body = Json.parseToJsonElement(bodies.getValue("PUT /api/v1/me/notification-settings")).jsonObject
        assertEquals(7, body.size)
        assertFalse("emergency" in body)
        assertEquals("true", body["marketDay"].toString())
    }

    @Test
    fun deleteClearsTheLocalSessionOnlyOnSuccess() = runTest {
        tokenStore.save(StoredTokens("a", "r"))
        assertIs<ApiResult.Failure>(repo(HttpStatusCode.InternalServerError).deleteAccount())
        assertTrue(tokenStore.isLoggedIn.value)

        assertIs<ApiResult.Success<Unit>>(repo().deleteAccount())
        assertFalse(tokenStore.isLoggedIn.value)
    }

    @Test
    fun logoutAllPostsToTheServerAndKeepsTheLocalSessionForTheCaller() = runTest {
        tokenStore.save(StoredTokens("a", "r"))

        assertIs<ApiResult.Success<Unit>>(repo().logoutAllDevices())

        assertTrue("POST /api/v1/auth/logout-all" in bodies)
        // Local cleanup (tokens + offline queue) is AuthRepository.logout's job, run by the ViewModel.
        assertTrue(tokenStore.isLoggedIn.value)
    }

    @Test
    fun withoutSessionTheErrorIsUnauthenticated() = runTest {
        val r = repo().me()
        assertTrue(assertIs<ApiResult.Failure>(r).error.isUnauthenticated)
        assertEquals(ApiError.Kind.SERVER, r.error.kind)
    }
}
