package app.kestelim.feature.home

import app.kestelim.data.home.GalleryPhotoDto
import app.kestelim.data.home.HomeSummaryDto
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class HomeGalleryMappingTest {
    private fun dto(vararg photos: GalleryPhotoDto) =
        HomeSummaryDto(at = "2026-12-09T08:00:00Z", date = "2026-12-09", gallery = photos.toList())

    private fun photo(id: String, url: String?, photographer: String = "Ayşe Örnek", location: String? = "Kale") =
        GalleryPhotoDto(id = id, title = "Başlık $id", locationName = location, photographer = photographer, license = "CC-BY-4.0", url = url)

    @Test
    fun keepsServerOrderAndDropsPhotosWithoutUrlOrCredit() {
        val result = HomeMapping.gallery(
            dto(
                photo("1", "https://cdn.example/1.webp"),
                photo("2", null),
                photo("3", "https://cdn.example/3.webp", photographer = "  "),
                photo("4", "file:///etc/passwd"),
                photo("5", "https://cdn.example/5.webp", location = " "),
            ),
        )
        assertEquals(listOf("1", "5"), result.map { it.id })
        assertEquals(null, result[1].locationName)
    }

    @Test
    fun missingGallerySectionIsEmpty() {
        assertTrue(HomeMapping.gallery(HomeSummaryDto(at = "2026-12-09T08:00:00Z", date = "2026-12-09")).isEmpty())
    }
}
