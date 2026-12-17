package app.kestelim.feature.pharmacy

import app.kestelim.core.location.GeoPoint
import app.kestelim.testing.instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class NearestPharmacyTest {
    private val now = instant("2026-12-08T18:00:00Z") // 21:00 Istanbul
    private val home = GeoPoint(40.20, 29.21)

    private fun p(id: String, lat: Double?, start: String = "2026-12-08T16:00:00Z") =
        DutyPharmacy(id, "[ÖRNEK] $id", "[ÖRNEK] Adres", null, emptyList(), lat, lat?.let { 29.21 }, instant(start), instant("2026-12-09T06:00:00Z"))

    @Test
    fun onDutyFirstThenNearestAndUnknownLocationLast() {
        val list = listOf(
            p("far-open", 40.23),
            p("near-later", 40.201, start = "2026-12-08T20:00:00Z"),
            p("no-coords-open", null),
            p("near-open", 40.205),
        )
        assertEquals(listOf("near-open", "far-open", "no-coords-open", "near-later"), NearestPharmacy.sort(list, home, now).map { it.id })
    }

    @Test
    fun distanceOnlyWithCoordinates() {
        assertEquals(556.0, NearestPharmacy.distance(p("a", 40.205), home)!!, 2.0)
        assertNull(NearestPharmacy.distance(p("b", null), home))
    }
}
