package app.kestelim.data.event

import app.kestelim.data.cache.CachedResult
import app.kestelim.data.cache.JsonCache
import app.kestelim.data.cache.fetchOrCached
import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall
import kotlin.time.Clock

interface EventRepository {
    /** Upcoming events; saved for offline use. */
    suspend fun events(): CachedResult<EventPageDto>

    /** From the server, or from the saved list when offline. */
    suspend fun event(id: String): CachedResult<EventDto>

    suspend fun myReminders(): ApiResult<List<EventReminderDto>>
    suspend fun setReminder(eventId: String, minutesBefore: Int): ApiResult<EventReminderDto>
    suspend fun removeReminder(eventId: String): ApiResult<Unit>
}

class NetworkEventRepository(
    private val api: EventApi,
    private val cache: JsonCache,
    private val clock: Clock = Clock.System,
) : EventRepository {

    override suspend fun events() = cache.fetchOrCached(EVENTS, EventPageDto.serializer(), clock) {
        apiCall { api.events(LIMIT) }
    }

    override suspend fun event(id: String): CachedResult<EventDto> =
        when (val r = apiCall { api.event(id) }) {
            is ApiResult.Success -> CachedResult(r.value, clock.now(), null)
            is ApiResult.Failure -> {
                val page = cache.read(EVENTS, EventPageDto.serializer())
                val saved = page?.value?.items?.firstOrNull { it.id == id }
                CachedResult(saved, page?.savedAt.takeIf { saved != null }, r.error)
            }
        }

    override suspend fun myReminders() = apiCall { api.myReminders() }

    override suspend fun setReminder(eventId: String, minutesBefore: Int) = apiCall { api.setReminder(eventId, minutesBefore) }

    override suspend fun removeReminder(eventId: String) = apiCall { api.removeReminder(eventId) }

    companion object {
        /** API maximum; a district rarely has more upcoming events, so no paging (K-097). */
        const val LIMIT = 50
        private const val EVENTS = "events.upcoming"
    }
}
