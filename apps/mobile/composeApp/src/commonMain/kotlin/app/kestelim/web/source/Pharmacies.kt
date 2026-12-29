package app.kestelim.web.source

import app.kestelim.web.ui.SearchText

/** A pharmacy of the district, on duty or not. */
class Pharmacy(val name: String, val lat: Double, val lng: Double, val phone: String)

/**
 * All pharmacies in Kestel (K-284), from OpenStreetMap (© OpenStreetMap contributors, ODbL), December 2026: those inside the
 * neighbourhoods' borders. Who is on duty comes from [DutyPharmacies]; opening hours are not published.
 */
object Pharmacies {
    val ALL = listOf(
        Pharmacy("Ayla Eczanesi", 40.19941, 29.21331, "+902243722733"),
        Pharmacy("Ayrık Eczanesi", 40.19854, 29.20339, "+902245034505"),
        Pharmacy("Bayrak Eczanesi", 40.19857, 29.21287, "+902243740040"),
        Pharmacy("Bayraktar Eczanesi", 40.19685, 29.21556, "+902243730777"),
        Pharmacy("Bera Eczanesi", 40.19843, 29.20337, "+902243416611"),
        Pharmacy("Bizim Eczanesi", 40.19834, 29.2033, "+902245024942"),
        Pharmacy("Cihan Eczanesi", 40.19953, 29.21273, "+902243731977"),
        Pharmacy("Doğan Eczanesi", 40.19947, 29.21324, "+902243723333"),
        Pharmacy("Eda Gündüz Eczanesi", 40.20128, 29.21165, "+902243722255"),
        Pharmacy("Esen Eczanesi", 40.18999, 29.20756, "+902243723799"),
        Pharmacy("Harun Eczanesi", 40.19685, 29.21581, "+902243722128"),
        Pharmacy("Hayat Eczanesi", 40.19548, 29.21028, "+902243721993"),
        Pharmacy("Kestel Eczanesi", 40.20109, 29.21241, "+902243721015"),
        Pharmacy("Kestel Metro Eczanesi", 40.20231, 29.20797, "+902243730077"),
        Pharmacy("Kestel Şifa Eczanesi", 40.19953, 29.21305, "+902243722687"),
        Pharmacy("Oktay Eczanesi", 40.1989, 29.20328, "+902242116872"),
        Pharmacy("Sanem Eczanesi", 40.19764, 29.21203, "+902243730788"),
        Pharmacy("Yiğitler Eczanesi", 40.19092, 29.21026, "+902243721732"),
        Pharmacy("Zafer Eczanesi", 40.20126, 29.22521, "+902243720280"),
        Pharmacy("İlker Eczanesi", 40.19935, 29.2135, "+902243724420"),
        Pharmacy("Şule Eczanesi", 40.19845, 29.20825, "+902245041160"),
    )

    /** "KESTEL ECZANESİ" of the duty list and "Kestel Eczanesi" here are the same. */
    fun same(a: String, b: String) = key(a) == key(b)

    /** The duty list writes "AYRIK"; people know the "Ayrık Eczanesi". */
    fun nameOf(duty: String) = ALL.firstOrNull { same(it.name, duty) }?.name ?: duty

    private fun key(name: String) = SearchText.fold(name).replace("eczanesi", "").replace("eczane", "").filter(Char::isLetterOrDigit)
}
