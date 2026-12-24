package app.kestelim.web.source

/**
 * Which line goes where (K-237), from the stops of each line as listed on otobusnezaman.com on 24.12.2026. Only a line that
 * stops in the village itself is named, not one that passes its turning on the main road. No times: those change often.
 */
object BusLines {
    private val VILLAGES = mapOf(
        "Aksu" to listOf("D16", "D16A", "D17B"), "Alaçam" to listOf("D18"), "Babasultan" to listOf("D17", "D17B"),
        "Barakfakih" to listOf("D13", "D13D", "D22"), "Derekızık" to listOf("D19", "D20"), "Dudaklı" to listOf("D13A", "D13D"),
        "Erdoğan" to listOf("D14", "D14A"), "Kayacık" to listOf("D22"), "Narlıdere" to listOf("D13A", "D13D", "D22"),
        "Osmaniye" to listOf("D20"), "Saitabat" to listOf("D19"), "Ağlaşan" to listOf("D22"), "Kozluören" to listOf("D17", "D17B"),
        "Burhaniye" to listOf("D16B"), "Çataltepe" to listOf("2KÇ"), "Gölcük" to listOf("D21"), "Gözede" to listOf("D18"),
        "Lütfiye" to listOf("D16A"), "Nüzhetiye" to listOf("D22"), "Orhaniye" to listOf("D20"), "Sayfiye" to listOf("D16"),
        "Seymen" to listOf("D14", "D14A"), "Soğuksu" to listOf("D14A"), "Şevketiye" to listOf("D16"), "Şükraniye" to listOf("D16", "D17B"),
        "Turan" to listOf("D21"), "Ümitalan" to listOf("D15"), "Yağmurlu" to listOf("D14", "D14A"), "Serme" to listOf("D13", "D13D"),
    )

    /** Empty: none is known. */
    fun of(place: MapPlace): List<String> = VILLAGES[place.name].orEmpty()

    /** Villages with a bus, by name. */
    val PLACES: List<MapPlace> = TourismMap.ALL.filter { it.name in VILLAGES }

    /** In the town and out of the district: the line and where it goes from Kestel. */
    val TOWN = listOf(
        "1K" to "Şevket Yılmaz Devlet Hastanesi", "2K" to "Kestel TOKİ", "D11" to "Göçmen Konutları", "D11A" to "Gürsu",
        "38D2" to "Bursa Terminali", "91" to "Bursa Terminali", "501" to "Yenişehir", "601" to "İnegöl", "80T" to "Yenişehir Havaalanı",
    )

    /** The multi-storey car parks: name and address (K-239). */
    val PARKING = listOf(
        "Vani Mehmet Katlı Otopark" to "Vani Mehmet Mah. Katlı Otopark ve Pazar Alanı",
        "Ahmet Vefik Paşa Katlı Otopark" to "Ahmet Vefik Paşa Mah. Bursa Cad. Katlı Otopark",
        "Kale Katlı Otopark" to "Kale Mah. Cuma Cad. No:21",
    )

    /** For the search: "d19" and "terminal" are found too. */
    val WORDS: String = (TOWN.flatMap { listOf(it.first, it.second) } + VILLAGES.values.flatten().distinct()).joinToString(" ")
}
