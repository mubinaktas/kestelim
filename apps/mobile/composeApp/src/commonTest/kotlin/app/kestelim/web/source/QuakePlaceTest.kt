package app.kestelim.web.source

import kotlin.test.Test
import kotlin.test.assertEquals

class QuakePlaceTest {
    @Test
    fun aQuakeAtSeaIsWrittenForPeople() {
        assertEquals("Marmara Denizi · Beylikdüzü (İstanbul), 14 km", QuakeSource.place("Marmara Denizi - [14.36 km] Beylikdüzü (İstanbul)"))
        assertEquals("Alpağut, Merkez (Bilecik)", QuakeSource.place(" Alpağut, Merkez (Bilecik)"))
    }
}
