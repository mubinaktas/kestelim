package app.kestelim.feature.event

import app.kestelim.data.auth.SecureTokenStore
import app.kestelim.data.auth.StoredTokens
import app.kestelim.data.cache.CachedResult
import app.kestelim.data.event.EventDto
import app.kestelim.data.event.EventPageDto
import app.kestelim.data.event.EventReminderDto
import app.kestelim.data.event.EventRepository
import app.kestelim.data.event.eventJson
import app.kestelim.data.network.ApiJson
import app.kestelim.data.remote.ApiError
import app.kestelim.data.remote.ApiResult
import app.kestelim.testing.InMemoryKeyValueStore
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

internal val EVENT = ApiJson.decodeFromString(EventDto.serializer(), eventJson())

internal class FakeEventRepository : EventRepository {
    val reminders = mutableMapOf<String, Int>()
    var fail = false
    override suspend fun events() = CachedResult(EventPageDto("x", 1, listOf(EVENT)), null, null)
    override suspend fun event(id: String) = CachedResult(EVENT, null, null)
    override suspend fun myReminders() = ApiResult.Success(reminders.map { (id, m) -> dto(id, m) })
    override suspend fun setReminder(eventId: String, minutesBefore: Int): ApiResult<EventReminderDto> {
        if (fail) return ApiResult.Failure(ApiError(ApiError.Kind.NETWORK))
        reminders[eventId] = minutesBefore
        return ApiResult.Success(dto(eventId, minutesBefore))
    }
    override suspend fun removeReminder(eventId: String): ApiResult<Unit> {
        reminders.remove(eventId)
        return ApiResult.Success(Unit)
    }
    private fun dto(id: String, m: Int) = EventReminderDto(id, m, "2026-12-12T16:00:00.000Z", null, EVENT)
}

@OptIn(ExperimentalCoroutinesApi::class)
class EventReminderViewModelTest {
    private val tokens = SecureTokenStore(InMemoryKeyValueStore())
    private val repo = FakeEventRepository()

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun guestSeesLoginInsteadOfChoices() {
        val vm = EventReminderViewModel(tokens, repo, "e1")
        assertFalse(vm.state.value.loggedIn)
    }

    @Test
    fun existingReminderIsShownThenChangedAndRemoved() = runTest {
        repo.reminders["e1"] = 1440
        tokens.save(StoredTokens("a", "r"))
        val vm = EventReminderViewModel(tokens, repo, "e1")
        assertEquals(ReminderOption.ONE_DAY, vm.state.value.current)

        vm.choose(ReminderOption.ONE_HOUR)
        assertEquals(ReminderOption.ONE_HOUR, vm.state.value.current)
        assertEquals(60, repo.reminders["e1"])

        vm.remove()
        assertNull(vm.state.value.current)
        assertFalse("e1" in repo.reminders)
    }

    @Test
    fun failedSaveKeepsThePreviousChoiceAndExplains() = runTest {
        tokens.save(StoredTokens("a", "r"))
        repo.fail = true
        val vm = EventReminderViewModel(tokens, repo, "e1")

        vm.choose(ReminderOption.THREE_HOURS)

        assertNull(vm.state.value.current)
        assertEquals(ApiError.Kind.NETWORK, vm.state.value.error?.kind)
    }

    @Test
    fun loggingOutClearsTheReminderState() = runTest {
        repo.reminders["e1"] = 60
        tokens.save(StoredTokens("a", "r"))
        val vm = EventReminderViewModel(tokens, repo, "e1")
        tokens.clear()
        assertFalse(vm.state.value.loggedIn)
        assertNull(vm.state.value.current)
    }
}
