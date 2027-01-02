package app.kestelim.web.source

import app.kestelim.web.ui.SearchText

/** A pharmacy of the district, on duty or not; [near] where its street is known but not the very door. */
class Pharmacy(val name: String, val lat: Double, val lng: Double, val phone: String, val address: String, val near: Boolean = false)

/**
 * All pharmacies in Kestel (K-284), from OpenStreetMap (© OpenStreetMap contributors, ODbL), December 2026: those inside the
 * neighbourhoods' borders. Two that it lacks (Barakfakih, the only one in a village, and Kale) and the addresses were compared with
 * three public directories in January 2027 (K-306). Who is on duty comes from [DutyPharmacies]; opening hours are not published.
 */
object Pharmacies {
    val ALL = listOf(
        Pharmacy("Ayla Eczanesi", 40.19941, 29.21331, "+902243722733", "Hakim Aytekin Baysal Sok. No: 7/A"),
        Pharmacy("Ayrık Eczanesi", 40.19854, 29.20339, "+902245034505", "Hal Cad. No: 4/F"),
        Pharmacy("Barakfakih Eczanesi", 40.2358, 29.276, "+905016259080", "Odaaltı Sok. No: 16/A", near = true),
        Pharmacy("Bayrak Eczanesi", 40.19857, 29.21287, "+902243740040", "Pars Sok. No: 11/A"),
        Pharmacy("Bayraktar Eczanesi", 40.19685, 29.21556, "+902243730777", "Şehit Mustafa Kurt Cad. No: 20/A"),
        Pharmacy("Bera Eczanesi", 40.19843, 29.20337, "+902243416611", "Hal Cad. No: 4/D"),
        Pharmacy("Bizim Eczanesi", 40.19834, 29.2033, "+902245024942", "Hal Cad. No: 4/B-C"),
        Pharmacy("Cihan Eczanesi", 40.19953, 29.21273, "+902243731977", "Hakim Aytekin Baysal Sok. No: 8/C"),
        Pharmacy("Doğan Eczanesi", 40.19947, 29.21324, "+902243723333", "Hakim Aytekin Baysal Sok. No: 5/B"),
        Pharmacy("Eda Gündüz Eczanesi", 40.20128, 29.21165, "+902243722255", "Fevzi Çakmak Cad. No: 6/B"),
        Pharmacy("Esen Eczanesi", 40.18999, 29.20756, "+902243723799", "Fatih Cad. No: 23/A"),
        Pharmacy("Harun Eczanesi", 40.19685, 29.21581, "+902243722128", "Şehit Mustafa Kurt Cad. No: 13/A"),
        Pharmacy("Hayat Eczanesi", 40.19548, 29.21028, "+902243721993", "Turgut Özal Cad. No: 8/C"),
        Pharmacy("Kale Eczanesi", 40.204, 29.2109, "+902243724343", "Hafız Hasan Cad. No: 39/A-B", near = true),
        Pharmacy("Kestel Eczanesi", 40.20109, 29.21241, "+902243721015", "Bursa Cad. No: 2/B"),
        Pharmacy("Kestel Metro Eczanesi", 40.20231, 29.20797, "+902243730077", "Fevzi Çakmak Cad. No: 51/A"),
        Pharmacy("Kestel Şifa Eczanesi", 40.19953, 29.21305, "+902243722687", "Hakim Aytekin Baysal Sok. No: 3/A"),
        Pharmacy("Oktay Eczanesi", 40.1989, 29.20328, "+902242116872", "Hal Cad. No: 7/F"),
        Pharmacy("Sanem Eczanesi", 40.19764, 29.21203, "+902243730788", "Dumlupınar Sok. No: 1/A"),
        Pharmacy("Yiğitler Eczanesi", 40.19092, 29.21026, "+902243721732", "Muhtarbey Sok. No: 8/A"),
        Pharmacy("Zafer Eczanesi", 40.20126, 29.22521, "+902243720280", "Esen Sok. No: 3/20"),
        Pharmacy("İlker Eczanesi", 40.19935, 29.2135, "+902243724420", "Hakim Aytekin Baysal Sok. No: 9/B"),
        Pharmacy("Şule Eczanesi", 40.19845, 29.20825, "+902245041160", "Bursa Cad. No: 45/2A"),
    )

    /** "KESTEL ECZANESİ" of the duty list and "Kestel Eczanesi" here are the same. */
    fun same(a: String, b: String) = key(a) == key(b)

    /** The duty list writes "AYRIK"; people know the "Ayrık Eczanesi". */
    fun nameOf(duty: String) = ALL.firstOrNull { same(it.name, duty) }?.name ?: duty

    private fun key(name: String) = SearchText.fold(name).replace("eczanesi", "").replace("eczane", "").filter(Char::isLetterOrDigit)
}
