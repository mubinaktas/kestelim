package app.kestelim.web.source

import app.kestelim.data.pharmacy.DutyPharmacyDto
import app.kestelim.data.pharmacy.PharmacyApi
import app.kestelim.web.request.ReportSender
import io.ktor.client.HttpClient
import kotlin.time.Instant
import kotlinx.datetime.LocalDate

/** The duties kept in the municipality's own panel (K-303): asked before any other site, since no one else can close it to the app. */
interface PanelDuty {
    suspend fun now(): List<DutyPharmacy>
    /** Those that begin on [day]; empty when none was entered. */
    suspend fun on(day: LocalDate): List<DutyPharmacy>

    companion object {
        /** Null while this build knows no server. */
        fun forServer(baseUrl: String, http: () -> HttpClient): PanelDuty? = if (ReportSender.hasServer(baseUrl)) OfServer(PharmacyApi(http())) else null
    }

    private class OfServer(private val api: PharmacyApi) : PanelDuty {
        override suspend fun now() = api.dutyNow().pharmacies.mapNotNull(::read)
        override suspend fun on(day: LocalDate) = api.dutyOn(day.toString()).pharmacies.mapNotNull(::read)
    }
}

internal fun read(p: DutyPharmacyDto): DutyPharmacy? {
    val start = runCatching { Instant.parse(p.startsAt).toEpochMilliseconds() }.getOrNull() ?: return null
    val end = runCatching { Instant.parse(p.endsAt).toEpochMilliseconds() }.getOrNull()?.takeIf { it > start } ?: return null
    return DutyPharmacy(p.name.trim().ifEmpty { return null }, p.address.trim(), p.phones.firstOrNull(), p.lat, p.lng, start, end)
}
