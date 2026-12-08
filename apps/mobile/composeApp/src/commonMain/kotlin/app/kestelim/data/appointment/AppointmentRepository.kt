package app.kestelim.data.appointment

import app.kestelim.data.remote.ApiResult
import app.kestelim.data.remote.apiCall

interface AppointmentRepository {
    suspend fun units(): ApiResult<List<UnitDto>>
    suspend fun services(unitId: String): ApiResult<List<ServiceDto>>
    suspend fun slots(serviceId: String, from: String, to: String): ApiResult<List<SlotDto>>
    suspend fun book(slotId: String, note: String?, idempotencyKey: String): ApiResult<AppointmentDto>
    suspend fun mine(upcoming: Boolean): ApiResult<List<AppointmentDto>>
    suspend fun appointment(id: String): ApiResult<AppointmentDto>
    suspend fun cancel(id: String): ApiResult<AppointmentDto>
}

/**
 * Appointment data is personal and changes by the minute, so nothing here is cached on the phone
 * (K-060: personal data waits for Room in Faz 2-3).
 */
class NetworkAppointmentRepository(private val api: AppointmentApi) : AppointmentRepository {
    override suspend fun units() = apiCall { api.units() }
    override suspend fun services(unitId: String) = apiCall { api.services(unitId).filter { it.requiresAppointment } }
    override suspend fun slots(serviceId: String, from: String, to: String) = apiCall { api.slots(serviceId, from, to) }
    override suspend fun book(slotId: String, note: String?, idempotencyKey: String) = apiCall { api.book(slotId, note, idempotencyKey) }
    override suspend fun mine(upcoming: Boolean) = apiCall { api.mine(if (upcoming) "upcoming" else "past") }
    override suspend fun appointment(id: String) = apiCall { api.appointment(id) }
    override suspend fun cancel(id: String) = apiCall { api.cancel(id) }
}
