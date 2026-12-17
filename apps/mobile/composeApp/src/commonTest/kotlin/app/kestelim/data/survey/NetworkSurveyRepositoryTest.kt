package app.kestelim.data.survey

import app.kestelim.data.auth.AuthorizedClient
import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.AuthApi
import app.kestelim.data.network.createHttpClient
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.toByteArray
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlinx.coroutines.test.runTest
import kotlinx.io.IOException

/** Shapes of the API's survey DTOs (apps/api/src/surveys/surveys.dto.ts on feat/faz4-surveys). */
internal fun surveySummaryJson(
    id: String,
    closesAt: String = "2026-12-20T21:00:00.000Z",
    status: String = "OPEN",
    resultsAvailable: Boolean = false,
    targeted: Boolean = false,
) = """
{ "id": "$id", "title": "[ÖRNEK] Anket $id", "description": "[ÖRNEK] Hangi park yenilensin?",
  "neighborhoodIds": ${if (targeted) "[\"n1\"]" else "[]"}, "opensAt": "2026-12-01T06:00:00.000Z", "closesAt": "$closesAt",
  "status": "$status", "resultsAvailable": $resultsAvailable }
"""

internal fun surveyDetailJson(id: String, closesAt: String = "2026-12-20T21:00:00.000Z", resultsAvailable: Boolean = false) = """
{ "id": "$id", "title": "[ÖRNEK] Anket $id", "description": "[ÖRNEK] Açıklama", "neighborhoodIds": [],
  "opensAt": "2026-12-01T06:00:00.000Z", "closesAt": "$closesAt", "status": "OPEN", "resultsAvailable": $resultsAvailable,
  "questions": [
    { "id": "q1", "text": "[ÖRNEK] Hangi park?", "kind": "SINGLE", "maxChoices": null, "required": true,
      "options": [ { "id": "a", "text": "[ÖRNEK] A Parkı" }, { "id": "b", "text": "[ÖRNEK] B Parkı" } ] },
    { "id": "q2", "text": "[ÖRNEK] Neler eklensin?", "kind": "MULTI", "maxChoices": 2, "required": false,
      "options": [ { "id": "x", "text": "[ÖRNEK] Bank" }, { "id": "y", "text": "[ÖRNEK] Oyun alanı" }, { "id": "z", "text": "[ÖRNEK] Aydınlatma" } ] }
  ] }
"""

internal const val SURVEY_RESULTS_JSON = """
{ "surveyId": "s1", "ballots": 8, "questions": [
  { "id": "q1", "text": "[ÖRNEK] Hangi park?", "kind": "SINGLE", "options": [
    { "id": "a", "text": "[ÖRNEK] A Parkı", "count": 5, "percent": 62.5 }, { "id": "b", "text": "[ÖRNEK] B Parkı", "count": 3, "percent": 37.5 } ] } ] }
"""

class NetworkSurveyRepositoryTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")
    private val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private var online = true
    private val requests = mutableListOf<String>()

    private val repo by lazy {
        val http = createHttpClient(
            MockEngine { r ->
                val body = r.body.toByteArray().decodeToString()
                requests += "${r.method.value} ${r.url.encodedPath}${r.url.encodedQuery.let { if (it.isEmpty()) "" else "?$it" }} $body".trim()
                if (!online) throw IOException("offline")
                when {
                    r.url.encodedPath.endsWith("/votes") -> respond("""{"surveyId":"s1","votedAt":"2026-12-09T08:00:00.000Z"}""", HttpStatusCode.Created, json)
                    r.url.encodedPath.endsWith("/surveys") -> respond("[${surveySummaryJson("s1")}]", HttpStatusCode.OK, json)
                    else -> respond("""{"code":"NOT_FOUND"}""", HttpStatusCode.NotFound, json)
                }
            },
            "https://api.test/",
        )
        NetworkSurveyRepository(SurveyApi(http, AuthorizedClient(http, AuthApi(http), tokens)), JsonCache(InMemoryKeyValueStore(), clock), clock)
    }

    @Test
    fun listIsFilteredByMahallemAndSavedForOffline() = runTest {
        repo.surveys("n1")
        assertEquals("GET /api/v1/surveys?neighborhoodId=n1", requests.single())
        online = false
        val offline = repo.surveys("n1")
        assertTrue(offline.isFromCache)
        assertEquals("s1", offline.value?.single()?.id)
    }

    @Test
    fun voteIsAPostWithAnswersAndNeedsASession() = runTest {
        val answers = listOf(VoteAnswerDto("q1", listOf("a")))
        assertIs<ApiResult.Failure>(repo.vote("s1", answers))
        assertTrue(requests.isEmpty(), "no request without a session")

        tokens.save(StoredTokens("a", "r"))
        assertIs<ApiResult.Success<MyVoteDto>>(repo.vote("s1", answers))
        assertEquals("""POST /api/v1/surveys/s1/votes {"answers":[{"questionId":"q1","optionIds":["a"]}]}""", requests.single())
    }
}
