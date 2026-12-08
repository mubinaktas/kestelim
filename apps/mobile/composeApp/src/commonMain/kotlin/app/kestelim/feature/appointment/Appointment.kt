package app.kestelim.feature.appointment

import app.kestelim.data.appointment.AppointmentDto
import app.kestelim.resources.Res
import app.kestelim.resources.appt_status_booked
import app.kestelim.resources.appt_status_cancelled_by_unit
import app.kestelim.resources.appt_status_cancelled_by_user
import app.kestelim.resources.appt_status_completed
import app.kestelim.resources.appt_status_no_show
import app.kestelim.ui.components.StatusTone
import kotlin.time.Instant
import org.jetbrains.compose.resources.StringResource

enum class AppointmentStatus(val label: StringResource, val tone: StatusTone) {
    BOOKED(Res.string.appt_status_booked, StatusTone.SUCCESS),
    CANCELLED_BY_USER(Res.string.appt_status_cancelled_by_user, StatusTone.NEUTRAL),
    CANCELLED_BY_UNIT(Res.string.appt_status_cancelled_by_unit, StatusTone.ERROR),
    COMPLETED(Res.string.appt_status_completed, StatusTone.INFO),
    NO_SHOW(Res.string.appt_status_no_show, StatusTone.WARNING),
    ;

    companion object {
        /** Null for a status this app version does not know: no badge, and no cancel button. */
        fun from(value: String): AppointmentStatus? = entries.firstOrNull { it.name == value }
    }
}

data class Appointment(
    val id: String,
    val status: AppointmentStatus?,
    val code: String,
    val qrPayload: String,
    val startsAt: Instant,
    val endsAt: Instant,
    val serviceName: String,
    val requiredDocuments: List<String>,
    val unitName: String,
    val unitAddress: String?,
    val unitPhone: String?,
    val lat: Double?,
    val lng: Double?,
    val note: String?,
    val changeable: Boolean,
    val changeableUntil: Instant?,
) {
    /** The server decides `changeable`; the phone also hides the button once the deadline passes. */
    fun canCancelAt(now: Instant): Boolean =
        status == AppointmentStatus.BOOKED && changeable && (changeableUntil == null || now < changeableUntil)
}

fun AppointmentDto.toDomain(): Appointment = Appointment(
    id = id,
    status = AppointmentStatus.from(status),
    code = code,
    qrPayload = qrPayload,
    startsAt = Instant.parse(startsAt),
    endsAt = Instant.parse(endsAt),
    serviceName = service.name,
    requiredDocuments = service.requiredDocuments,
    unitName = unit.name,
    unitAddress = unit.address,
    unitPhone = unit.phone,
    lat = unit.lat,
    lng = unit.lng,
    note = note,
    changeable = changeable,
    changeableUntil = changeableUntil?.let(Instant::parse),
)
