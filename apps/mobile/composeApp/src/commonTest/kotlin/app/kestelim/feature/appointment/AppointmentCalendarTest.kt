package app.kestelim.feature.appointment

import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals

class AppointmentCalendarTest {
    @Test
    fun eventCarriesTimePlaceCodeAndDocuments() {
        val a = appointmentDto().copy(
            unit = appointmentDto().unit.copy(address = "[ÖRNEK] Adres"),
            endsAt = "2026-12-09T07:15:00.000Z",
        ).toDomain()

        val event = a.toCalendarEvent("Randevu: [ÖRNEK] Hizmet", "Randevu kodu: ACD347", "Yanınızda getirin")

        assertEquals(instant("2026-12-09T07:00:00Z"), event.startsAt)
        assertEquals(instant("2026-12-09T07:15:00Z"), event.endsAt)
        assertEquals("[ÖRNEK] Birim, [ÖRNEK] Adres", event.location)
        assertEquals("Randevu kodu: ACD347\n\nYanınızda getirin:\n• [ÖRNEK] Belge", event.notes)
    }

    @Test
    fun noDocumentsMeansJustTheCode() {
        val a = appointmentDto().toDomain().copy(requiredDocuments = emptyList())
        assertEquals("Randevu kodu: X", a.toCalendarEvent("t", "Randevu kodu: X", "d").notes)
    }
}
