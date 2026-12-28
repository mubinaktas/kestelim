package app.kestelim.web.source

/** A neighbourhood on the city map: its outline, and the spot inside it that is farthest from the edges, for its name. */
class Hood(val name: String, val km2: Double, val label: MapPoint, val rings: List<List<MapPoint>>) {
    val left = rings.minOf { r -> r.minOf { it.x } }
    val right = rings.maxOf { r -> r.maxOf { it.x } }
    val top = rings.minOf { r -> r.minOf { it.y } }
    val bottom = rings.maxOf { r -> r.maxOf { it.y } }

    fun contains(p: MapPoint): Boolean {
        if (p.x !in left..right || p.y !in top..bottom) return false
        // How often a line from the point to the right crosses the outline: an odd number means inside.
        return rings.any { ring ->
            var inside = false
            var b = ring.last()
            for (a in ring) {
                if ((a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside
                b = a
            }
            inside
        }
    }

    /** The place of the tourism map with the same name; the industrial zones have none. */
    val place: MapPlace? get() = TourismMap.ALL.firstOrNull { it.name == name }
}

/** A point of the city map, in units of two metres; y grows to the south. */
data class MapPoint(val x: Float, val y: Float)

enum class SpotKind { PHARMACY, HEALTH, OFFICE, SCHOOL, WORSHIP, MARKET, TRIP, ASSEMBLY, SPORT }

/**
 * [onGoogle] is the name Google's map finds the place by, where the point itself is only near; [near] says so on the card.
 * [sight] is the neighbourhood whose page tells of the place, and its name there.
 */
class Spot(
    val kind: SpotKind, val name: String, val lat: Double, val lng: Double, val note: String = "", val onGoogle: String? = null,
    val near: Boolean = false, private val sight: Pair<String, String>? = null,
) {
    val page: MapPlace? get() = sight?.let { (place, _) -> TourismMap.ALL.firstOrNull { it.name == place } }
    /** The village it is known by, else the one whose land it lies on. */
    val where: String? get() = page?.name ?: hood?.name
    val guide: SightGuide? get() = page?.let { p -> p.sights.firstOrNull { it.name == sight?.second }?.let { MapGuide.of(p, it) } }
    fun tellsOf(place: MapPlace, s: Sight) = sight == place.name to s.name
    val at = CityMap.point(lat, lng)
    /** A sight belongs to the neighbourhood it is known by, even where the border runs beside it. */
    val hood: Hood? by lazy { CityMap.hoods.firstOrNull { it.name == sight?.first } ?: CityMap.hoodAt(at) }
}

/** A named street with its parts. */
class Street(val name: String, val lines: List<List<MapPoint>>) {
    private val longest = lines.maxBy { l -> l.zipWithNext(::apart).sum() }
    val length: Float = longest.zipWithNext(::apart).sum()
    /** The middle of its longest part. */
    val label: MapPoint = at(length / 2)
    /** Where its name may stand, the middle first: how far along (0 to 1), and the point there. */
    val places: List<Pair<Float, MapPoint>> by lazy { listOf(8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15).map { it / 16f }.map { it to at(length * it) } }

    /** The point [way] map units along the longest part. */
    fun at(way: Float): MapPoint {
        var left = way
        for (i in 1 until longest.size) {
            val a = longest[i - 1]
            val b = longest[i]
            val d = apart(a, b)
            if (left <= d && d > 0f) return MapPoint(a.x + (b.x - a.x) * left.coerceAtLeast(0f) / d, a.y + (b.y - a.y) * left.coerceAtLeast(0f) / d)
            left -= d
        }
        return longest.last()
    }
}

private fun apart(a: MapPoint, b: MapPoint) = kotlin.math.hypot(a.x - b.x, a.y - b.y)

/**
 * The city map (K-250): the borders are the metropolitan municipality's open data, the streets' names and most spots
 * OpenStreetMap's; the ground beneath is [BaseMap]. All of it lies in the app, so the map opens without a connection and nobody learns what is looked at.
 */
object CityMap {
    private const val WEST = 29.18
    private const val NORTH = 40.33

    /** Units per degree at Kestel's latitude. */
    private const val PER_LNG = 42_505.0
    private const val PER_LAT = 55_525.0
    const val METRES = 2f

    fun point(lat: Double, lng: Double) = MapPoint(((lng - WEST) * PER_LNG).toFloat(), ((NORTH - lat) * PER_LAT).toFloat())
    fun lat(p: MapPoint) = NORTH - p.y / PER_LAT
    fun lng(p: MapPoint) = WEST + p.x / PER_LNG

    val hoods: List<Hood> by lazy {
        CityMapData.HOODS.map { row ->
            val (name, km2, label, rings) = row.split('|')
            Hood(name, km2.toDouble(), line(label).single(), rings.split('/').map(::line))
        }
    }
    val streets by lazy {
        CityMapData.STREETS.map { row ->
            val (_, name, lines) = row.split('|')
            Street(name, lines(lines))
        }
    }

    /** The named street closest to [p], if one is within [within] metres. */
    fun streetNear(p: MapPoint, within: Int = 60): Street? =
        streets.minByOrNull { away(p, it) }?.takeIf { away(p, it) * METRES <= within }

    private fun away(p: MapPoint, s: Street): Float = s.lines.minOf { l -> if (l.size == 1) kotlin.math.hypot(p.x - l[0].x, p.y - l[0].y) else l.zipWithNext { a, b -> toSegment(p, a, b) }.min() }

    private fun toSegment(p: MapPoint, a: MapPoint, b: MapPoint): Float {
        val dx = b.x - a.x
        val dy = b.y - a.y
        val length = dx * dx + dy * dy
        val t = if (length == 0f) 0f else (((p.x - a.x) * dx + (p.y - a.y) * dy) / length).coerceIn(0f, 1f)
        return kotlin.math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
    }

    /** Spots that do not change by the day: kind, place and name, then the address (after "~" where the point is only near) and the sight's page. */
    /** The very point of a [sight] of [place], where the city map has it; "40.07375,29.22872" (K-265). */
    fun pointOf(place: MapPlace, sight: Sight): String? =
        spots.firstOrNull { !it.near && it.onGoogle == null && it.tellsOf(place, sight) }?.let { "${it.lat},${it.lng}" }

    val spots by lazy {
        CityMapData.SPOTS.map { row ->
            val parts = row.split('|')
            val (kind, lat, lng, name) = parts
            val address = parts.getOrElse(4) { "" }
            val near = address.startsWith("~")
            Spot(
                SpotKind.valueOf(kind), name, lat.toDouble(), lng.toDouble(), address.removePrefix("~"), "$name, Kestel, Bursa".takeIf { near }, near,
                parts.getOrNull(5)?.split('>')?.let { (place, sight) -> place to sight },
            )
        }
    }

    /**
     * The weekly markets. Those that moved into the car park on Vani Sokak have an address but no published point: they stand
     * on that street, side by side, and [near] says that this is not exact (K-254).
     */
    fun markets(all: List<Market>, days: List<String>, near: String): List<Spot> {
        val street = streets.firstOrNull { it.name == "Vani Sokak" }
        val moved = all.filter { it.onGoogle != null }
        return all.mapNotNull { m ->
            val day = days.getOrElse(m.day - 1) { "" }
            if (m.onGoogle == null) return@mapNotNull Spot(SpotKind.MARKET, m.name, m.lat ?: return@mapNotNull null, m.lng ?: return@mapNotNull null, day)
            val at = street?.run { at(length * (moved.indexOf(m) + 1) / (moved.size + 1)) } ?: return@mapNotNull null
            Spot(SpotKind.MARKET, m.name, lat(at), lng(at), "$day · $near", m.onGoogle)
        }
    }

    fun hoodAt(p: MapPoint): Hood? = hoods.firstOrNull { it.contains(p) }

    /** Where people live: a village's mosque stands among its houses, its label often in the forest above. */
    fun heartOf(hood: Hood, inside: List<Spot>): MapPoint = inside.firstOrNull { it.kind == SpotKind.WORSHIP }?.at ?: hood.label

    /** The nearest school, health centre and pharmacy a [hood] does not have itself (K-269). */
    fun nearestOfMissing(hood: Hood, spots: List<Spot>): List<Spot> {
        val inside = spots.filter { it.hood == hood }
        val from = heartOf(hood, inside)
        return listOf(SpotKind.SCHOOL, SpotKind.HEALTH, SpotKind.PHARMACY).filter { k -> inside.none { it.kind == k } }
            .mapNotNull { k -> spots.filter { it.kind == k }.minByOrNull { metres(it.at, from) } }
    }

    /** Metres as the crow flies. */
    fun metres(a: MapPoint, b: MapPoint): Int = (kotlin.math.hypot(a.x - b.x, a.y - b.y) * METRES).toInt()

    private fun lines(text: String) = text.split('/').filter { it.isNotEmpty() }.map(::line)

    /** The first pair is a place, every further one a step from the pair before it. */
    private fun line(text: String): List<MapPoint> {
        var x = 0
        var y = 0
        return text.split(' ').map { pair ->
            x += pair.substringBefore(',').toInt()
            y += pair.substringAfter(',').toInt()
            MapPoint(x.toFloat(), y.toFloat())
        }
    }
}
