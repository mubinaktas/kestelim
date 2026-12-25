package app.kestelim.web.source

import app.kestelim.data.network.ApiJson
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.doubleOrNull

/** A street market. [day] is 1 for Monday to 7 for Sunday; [onGoogle] is what to look for on Google's map when the coordinates are unknown. */
@Serializable
data class Market(val name: String, val day: Int, val address: String, val goods: String, val lat: Double?, val lng: Double?, val onGoogle: String? = null)

/** An assembly area of the metropolitan municipality's list. */
@Serializable
data class OpenArea(val name: String, val district: String, val lat: Double, val lng: Double)

/**
 * The metropolitan municipality's open data (K-230). Its licence allows use in apps when the source is named, which
 * "Uygulama Hakkında" does. Kestel's own site has no page about the markets, and lists 18 of the assembly areas.
 */
internal object BursaOpenData {
    private const val API = "https://bapi.bursa.bel.tr/apigateway/bbbAcikVeri_Cbs"
    const val MARKETS = "$API/carsipazar/api/pazar/pazaralanilistesi"
    const val ASSEMBLY = "$API/Toplanma_yerleri"

    /** The car park with the market hall: its address, and the name Google's map finds it by (K-244). */
    const val VANI_MEHMET = "Vani Mehmet Mah. Vani Sok. Katlı Otopark ve Pazar Alanı"
    const val VANI_MEHMET_ON_GOOGLE = "Kestel Pazar Alanı"

    fun markets(json: String): List<Market>? = decode {
        ApiJson.decodeFromString(ListSerializer(MarketRow.serializer()), json)
    }?.filter { it.ilce == TOWN }?.flatMap { r ->
        val point = POINT.find(r.geometryWkt.orEmpty())?.destructured?.let { (x, y) -> wgs84(x.toDouble(), y.toDouble()) }
        val address = readable(r.adres.orEmpty()).removeSuffix(" Kestel").trimEnd(' ', ',')
        r.gunu.orEmpty().split(NOT_LETTERS).map { DAYS.indexOf(it) + 1 }.filter { it > 0 }.map { Market(readable(r.adi), it, address, readable(r.turu.orEmpty()), point?.first, point?.second) }
    }?.map(::moved)?.sortedBy { it.day }

    /**
     * The Wednesday and Friday markets have moved into the multi-storey car park, but the source still gives the old street (K-236).
     * Once the source names another address, that one counts. The new place's coordinates are not published,
     * and its address leads to another market; the name the project's owner gave finds it (K-244).
     */
    private fun moved(m: Market): Market =
        if ((m.day == 3 || m.day == 5) && "Eğitim Cad" in m.address) m.copy(address = VANI_MEHMET, lat = null, lng = null, onGoogle = VANI_MEHMET_ON_GOOGLE) else m

    fun assembly(json: String): List<OpenArea>? = decode { ApiJson.decodeFromString(Areas.serializer(), json) }?.features?.filter { it.properties.ilce == TOWN }?.mapNotNull { f ->
        val ring = points(f.geometry.coordinates)
        if (ring.isEmpty()) return@mapNotNull null
        OpenArea(readable(f.properties.ad), readable(f.properties.mahalle.orEmpty()).let { if (it == "Yeni") "Yeni Mahalle" else it }, ring.map { it.second }.average(), ring.map { it.first }.average())
    }?.sortedBy { it.district }

    /** The outline's first ring, however deep the shape nests it. */
    private fun points(e: JsonElement): List<Pair<Double, Double>> {
        val list = e as? JsonArray ?: return emptyList()
        val first = list.firstOrNull() ?: return emptyList()
        if (first !is JsonArray) return emptyList()
        if (first.firstOrNull() is JsonPrimitive) return list.mapNotNull { p ->
            val (x, y) = (p as? JsonArray)?.takeIf { it.size >= 2 } ?: return@mapNotNull null
            ((x as? JsonPrimitive)?.doubleOrNull ?: return@mapNotNull null) to ((y as? JsonPrimitive)?.doubleOrNull ?: return@mapNotNull null)
        }
        return points(first)
    }

    /**
     * From the source's grid (ED50 / TM30, EPSG:2320) to the coordinates of a phone's map. Over the ten kilometres around
     * the town the grid is straight to within a few metres, so a plane does; farther away there is no answer.
     */
    internal fun wgs84(x: Double, y: Double): Pair<Double, Double>? {
        val e = x - 433_000
        val n = y - 4_452_000
        if (e !in -12_000.0..12_000.0 || n !in -12_000.0..12_000.0) return null
        return (40.19802292 + 7.9286e-8 * e + 9.004981e-6 * n) to (29.21271945 + 1.1743288e-5 * e - 1.04196e-7 * n)
    }

    /** "VANİMEHMET MH. EĞİTİM CD." as "Vani Mehmet Mah. Eğitim Cad.". What is not written in capitals keeps its letters. */
    internal fun readable(text: String): String {
        val spaced = text.trim().replace(DOT, ". ").replace(SPACES, " ")
        val capitals = spaced.count(Char::isUpperCase) > spaced.count(Char::isLowerCase)
        return spaced.split(' ').joinToString(" ") { w ->
            val bare = w.trimEnd('.')
            ABBREVIATIONS[bare] ?: when {
                bare in KEPT || '.' in bare -> w
                capitals -> w.take(1) + w.drop(1).map(::lower).joinToString("")
                else -> w.take(1).let { if (it == "i") "İ" else it.uppercase() } + w.drop(1)
            }
        }.replace("Vanimehmet", "Vani Mehmet").replace("Ahmetvefikpaşa", "Ahmet Vefik Paşa").replace("ıı", "ı").replace("Sülyeman", "Süleyman").replace(" Ve ", " ve ")
    }

    private fun lower(c: Char) = when (c) { 'I' -> 'ı'; 'İ' -> 'i'; else -> c.lowercaseChar() }

    private inline fun <T> decode(block: () -> T): T? = try { block() } catch (e: IllegalArgumentException) { null }

    private const val TOWN = "KESTEL"
    private val DAYS = listOf("PAZARTESİ", "SALI", "ÇARŞAMBA", "PERŞEMBE", "CUMA", "CUMARTESİ", "PAZAR")
    private val NOT_LETTERS = Regex("[^\\p{L}]+")
    private val POINT = Regex("POINT \\(([\\d.]+) ([\\d.]+)\\)")
    private val DOT = Regex("\\.(?=\\p{L}{2})")
    private val SPACES = Regex("\\s+")
    private val KEPT = setOf("TOKİ", "OSB")
    private val ABBREVIATIONS = mapOf("MH" to "Mah.", "CD" to "Cad.", "SK" to "Sok.", "Cad" to "Cad.", "Sk" to "Sok.", "Ma" to "Mah.")

    @Serializable
    private data class MarketRow(val adi: String, val ilce: String? = null, val adres: String? = null, val gunu: String? = null, val turu: String? = null, val geometryWkt: String? = null)

    @Serializable
    private data class Areas(val features: List<Area>)

    @Serializable
    private data class Area(val properties: Names, val geometry: Shape)

    @Serializable
    private data class Names(val ilce: String? = null, val mahalle: String? = null, val ad: String)

    @Serializable
    private data class Shape(val coordinates: JsonElement)
}
