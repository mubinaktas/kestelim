package app.kestelim.web.source

/**
 * What lies beneath the city map's names (K-254): land use, waters, roads, railways and buildings in Kestel, kept in
 * `files/city/base.txt`. One shape a line: its kind, then its rings as encoded polylines in quarters of a map unit (half a metre),
 * a space before each hole. Roads, waters and land use come from OpenStreetMap, most
 * buildings from Microsoft's open footprints (both ODbL), woods and fields from ESA WorldCover (CC BY 4.0).
 */
class BaseMap private constructor(private val chunks: Map<Char, List<Chunk>>) {

    /** Shapes of one kind that lie together; they are drawn or left out as one. */
    class Chunk(val shapes: List<List<FloatArray>>) {
        val left = shapes.minOf { it[0].least(0) }
        val top = shapes.minOf { it[0].least(1) }
        val right = shapes.maxOf { it[0].most(0) }
        val bottom = shapes.maxOf { it[0].most(1) }
    }

    fun chunks(kind: Char): List<Chunk> = chunks[kind].orEmpty()

    /** How far the ground reaches: left, top, right, bottom. */
    val reach: List<Float>? by lazy { chunks.values.flatten().ifEmpty { null }?.let { l -> listOf(l.minOf { it.left }, l.minOf { it.top }, l.maxOf { it.right }, l.maxOf { it.bottom }) } }

    /** The chunks of [kind] that reach into the rectangle. */
    fun within(kind: Char, left: Float, top: Float, right: Float, bottom: Float): List<Chunk> =
        chunks(kind).filter { it.right >= left && it.left <= right && it.bottom >= top && it.top <= bottom }

    companion object {
        const val HOUSES = 'b'
        private const val PER_UNIT = 4f

        /** How far a chunk reaches, in map units: small where there is much to draw. */
        private fun cell(kind: Char) = if (kind == HOUSES) 250f else 900f

        fun parse(text: String): BaseMap {
            val cells = LinkedHashMap<Triple<Char, Int, Int>, MutableList<List<FloatArray>>>()
            text.lineSequence().filter { it.length > 1 }.forEach { row ->
                val rings = row.substring(1).split(' ').map(::ring)
                val size = cell(row[0])
                val outer = rings[0]
                val key = Triple(row[0], (((outer.least(0) + outer.most(0)) / 2) / size).toInt(), (((outer.least(1) + outer.most(1)) / 2) / size).toInt())
                cells.getOrPut(key) { mutableListOf() } += rings
            }
            return BaseMap(cells.entries.groupBy({ it.key.first }, { Chunk(it.value) }))
        }

        /** An encoded polyline as x, y, x, y …; every pair is a step from the pair before it. */
        internal fun ring(text: String): FloatArray {
            var out = FloatArray(16)
            var n = 0
            var at = 0
            val sum = intArrayOf(0, 0)
            while (at < text.length) {
                var value = 0
                var shift = 0
                while (true) {
                    val c = text[at++].code - 63
                    value = value or ((c and 31) shl shift)
                    shift += 5
                    if (c < 32) break
                }
                sum[n % 2] += if (value and 1 != 0) (value shr 1).inv() else value shr 1
                if (n == out.size) out = out.copyOf(n * 2)
                out[n] = sum[n % 2] / PER_UNIT
                n++
            }
            return out.copyOf(n)
        }

        private fun FloatArray.least(from: Int): Float { var m = this[from]; for (i in from until size step 2) if (this[i] < m) m = this[i]; return m }
        private fun FloatArray.most(from: Int): Float { var m = this[from]; for (i in from until size step 2) if (this[i] > m) m = this[i]; return m }
    }
}
