package app.kestelim.web

import app.kestelim.data.cache.JsonCache
import app.kestelim.data.network.ApiJson
import app.kestelim.testing.InMemoryKeyValueStore
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.EventDates
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.OrgUnit
import app.kestelim.web.source.PageLink
import app.kestelim.web.source.SitePage
import app.kestelim.web.source.SpotKind
import app.kestelim.web.source.TourismMap
import app.kestelim.web.source.WebPageFetcher
import app.kestelim.web.ui.PlacePhotos
import java.io.File
import java.net.URI
import java.time.LocalDate as JavaDate
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.Json

/**
 * What the app reads from the municipality's sites, as one file for the panel (K-278): `npm run site-content:import -w apps/api <file>`.
 * KESTELIM_PANEL_PAGES is a folder of pages read before (page*.json: address -> text), KESTELIM_PANEL_SITE the file to write.
 * That file holds the sites' own texts, names and numbers and stays out of the repository. Without the two, nothing is done.
 */
class PanelSiteTest {
    @Serializable
    data class Item(
        val key: String, val section: String, val title: String, val body: String, val imageUrl: String? = null, val phone: String? = null,
        val links: String? = null, val place: String? = null, val startsOn: String? = null, val source: String,
    )

    @Serializable
    data class Dated(val title: String, val body: String, val day: String, val imageUrl: String?, val url: String)

    @Serializable
    data class Contact(val name: String, val number: String, val source: String)

    @Serializable
    data class Hood(val name: String, val muhtarName: String? = null, val muhtarPhone: String? = null, val imageUrl: String? = null, val source: String)

    @Serializable
    data class MarketRow(val name: String, val weekday: Int, val address: String, val goods: String, val lat: Double?, val lng: Double?, val hood: String?, val source: String)

    @Serializable
    data class Point(
        val name: String, val category: String, val address: String?, val lat: Double, val lng: Double, val description: String?, val hood: String?, val imageUrl: String?, val source: String,
    )

    @Serializable
    data class Pharmacy(val name: String, val address: String, val phone: String?, val lat: Double?, val lng: Double?, val source: String)

    @Serializable
    data class Bundle(
        val readOn: String, val items: List<Item>, val announcements: List<Dated>, val events: List<Dated>, val contacts: List<Contact>, val hoods: List<Hood>,
        val markets: List<MarketRow>, val points: List<Point>, val pharmacies: List<Pharmacy>,
    )

    @Test
    fun everythingReadFromTheSitesGoesIntoOneFile() {
        val pages = File(System.getenv("KESTELIM_PANEL_PAGES") ?: return)
        val out = File(System.getenv("KESTELIM_PANEL_SITE") ?: return)
        val bundle = runBlocking { read(pages) }
        assertEquals(bundle.items.size, bundle.items.map { it.key }.toSet().size, "keys must differ")
        assertTrue(bundle.items.none { it.title.isBlank() || it.body.isBlank() })
        out.writeText(Json { encodeDefaults = false }.encodeToString(Bundle.serializer(), bundle))
        println("PANEL " + bundle.items.groupingBy { it.section }.eachCount() + " duyuru ${bundle.announcements.size} etkinlik ${bundle.events.size} telefon ${bundle.contacts.size} mahalle ${bundle.hoods.size} pazar ${bundle.markets.size} yer ${bundle.points.size} eczane ${bundle.pharmacies.size}")
    }

    private suspend fun read(folder: File): Bundle {
        val texts = folder.listFiles().orEmpty().filter { it.name.startsWith("page") }.sorted()
            .fold(emptyMap<String, String>()) { all, f -> all + ApiJson.decodeFromString(MapSerializer(String.serializer(), String.serializer()), f.readText()) }
        val web = KestelWebContent(object : WebPageFetcher {
            override suspend fun get(url: String) = texts[url] ?: throw NoSuchElementException(url)
        }, JsonCache(InMemoryKeyValueStore()))
        val today = JavaDate.now(ZoneId.of("Europe/Istanbul")).let { LocalDate(it.year, it.monthValue, it.dayOfMonth) }
        val items = mutableListOf<Item>()
        val used = mutableSetOf<String>()

        suspend fun page(url: String): SitePage? = if (url in texts) web.page(url).value else null
        fun add(i: Item) { if (used.add(i.key)) items += i }
        suspend fun addPage(section: String, url: String, title: String? = null, image: String? = null, day: String? = null, fallback: String = "") {
            val p = page(url)
            val body = p?.let(::textOf).orEmpty().ifBlank { fallback }.ifBlank { "Ayrıntılar belgelerde ve belediyenin sayfasındadır." }
            add(Item(key(url), section, (title ?: TITLES[url.substringAfterLast("$SITE/")] ?: p?.title ?: return).trim().let { if (it.length > 200) it.take(199) + "…" else it }, body, link(image ?: p?.images?.firstOrNull()), links = links(p?.links.orEmpty() + p?.places.orEmpty().map { PageLink(it.title, it.url) }, url), startsOn = day, source = url))
        }

        // News: the list's pages, then every article that was read.
        (1..20).flatMap { web.news(it).value.orEmpty() }.distinctBy { it.url }.forEach { n -> addPage("NEWS", n.url, n.title, n.imageUrl?.let { page(n.url)?.images?.firstOrNull() ?: it }, dayOf(n.dateText), n.summary) }

        val announcements = web.announcements().value.orEmpty().map { a ->
            val p = page(a.url)
            Dated(a.title, p?.let(::textOf).orEmpty().ifBlank { "Ayrıntılar belediyenin sayfasındadır." }, dayOf(a.dateText) ?: today.toString(), link(p?.images?.firstOrNull()), a.url)
        }
        val events = EventDates.of(web.events().value.orEmpty(), today).mapNotNull { (e, date) ->
            val p = page(e.url)
            Dated(e.title.trim(), p?.let(::textOf).orEmpty().ifBlank { e.summary }.ifBlank { e.title }, (date ?: return@mapNotNull null).toString(), link(e.imageUrl ?: p?.images?.firstOrNull()), e.url)
        }

        web.projects().value.orEmpty().forEach { addPage("PROJECT", it.url, it.title, it.imageUrl) }
        listOf("Kedi" to web.cats(), "Köpek" to web.dogs()).forEach { (kind, all) -> all.value.orEmpty().forEach { addPage("ANIMAL", it.url, "${it.name} ($kind)", it.imageUrl, fallback = "$kind, yuva arıyor.") } }
        web.care().value.orEmpty().forEach { addPage("ANIMAL", it.url, it.title, it.imageUrl, fallback = it.summary) }

        web.sportsCentres().value.orEmpty().forEach { c ->
            val body = listOf(c.hours.orEmpty(), c.address.orEmpty(), c.services.joinToString("\n") { "• $it" }, c.branches.joinToString("\n\n") { "${it.name}\n${it.about}" }).lines()
            add(Item("sport:${c.name}", "SPORT", c.name, body.ifBlank { c.name }, link(c.imageUrl), c.phone, source = "https://www.kestelbelediyespor.com/"))
        }
        val calendars = web.halls().value
        calendars?.halls.orEmpty().forEach { h ->
            val taken = h.bookings.filter { it.date >= today }.sortedBy { it.date }.take(120).joinToString("\n") { "• ${it.date.toString().split('-').reversed().joinToString(".")}, ${it.from}–${it.to}: ${it.kind}" }
            val who = calendars?.contacts.orEmpty().joinToString("\n") { c -> listOfNotNull(c.title, c.name, c.phone).joinToString(", ") }
            add(Item("hall:${h.name}", "HALL", h.name, listOf(if (taken.isEmpty()) "Dolu gün görünmüyor." else "Dolu günler:\n$taken", if (who.isEmpty()) "" else "Bilgi:\n$who").lines(), source = "$SITE/rezervasyon"))
        }
        web.faq().value.orEmpty().forEachIndexed { i, f -> add(Item("faq:$i", "FAQ", f.question, f.answer, source = f.sourceUrl)) }

        web.mayor().value?.let { m ->
            add(Item("mayor", "MANAGEMENT", m.name, listOf(m.role, m.paragraphs.joinToString("\n\n")).lines(), link(m.photoUrl), source = SITE))
            m.photos.forEachIndexed { i, p -> add(Item("mayor:photo:$i", "MANAGEMENT", "Başkan’ın fotoğrafı ${i + 1}", "Başkan’ın Fotoğrafları", link(p.fullUrl), source = SITE)) }
            m.videos.forEach { v -> add(Item("video:${v.videoId}", "VIDEO", v.title, "Başkan’ın videosu", v.pictures.last(), links = "İzle | ${v.watchUrl}", source = SITE)) }
        }
        web.publicSpots().value.orEmpty().forEach { v -> add(Item("video:${v.videoId}", "VIDEO", v.title, "Kamu spotu", v.pictures.last(), links = "İzle | ${v.watchUrl}", source = SITE)) }
        web.directorates().value.orEmpty().forEach { addPage("MANAGEMENT", it.url, it.title) }
        listOf("baskanyardimcilari" to "Başkan Yardımcısı", "meclisuyeleri" to "Meclis Üyesi", "encumenler" to "Encümen Üyesi", "milletvekillerimiz" to "Milletvekili", "eskibaskanlar" to "Önceki Belediye Başkanı").forEach { (path, role) ->
            page("$SITE/$path")?.people.orEmpty().forEachIndexed { i, p -> add(Item("person:$path:$i", "MANAGEMENT", p.name, listOfNotNull(role, p.detail).distinct().joinToString("\n"), link(p.photoUrl), source = "$SITE/$path")) }
        }
        web.orgChart().value?.let { add(Item("orgchart", "MANAGEMENT", "Organizasyon Şeması", tree(it, 0).trimEnd(), source = "$SITE/organizasyonsemasi")) }
        page("$SITE/sehitlerimiz")?.let { p ->
            p.people.forEachIndexed { i, m -> add(Item("martyr:$i", "MARTYR", m.name, m.detail?.let(::plainDay) ?: "Kestelli şehidimiz", link(m.photoUrl), source = p.sourceUrl)) }
        }

        web.zoningPlans().value.orEmpty().forEach { addPage("PLAN", it.url, it.title, day = dayOf(it.dateText)) }
        texts.keys.filter { "/imarplani/" in it }.forEach { addPage("PLAN", it) }
        texts.keys.filter { "/ihale/" in it }.forEach { addPage("TENDER", it) }
        texts.keys.filter { u -> u.startsWith("$SITE/") && PAGES.any { u.startsWith("$SITE/$it") } && u !in SHOWN_ELSEWHERE.map { "$SITE/$it" } }.forEach { addPage("PAGE", it) }

        val contacts = web.phoneDirectory().value.orEmpty().flatMap { e -> e.phones.mapIndexed { i, n -> Contact(if (i == 0) e.name else "${e.name} (${i + 1})", n, e.sourceUrl) } }
        val listed = web.mukhtars().value.orEmpty()
        val hoods = listed.map { m -> Hood(m.neighborhood.trim().removeSuffix(" Mahallesi"), m.name, m.phone, link(m.photoUrl), m.sourceUrl) }
        val names = hoods.map { it.name }.toSet()
        fun hood(name: String?) = name?.takeIf { it in names }
        val markets = web.markets().value.orEmpty().map { m ->
            MarketRow(m.name, m.day, m.address, m.goods, m.lat, m.lng, hood(names.firstOrNull { n -> "$n Mah" in m.address }), "https://acikyesil.bursa.bel.tr")
        }
        val points = CityMap.spots.filter { it.kind != SpotKind.MARKET }.map { s ->
            val sight = s.page?.let { p -> p.sights.firstOrNull { s.tellsOf(p, it) }?.let { PlacePhotos.of(p, it) } }
            Point(s.name, category(s), s.note.ifBlank { null }, s.lat, s.lng, s.guide?.about, hood(s.hood?.name), sight?.url, MAP)
        } + web.openAreas().value.orEmpty().map { a -> Point(a.name, "ASSEMBLY_AREA", null, a.lat, a.lng, "Afet toplanma alanı", hood(a.district), null, "Bursa Büyükşehir Belediyesi açık verisi") }
        // Only those on duty are published; the rest come with the days (the panel's server reads the list daily).
        val pharmacies = web.dutyPharmacies().value?.pharmacies.orEmpty().distinctBy { it.name }.map { Pharmacy(it.name, it.address, it.phone, it.lat, it.lng, "https://eczaneadresi.com") }
        return Bundle(today.toString(), items, announcements, events, contacts, hoods, markets, points.distinctBy { Triple(it.name, it.lat, it.lng) }, pharmacies)
    }

    private fun category(s: app.kestelim.web.source.Spot) = when (s.kind) {
        SpotKind.SCHOOL -> "SCHOOL"
        SpotKind.WORSHIP -> "MOSQUE"
        SpotKind.HEALTH -> if ("Hastane" in s.name) "HOSPITAL" else "HEALTH_CENTER"
        SpotKind.ASSEMBLY -> "ASSEMBLY_AREA"
        SpotKind.OFFICE -> if ("Kütüphane" in s.name) "LIBRARY" else "PUBLIC_BUILDING"
        else -> "OTHER"
    }

    private fun textOf(p: SitePage): String = listOf(
        p.blocks.joinToString("\n\n") { it.text },
        p.people.joinToString("\n") { "• ${listOfNotNull(it.name, it.detail).joinToString(", ")}" },
        p.tables.joinToString("\n\n") { t -> (listOf(t.headers) + t.rows).filter { it.isNotEmpty() }.joinToString("\n") { it.joinToString(" · ") } },
        p.folds.joinToString("\n\n") { f -> (listOf(f.title) + f.blocks.map { it.text } + f.tables.map { t -> t.rows.joinToString("\n") { it.joinToString(" · ") } }).joinToString("\n") },
    ).lines().take(MAX_BODY)

    private fun tree(u: OrgUnit, depth: Int): String = "  ".repeat(depth) + "• " + listOf(u.name, u.title).filter(String::isNotBlank).joinToString(", ") + "\n" + u.children.joinToString("") { tree(it, depth + 1) }

    private fun links(all: List<PageLink>, page: String): String {
        val lines = (all.map { it.label to it.url } + ("Belediyenin sayfası" to page)).mapNotNull { (label, url) -> link(url)?.let { "${label.replace('|', '/').replace(Regex("\\s+"), " ").trim().take(180).ifBlank { "Belge" }} | $it" } }.distinctBy { it.substringAfter(" | ") }
        val kept = lines.dropLast(1).runningFold("") { t, l -> "$t$l\n" }.last { it.length < MAX_LINKS }
        return kept + lines.last()
    }

    /** An address as the panel takes it: https, with nothing in it that would have to be escaped. */
    private fun link(url: String?): String? = url?.trim()?.replaceFirst("http://", "https://")?.takeIf { it.startsWith("https://") }
        ?.let { it.replace(" ", "%20").replace("'", "%27").replace("\"", "%22").replace("<", "%3C").replace(">", "%3E") }

    private fun key(url: String) = "site:" + URI(url.replace(" ", "%20")).run { host + path + (query?.let { "?$it" } ?: "") }

    /** "1994-01-01" stands on the site where only the year is known. */
    private fun plainDay(text: String) = Regex("(\\d{4})-(\\d{2})-(\\d{2})").matchEntire(text.trim())?.destructured?.let { (y, m, d) -> if (m == "01" && d == "01") y else "$d.$m.$y" } ?: text

    private fun dayOf(text: String?): String? = text?.trim()?.split(' ')?.takeIf { it.size >= 3 }?.let { (d, m, y) ->
        val month = MONTHS.indexOf(m) + 1
        if (month == 0) null else runCatching { LocalDate(y.toInt(), month, d.toInt()).toString() }.getOrNull()
    }

    private fun List<String>.lines() = filter(String::isNotBlank).joinToString("\n\n")

    private companion object {
        const val SITE = "https://www.kestel.bel.tr"
        const val MAP = "KESTELİM uygulaması, Kent Haritası"
        const val MAX_BODY = 19_000
        const val MAX_LINKS = 3_500
        val MONTHS = listOf("Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık")
        val PAGES = listOf("sayfa/", "yonetmelik/", "faaliyet-raporlari/", "kardes-sehirlerimiz", "mecliskararlari", "yararli-linkler/", "iletisim", "fotograflar/", "tarihi-merkez/")
        /** Pages whose own title says little. */
        val TITLES = mapOf("sayfa/ickontrolfarkindaligi" to "İç Kontrol Farkındalığı", "sayfa/riskyonetimi" to "Risk Yönetimi", "yararli-linkler/ulusal-linkler/2" to "Ulusal Bağlantılar", "yararli-linkler/yerel-linkler/1" to "Yerel Bağlantılar")
        val SHOWN_ELSEWHERE = listOf("sayfa/telefon-rehberi", "sayfa/nobetci-eczaneler", "sayfa/galeri", "sayfa/kestel-tarih-ve-turizm-haritasi", "sayfa/logo")
    }
}
