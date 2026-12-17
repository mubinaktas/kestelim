package app.kestelim.data.survey

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock
import kotlinx.serialization.builtins.ListSerializer

interface SurveyRepository {
    /** Saved per neighbourhood for reading offline; voting itself always needs the network. */
    suspend fun surveys(neighborhoodId: String?): CachedResult<List<SurveySummaryDto>>
    suspend fun survey(id: String): ApiResult<SurveyDetailDto>
    suspend fun results(id: String): ApiResult<SurveyResultsDto>
    suspend fun vote(id: String, answers: List<VoteAnswerDto>): ApiResult<MyVoteDto>
    suspend fun myVotes(): ApiResult<List<MyVoteDto>>
}

class NetworkSurveyRepository(
    private val api: SurveyApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : SurveyRepository {
    override suspend fun surveys(neighborhoodId: String?) =
        cache.fetchOrCached("surveys." + (neighborhoodId ?: "all"), ListSerializer(SurveySummaryDto.serializer()), clock) {
            apiCall { api.surveys(neighborhoodId) }
        }

    override suspend fun survey(id: String) = apiCall { api.survey(id) }

    override suspend fun results(id: String) = apiCall { api.results(id) }

    override suspend fun vote(id: String, answers: List<VoteAnswerDto>) = apiCall { api.vote(id, answers) }

    override suspend fun myVotes() = apiCall { api.myVotes() }
}
