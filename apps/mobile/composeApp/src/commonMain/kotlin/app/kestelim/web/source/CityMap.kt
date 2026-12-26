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

enum class SpotKind { PHARMACY, ASSEMBLY, MARKET, WORSHIP, SCHOOL, HEALTH, PARK, SPORT, TRIP }

class Spot(val kind: SpotKind, val name: String, val lat: Double, val lng: Double, val note: String = "") {
    val at = CityMap.point(lat, lng)
    val hood: Hood? by lazy { CityMap.hoodAt(at) }
}

/** A named street; [drawn] when it is already among the roads. */
class Street(val name: String, val drawn: Boolean, val lines: List<List<MapPoint>>) {
    /** The middle of its longest part. */
    val label: MapPoint = lines.maxBy { l -> l.zipWithNext { a, b -> kotlin.math.hypot(a.x - b.x, a.y - b.y) }.sum() }.let { it[it.size / 2] }
}

/**
 * The city map (K-250): the borders are the metropolitan municipality's open data, the roads, waters and most spots
 * OpenStreetMap's. All of it lies in the app, so the map opens without a connection and nobody learns what is looked at.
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
    val mainRoads by lazy { CityMapData.MAIN_ROADS.flatMap(::lines) }
    val roads by lazy { CityMapData.ROADS.flatMap(::lines) }
    val smallRoads by lazy { CityMapData.SMALL_ROADS.flatMap(::lines) }
    val waters by lazy { CityMapData.WATERS.flatMap(::lines) }

    val lanes by lazy { CityMapData.LANES.flatMap(::lines) }
    val streets by lazy {
        CityMapData.STREETS.map { row ->
            val (drawn, name, lines) = row.split('|')
            Street(name, drawn == "1", lines(lines))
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

    /** Spots that do not change by the day. */
    val spots by lazy {
        CityMapData.SPOTS.map { row ->
            val (kind, lat, lng, name) = row.split('|')
            Spot(SpotKind.valueOf(kind), name, lat.toDouble(), lng.toDouble())
        }
    }

    fun hoodAt(p: MapPoint): Hood? = hoods.firstOrNull { it.contains(p) }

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
