package app.kestelim.web.source

/**
 * What lies around Kestel (K-286), coarse: the districts of Bursa, the provinces, the lands and seas around them, main roads and
 * the names of towns, kept in `files/city/wide.txt`. One shape a line as in [BaseMap], but in steps of eight map units (16 m); a
 * name begins with `#`. Districts, towns and near roads come from OpenStreetMap (ODbL), the rest from Natural Earth (public domain).
 */
class WideMap private constructor(private val shapes: Map<Char, List<Shape>>, val names: List<Name>) {

    class Shape(val rings: List<FloatArray>) {
        private val outer = rings[0]
        val left = outer.filterIndexed { i, _ -> i % 2 == 0 }.min()
        val right = outer.filterIndexed { i, _ -> i % 2 == 0 }.max()
        val top = outer.filterIndexed { i, _ -> i % 2 == 1 }.min()
        val bottom = outer.filterIndexed { i, _ -> i % 2 == 1 }.max()
    }

    /** [rank] 0: the large cities, 1: Bursa's districts, 2: the provinces, 3: towns nearby, 4: seas and lakes. */
    class Name(val rank: Int, val at: MapPoint, val text: String)

    fun within(kind: Char, left: Float, top: Float, right: Float, bottom: Float): List<Shape> =
        shapes[kind].orEmpty().filter { it.right >= left && it.left <= right && it.bottom >= top && it.top <= bottom }

    companion object {
        /** [BaseMap.ring] reads quarters of a unit. */
        private const val STEP = 8f * 4f

        fun parse(text: String): WideMap {
            val (names, shapes) = text.lineSequence().filter { it.length > 1 }.partition { it[0] == '#' }
            return WideMap(
                shapes.groupBy({ it[0] }) { row -> Shape(row.substring(1).split(' ').map { r -> BaseMap.ring(r).also { a -> for (i in a.indices) a[i] *= STEP } }) },
                names.map { it.substring(1).split('|') }.map { (rank, x, y, name) -> Name(rank.toInt(), MapPoint(x.toFloat(), y.toFloat()), name) },
            )
        }
    }
}
