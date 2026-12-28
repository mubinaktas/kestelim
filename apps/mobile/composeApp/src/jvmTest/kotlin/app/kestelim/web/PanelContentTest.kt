package app.kestelim.web

import app.kestelim.ui.components.BUNDLED_IMAGES
import app.kestelim.web.source.BusLines
import app.kestelim.web.source.ImportantDays
import app.kestelim.web.source.MapGuide
import app.kestelim.web.source.TourismMap
import app.kestelim.web.ui.AskBook
import app.kestelim.web.ui.CENTRES
import app.kestelim.web.ui.GuideLink
import app.kestelim.web.ui.JOB_FORMS
import app.kestelim.web.ui.LifeGuide
import app.kestelim.web.ui.PlacePhotos
import app.kestelim.web.ui.SUPPORT_SERVICES
import app.kestelim.web.ui.TOURS
import java.io.File
import java.util.Locale
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.jetbrains.compose.resources.StringResource
import org.jetbrains.compose.resources.getString

/**
 * What the app carries inside itself, as the panel's "Uygulama içeriği" starts with it (K-276). The file is made here, so the
 * panel can never lack an entry of the app: run this test with KESTELIM_PANEL_CONTENT=write after changing one of the lists.
 */
class PanelContentTest {
    @Serializable
    data class Entry(
        val key: String, val section: String, val title: String, val body: String, val imageUrl: String? = null, val phone: String? = null,
        val links: String? = null, val keywords: String? = null, val place: String? = null, val startsOn: String? = null, val endsOn: String? = null,
    )

    private val file = File("../../api/prisma/seed/app-content.json")

    @Test
    fun thePanelHasEverythingTheAppCarries() {
        val before = Locale.getDefault()
        Locale.setDefault(Locale.forLanguageTag("tr-TR"))
        val all = try { runBlocking { entries() } } finally { Locale.setDefault(before) }
        assertEquals(all.size, all.map { it.key }.toSet().size, "keys must differ")
        assertTrue(all.none { it.title.isBlank() || it.body.isBlank() })
        // One entry a line, so that a change is easy to read.
        val text = all.joinToString(",\n", "[\n", "\n]\n") { JSON.encodeToString(Entry.serializer(), it) }
        if (System.getenv("KESTELIM_PANEL_CONTENT") == "write") file.apply { parentFile.mkdirs() }.writeText(text)
        assertEquals(text.lines(), file.readText().lines(), "run again with KESTELIM_PANEL_CONTENT=write")
    }

    private suspend fun entries(): List<Entry> = buildList {
        AskBook.ALL.forEach { e ->
            add(Entry("ask:${slug(e.title)}", "ASK", e.question, listOf(e.text, papers(e.papers)).lines(), links = links(e.links), keywords = listOf(e.strong, e.weak).filter(String::isNotBlank).joinToString("\n")))
        }
        LifeGuide.ALL.forEach { t ->
            val steps = t.steps.mapIndexed { i, s -> "${i + 1}. ${s.title}\n${s.text}" }.joinToString("\n\n")
            add(Entry("life:${t.key}", "LIFE", t.title, listOf(t.about, steps, papers(t.papers)).lines(), links = links(t.steps.mapNotNull { it.link } + t.links), keywords = listOf(t.strong, t.weak).filter(String::isNotBlank).joinToString("\n")))
        }
        TourismMap.ALL.forEach { p ->
            val guide = MapGuide.of(p)
            if (guide != null) add(Entry("place:${slug(p.name)}", "PLACE", p.name, listOf(guide.about, guide.way).lines(), image(PlacePhotos.of(p).firstOrNull()?.url), place = p.name))
            p.sights.forEach { s ->
                val g = MapGuide.of(p, s) ?: return@forEach
                add(Entry("sight:${slug(p.name)}:${slug(s.name)}", "SIGHT", s.name, listOf(g.about, g.way.orEmpty()).lines(), image(PlacePhotos.of(p, s)?.url), place = p.name))
            }
        }
        TOURS.forEach { t ->
            add(Entry("tour:${t.title.key}", "TOUR", t.title.text(), listOf(t.about.text(), t.stops.joinToString("\n") { (p, s) -> "• ${s.name}, ${p.name}" }).lines(), image(t.stops.firstNotNullOfOrNull { (p, s) -> PlacePhotos.of(p, s) }?.url), links = "Yol tarifi | ${t.url}"))
        }
        PlacePhotos.gallery.forEach { (photo, place) ->
            val url = image(photo.url) ?: return@forEach
            add(Entry("photo:${url.substringAfterLast('/')}", "PHOTO", photo.shows, "Galeri: ${photo.album.label.text()}", url, place = place?.name))
        }
        SUPPORT_SERVICES.forEach { s ->
            add(Entry("support:${s.name.key}", "SUPPORT", s.name.text(), listOf(s.about.text(), s.who?.text().orEmpty(), s.parts?.text().orEmpty(), papers(s.papers?.text()?.split(", ").orEmpty()), s.address.orEmpty()).lines(), s.photo, s.phone, s.news?.let { "Haberi | $it" }))
        }
        CENTRES.forEach { c ->
            add(Entry("course:${c.name.key}", "COURSE", c.name.text(), listOf(c.about.text(), c.who.text(), c.courses.text(), c.address.orEmpty()).lines(), c.photo, links = "Haberi | ${c.news}"))
        }
        JOB_FORMS.forEach { f ->
            add(Entry("job:${f.name.key}", "JOB", f.name.text(), listOf(f.about.text(), papers(f.asks.text().split(", "))).lines(), links = "${f.button.text()} | ${f.url}"))
        }
        BusLines.PLACES.forEach { p -> add(Entry("bus:${slug(p.name)}", "BUS", p.name, BusLines.of(p).joinToString(", "), place = p.name)) }
        BusLines.TOWN.forEach { (line, to) -> add(Entry("bus:$line", "BUS", line, "Kestel ile $to arasında")) }
        ImportantDays.ALL.forEach { d ->
            val kind = mapOf("HOLIDAY" to "Resmî tatil", "RELIGIOUS" to "Dinî gün", "MEMORIAL" to "Anma günü", "TAX" to "Vergi dönemi").getValue(d.kind.name)
            add(Entry("day:${d.name.key}:${d.from}", "DAY", d.name.text(), listOf(kind, d.note?.text().orEmpty()).lines(), startsOn = d.from.toString(), endsOn = d.to.toString()))
        }
    }

    private suspend fun StringResource.text() = getString(this)

    private fun List<String>.lines() = filter(String::isNotBlank).joinToString("\n\n")

    private fun papers(all: List<String>) = if (all.isEmpty()) "" else all.joinToString("\n", "Gerekli belgeler:\n") { "• $it" }

    private fun links(all: List<GuideLink>) = all.distinctBy { it.to }.joinToString("\n") { "${it.label} | ${it.to}" }.ifBlank { null }

    /** Pictures that come with the app have no address of their own. */
    private fun image(url: String?) = url?.takeIf { !it.startsWith(BUNDLED_IMAGES) }

    private fun slug(text: String) = text.lowercase(Locale.forLanguageTag("tr")).map { "çğıöşüâîû".indexOf(it).let { i -> if (i < 0) it else "cgiosuaiu"[i] } }.joinToString("").replace(Regex("[^a-z0-9]+"), "-").trim('-')

    private companion object {
        val JSON = Json { encodeDefaults = false }
    }
}
