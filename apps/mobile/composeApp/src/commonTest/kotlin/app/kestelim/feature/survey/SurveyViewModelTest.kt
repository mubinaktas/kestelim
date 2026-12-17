package app.kestelim.feature.survey

import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.settings.MyNeighborhood
import app.kestelim.data.survey.MyVoteDto
import app.kestelim.data.survey.SURVEY_RESULTS_JSON
import app.kestelim.data.survey.SurveyDetailDto
import app.kestelim.data.survey.SurveyRepository
import app.kestelim.data.survey.SurveyResultsDto
import app.kestelim.data.survey.SurveySummaryDto
import app.kestelim.data.survey.VoteAnswerDto
import app.kestelim.data.survey.surveyDetailJson
import app.kestelim.data.survey.surveySummaryJson
import app.kestelim.testing.FakeClock
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.testing.instant
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

internal open class FakeSurveyRepository(
    var closesAt: String = "2026-12-20T21:00:00.000Z",
    var resultsAvailable: Boolean = false,
) : SurveyRepository {
    val votes = mutableListOf<List<VoteAnswerDto>>()
    var voteError: String? = null
    val myVoteIds = mutableSetOf<String>()

    override suspend fun surveys(neighborhoodId: String?): CachedResult<List<SurveySummaryDto>> = CachedResult(
        listOf(
            surveySummaryJson("closed-old", closesAt = "2026-12-02T21:00:00.000Z", status = "CLOSED"),
            surveySummaryJson("open-late", closesAt = "2026-12-30T21:00:00.000Z"),
            surveySummaryJson("closed-new", closesAt = "2026-12-08T21:00:00.000Z", status = "CLOSED", resultsAvailable = true),
            surveySummaryJson("open-soon", closesAt = "2026-12-10T21:00:00.000Z"),
        ).map { ApiJson.decodeFromString(SurveySummaryDto.serializer(), it) },
        null,
        null,
    )

    override suspend fun survey(id: String): ApiResult<SurveyDetailDto> =
        ApiResult.Success(ApiJson.decodeFromString(SurveyDetailDto.serializer(), surveyDetailJson(id, closesAt, resultsAvailable)))

    override suspend fun results(id: String): ApiResult<SurveyResultsDto> = ApiResult.Success(ApiJson.decodeFromString(SurveyResultsDto.serializer(), SURVEY_RESULTS_JSON))

    override suspend fun vote(id: String, answers: List<VoteAnswerDto>): ApiResult<MyVoteDto> {
        votes += answers
        voteError?.let { return ApiResult.Failure(ApiError(ApiError.Kind.SERVER, it)) }
        myVoteIds += id
        return ApiResult.Success(MyVoteDto(id, "2026-12-09T08:00:00.000Z"))
    }

    override suspend fun myVotes(): ApiResult<List<MyVoteDto>> = ApiResult.Success(myVoteIds.map { MyVoteDto(it, "2026-12-09T08:00:00.000Z") })
}

@OptIn(ExperimentalCoroutinesApi::class)
class SurveyViewModelTest {
    private val clock = FakeClock(instant("2026-12-09T08:00:00Z"))
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun listIsOpenClosingSoonestThenMostRecentlyClosedWithMyVotes() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeSurveyRepository().apply { myVoteIds += "open-late" }
        val v = SurveysViewModel(repo, tokens, MyNeighborhood(InMemoryKeyValueStore()), clock)
        assertEquals(listOf("open-soon", "open-late", "closed-new", "closed-old"), v.state.value.items?.map { it.id })
        assertEquals(setOf("open-late"), v.state.value.voted)
    }

    @Test
    fun savedListClosesOnTime() {
        val v = SurveysViewModel(FakeSurveyRepository(), tokens, MyNeighborhood(InMemoryKeyValueStore()), clock)
        val soon = v.state.value.items!!.first { it.id == "open-soon" }
        assertEquals(SurveyStatus.OPEN, soon.statusAt(clock.now()))
        assertEquals(SurveyStatus.CLOSED, soon.statusAt(instant("2026-12-10T21:00:00Z")))
    }

    @Test
    fun singleReplacesMultiTogglesAndStopsAtTheLimit() {
        val q = Question("q", "?", QuestionKind.MULTI, 2, false, listOf("x" to "X", "y" to "Y", "z" to "Z"))
        var sel = SurveyRules.toggle(q, emptySet(), "x")
        sel = SurveyRules.toggle(q, sel, "y")
        assertEquals(setOf("x", "y"), SurveyRules.toggle(q, sel, "z"), "third choice is refused")
        assertEquals(setOf("y"), SurveyRules.toggle(q, sel, "x"))
        val single = q.copy(kind = QuestionKind.SINGLE)
        assertEquals(setOf("z"), SurveyRules.toggle(single, setOf("x"), "z"))
    }

    @Test
    fun guestCannotVote() {
        val repo = FakeSurveyRepository()
        val v = SurveyDetailViewModel(repo, tokens, "s1", clock)
        v.toggle("q1", "a")
        v.submit()
        assertFalse(v.state.value.loggedIn)
        assertTrue(repo.votes.isEmpty())
    }

    @Test
    fun requiredQuestionIsFlaggedThenBallotIsSentInOptionOrder() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeSurveyRepository()
        val v = SurveyDetailViewModel(repo, tokens, "s1", clock)
        v.toggle("q2", "y")
        v.toggle("q2", "x")
        v.submit()
        assertEquals(setOf("q1"), v.state.value.invalid)
        assertTrue(repo.votes.isEmpty())

        v.toggle("q1", "b")
        assertTrue(v.state.value.invalid.isEmpty(), "fixed problems clear at once")
        v.submit()
        assertEquals(listOf(VoteAnswerDto("q1", listOf("b")), VoteAnswerDto("q2", listOf("x", "y"))), repo.votes.single())
        assertTrue(v.state.value.voted)

        v.toggle("q1", "a")
        assertEquals(setOf("b"), v.state.value.selections["q1"], "no changes after voting")
    }

    @Test
    fun alreadyVotedFromAnotherDeviceIsShown() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeSurveyRepository().apply { myVoteIds += "s1" }
        assertTrue(SurveyDetailViewModel(repo, tokens, "s1", clock).state.value.voted)
    }

    @Test
    fun serverAnswersAreTranslated() = runTest {
        tokens.save(StoredTokens("a", "r"))
        val repo = FakeSurveyRepository()
        fun attempt(code: String): SurveyDetailUiState {
            repo.voteError = code
            val v = SurveyDetailViewModel(repo, tokens, "s1", clock)
            v.toggle("q1", "a")
            v.submit()
            return v.state.value
        }
        assertTrue(attempt("SURVEY_ALREADY_VOTED").voted)
        assertEquals(VoteProblem.NOT_ELIGIBLE, attempt("SURVEY_NOT_ELIGIBLE").problem)
        assertEquals(VoteProblem.CLOSED, attempt("SURVEY_CLOSED").problem)
        val other = attempt("RATE_LIMITED")
        assertEquals("RATE_LIMITED", other.submitError?.code)
        assertFalse(other.voted)
    }

    @Test
    fun closedSurveyLoadsPublishedResults() {
        val repo = FakeSurveyRepository(closesAt = "2026-12-08T21:00:00.000Z", resultsAvailable = true)
        val v = SurveyDetailViewModel(repo, tokens, "s1", clock)
        assertEquals(8, v.state.value.results?.ballots)
        assertEquals("62,5", SurveyRules.percentText(62.5))
        assertEquals("0,0", SurveyRules.percentText(0.0))
    }

    @Test
    fun closedWithoutPublishedResultsDoesNotAsk() {
        val repo = object : FakeSurveyRepository(closesAt = "2026-12-08T21:00:00.000Z") {
            override suspend fun results(id: String): ApiResult<SurveyResultsDto> = error("must not be called")
        }
        assertNull(SurveyDetailViewModel(repo, tokens, "s1", clock).state.value.results)
    }
}
