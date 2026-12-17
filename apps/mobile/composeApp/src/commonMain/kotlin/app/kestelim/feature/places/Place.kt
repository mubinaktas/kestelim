package app.kestelim.feature.places

import app.kestelim.core.location.Geo
import app.kestelim.core.location.GeoPoint
import app.kestelim.data.poi.MapItemDto
import app.kestelim.resources.Res
import app.kestelim.resources.place_cat_assembly_area
import app.kestelim.resources.place_cat_bus_terminal
import app.kestelim.resources.place_cat_health_center
import app.kestelim.resources.place_cat_hospital
import app.kestelim.resources.place_cat_library
import app.kestelim.resources.place_cat_market_place
import app.kestelim.resources.place_cat_mosque
import app.kestelim.resources.place_cat_other
import app.kestelim.resources.place_cat_park
import app.kestelim.resources.place_cat_pharmacy
import app.kestelim.resources.place_cat_public_building
import app.kestelim.resources.place_cat_school
import kotlinx.datetime.LocalDate
import org.jetbrains.compose.resources.StringResource

/** Map layers of `GET /poi` (K-084), in the order the filter shows them: health and safety first. */
enum class PlaceCategory(val label: StringResource) {
    HOSPITAL(Res.string.place_cat_hospital),
    HEALTH_CENTER(Res.string.place_cat_health_center),
    PHARMACY(Res.string.place_cat_pharmacy),
    ASSEMBLY_AREA(Res.string.place_cat_assembly_area),
    PUBLIC_BUILDING(Res.string.place_cat_public_building),
    SCHOOL(Res.string.place_cat_school),
    LIBRARY(Res.string.place_cat_library),
    MOSQUE(Res.string.place_cat_mosque),
    PARK(Res.string.place_cat_park),
    MARKET_PLACE(Res.string.place_cat_market_place),
    BUS_TERMINAL(Res.string.place_cat_bus_terminal),
    OTHER(Res.string.place_cat_other),
    ;

    companion object {
        /** A category added on the server later shows under "Diğer" instead of breaking the list. */
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: OTHER
    }
}

data class Place(
    val id: String,
    val category: PlaceCategory,
    val name: String,
    val address: String?,
    val point: GeoPoint,
    val phone: String?,
    val openingHours: String?,
    val description: String?,
    val neighborhoodName: String?,
    val checkedOn: LocalDate?,
)

fun MapItemDto.toDomain() = Place(
    id = id,
    category = PlaceCategory.from(category),
    name = name,
    address = address,
    point = GeoPoint(lat, lng),
    phone = phone,
    openingHours = openingHours,
    description = description,
    neighborhoodName = neighborhood?.name,
    checkedOn = sourceCheckedOn?.let { runCatching { LocalDate.parse(it) }.getOrNull() },
)

/** A place with its distance from the user, when the user shared a location. */
data class PlaceRow(val place: Place, val distanceMeters: Double?)

object PlaceRules {
    /**
     * Places in [category] (all when null). With [origin] nearest first; without it by category order,
     * then name, so the list never depends on whether location was allowed.
     */
    fun rows(places: List<Place>, category: PlaceCategory?, origin: GeoPoint?): List<PlaceRow> {
        val filtered = places.filter { category == null || it.category == category }
        val rows = filtered.map { PlaceRow(it, origin?.let { o -> Geo.distanceMeters(o, it.point) }) }
        return if (origin != null) {
            rows.sortedWith(compareBy<PlaceRow> { it.distanceMeters }.thenBy { it.place.name })
        } else {
            rows.sortedWith(compareBy<PlaceRow> { it.place.category.ordinal }.thenBy { it.place.name })
        }
    }

    /** Only categories that have at least one place, in filter order. */
    fun categoriesPresent(places: List<Place>): List<PlaceCategory> =
        places.map { it.category }.toSet().sortedBy { it.ordinal }
}
