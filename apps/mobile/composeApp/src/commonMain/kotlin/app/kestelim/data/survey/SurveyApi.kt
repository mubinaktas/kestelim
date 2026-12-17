package app.kestelim.data.survey

import app.kestelim.data.auth.AuthorizedClient
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.setBody
import io.ktor.client.request.url
import io.ktor.http.ContentType
import io.ktor.http.HttpMethod
import io.ktor.http.contentType
import kotlinx.serialization.Serializable

/**
 * Surveys (CLAUDE.md §6.7 "Anketler", API K-087). Lists, questions and results are public; voting
 * needs a citizen session, once per account, and the server never links choices to the person.
 */
class SurveyApi(private val client: HttpClient, private val authorized: AuthorizedClient) {
    /** [neighborhoodId]: only district-wide surveys and those of this neighbourhood. */
    suspend fun surveys(neighborhoodId: String?): List<SurveySummaryDto> = client.get("api/v1/surveys") {
        neighborhoodId?.let { parameter("neighborhoodId", it) }
    }.body()

    suspend fun survey(id: String): SurveyDetailDto = client.get("api/v1/surveys/$id").body()

    /** Only after closing and when the survey publishes results (else 403). */
    suspend fun results(id: String): SurveyResultsDto = client.get("api/v1/surveys/$id/results").body()

    suspend fun vote(id: String, answers: List<VoteAnswerDto>): MyVoteDto = authorized.request {
        method = HttpMethod.Post
        url("api/v1/surveys/$id/votes")
        contentType(ContentType.Application.Json)
        setBody(VoteBody(answers))
    }.body()

    suspend fun myVotes(): List<MyVoteDto> = authorized.request { url("api/v1/me/survey-votes") }.body()
}

@Serializable
data class SurveySummaryDto(
    val id: String,
    val title: String,
    val description: String,
    val neighborhoodIds: List<String> = emptyList(),
    val opensAt: String,
    val closesAt: String,
    /** UPCOMING, OPEN, CLOSED */
    val status: String,
    val resultsAvailable: Boolean = false,
)

@Serializable
data class SurveyOptionDto(val id: String, val text: String)

@Serializable
data class SurveyQuestionDto(
    val id: String,
    val text: String,
    /** SINGLE or MULTI */
    val kind: String,
    val maxChoices: Int? = null,
    val required: Boolean = true,
    val options: List<SurveyOptionDto>,
)

@Serializable
data class SurveyDetailDto(
    val id: String,
    val title: String,
    val description: String,
    val neighborhoodIds: List<String> = emptyList(),
    val opensAt: String,
    val closesAt: String,
    val status: String,
    val resultsAvailable: Boolean = false,
    val questions: List<SurveyQuestionDto>,
)

@Serializable
data class SurveyResultOptionDto(val id: String, val text: String, val count: Int, val percent: Double)

@Serializable
data class SurveyResultQuestionDto(val id: String, val text: String, val kind: String, val options: List<SurveyResultOptionDto>)

@Serializable
data class SurveyResultsDto(val surveyId: String, val ballots: Int, val questions: List<SurveyResultQuestionDto>)

@Serializable
data class VoteAnswerDto(val questionId: String, val optionIds: List<String>)

@Serializable
data class VoteBody(val answers: List<VoteAnswerDto>)

@Serializable
data class MyVoteDto(val surveyId: String, val votedAt: String)
