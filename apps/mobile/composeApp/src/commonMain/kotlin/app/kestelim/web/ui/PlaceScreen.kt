package app.kestelim.web.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kestelim.ui.components.BUNDLED_IMAGES
import app.kestelim.core.ExternalLinks
import app.kestelim.resources.*
import app.kestelim.ui.components.RemoteImage
import app.kestelim.ui.theme.Spacing
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.BusLines
import app.kestelim.web.source.Market
import app.kestelim.web.source.OpenArea
import app.kestelim.web.source.MapGuide
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.MyPlace
import app.kestelim.web.source.Sight
import app.kestelim.web.source.TourismMap
import app.kestelim.web.source.Visited
import org.jetbrains.compose.resources.stringArrayResource
import org.jetbrains.compose.resources.stringResource

/**
 * A photo taken at a place, and what it shows; [sight]: the sight it stands for. [top]: its upper part must stay in sight when it is cut.
 * [by]: the photographer, where the archive names one. [album]: where it stands in the gallery.
 */
internal class PlacePhoto(val url: String, val shows: String, val top: Boolean = false, val sight: String = shows, val by: String? = null, val album: Album = Album.NATURE) {
    /** Named under the photo, as the metropolitan municipality and the licences of the bundled pictures ask. */
    val credit: String? = when {
        "fotograf.bursa.com.tr" in url || "www.bursa.bel.tr" in url || "belediye-assets" in url -> "Fotoğraf: ${by?.let { "$it, " }.orEmpty()}Bursa Büyükşehir Belediyesi"
        url in COMMONS -> "Fotoğraf: ${COMMONS[url]}"
        "kampingturkiye.com" in url -> "Fotoğraf: Kamping Türkiye"
        "bursahakimiyet.com.tr" in url -> "Fotoğraf: Bursa Hakimiyet"
        "kestelonline.com" in url -> "Fotoğraf: Kestel Online"
        "bursadabugun.com" in url -> "Fotoğraf: Bursada Bugün"
        "yenidonem.com.tr" in url -> "Fotoğraf: Yeni Dönem"
        "bursaport.com" in url -> "Fotoğraf: Bursaport"
        "sehirmedya.com" in url -> "Fotoğraf: İHA, Şehir Medya"
        "turkiyetoday.com" in url -> "Fotoğraf: Anadolu Ajansı, Türkiye Today"
        "gezginaile.net" in url -> "Fotoğraf: Gezgin Aile"
        "uludak.org" in url -> "Fotoğraf: Uludağ Dağcılık Spor Kulübü"
        "esentepekonutlari.com" in url -> "Fotoğraf: Esentepe Konutları"
        isFromAbove -> "Uydu görüntüsü: EOX, CC BY 4.0" // in full, with the link, in "Uygulama Hakkında"
        else -> null
    }

    /** A satellite picture of the village itself, for places nobody has shared a photo of (K-229). */
    val isFromAbove: Boolean get() = url.startsWith(BUNDLED_IMAGES) && url !in COMMONS

    private companion object {
        /** Bundled photos from Wikimedia Commons, with the credit their licences ask for. */
        val COMMONS = mapOf(
            "${BUNDLED_IMAGES}gozede-uludag.jpg" to "Sezenkerem, Wikimedia Commons, CC BY-SA 3.0",
            "${BUNDLED_IMAGES}turan-foto.jpg" to "Haluk Comertel, Wikimedia Commons, CC BY 3.0",
            "${BUNDLED_IMAGES}sayfiye-foto.jpg" to "İsmail Gültekin, Wikimedia Commons, CC BY 3.0",
            "${BUNDLED_IMAGES}lutfiye-foto.jpg" to "Ersel.gunes, Wikimedia Commons, kamu malı",
            "${BUNDLED_IMAGES}burhaniye-dere.jpg" to "Zach1055, Wikimedia Commons, CC BY-SA 4.0, kırpıldı ve aydınlatıldı",
        )
    }
}

/**
 * Photos taken at the place itself, loaded at run time from the two municipalities' sites (K-223, K-228): only nature and
 * history, no works and no computer drawings. The first one also stands behind the page's title. A place without a photo of
 * its own is shown from above by a satellite picture that comes with the app (K-229), never by a photo of another place.
 */
internal object PlacePhotos {
    private const val ARCHIVE = "https://fotograf.bursa.com.tr/galeri/2026/05"
    private const val HOUSES = "https://fotograf.bursa.com.tr/galeri"
    /** The news pages of the metropolitan municipality, which name the neighbourhood (K-248). */
    private const val NEWS = "https://www.bursa.bel.tr/storage/medya/haber"
    private const val ROTA = "https://belediye-assets.s3.eu-central-1.amazonaws.com/public/files/places/images"
    private const val SITE = "https://www.kestel.bel.tr/upload"
    /** Three sites, and those named in full below, whose owners have not been asked yet: their permission is needed before any release (K-260). */
    private const val CAMPING = "https://www.kampingturkiye.com/uploads/products"
    private const val HAKIMIYET = "https://www.bursahakimiyet.com.tr/static/2026/06/08"
    private const val VILLAGE_ROAD = "https://kestelonline.com/wp-content/uploads/2026/09/AW793837_02.jpg"
    private const val WHEAT = "https://images.bursadabugun.com/haber/2019/12/09/1219077-bursa-kestel-de-hurdacilar-sanayi-sitesini-istenmiyor-ozel-haber-5dedea6205f51.jpeg"
    private const val FIELDS = "https://www.bursaport.com/static/2024/05/04"
    private const val LAKES = "https://img.turkiyetoday.com/images/2026/8/10/seven-glacial-lakes-on-uludag-preserve-million-year-geology-3225806_photogallery_20260810164028_"
    private const val PROJECTS = "https://kesteledeger.com/storage//images/projects"

    private val castle = PlacePhoto("$ARCHIVE/KESTEL-KALESI-2-1024x675.jpg", "Kestel Kalesi", album = Album.HISTORY)
    private val mosque = PlacePhoto("$ARCHIVE/VANI-MEHMET-1024x683.jpg", "Vani Mehmet Camii", album = Album.HISTORY)
    private val square = PlacePhoto(VANI_SQUARE_PHOTO, "Vani Mehmet Camii’nin meydanı", album = Album.TOWN)

    private val all: Map<String, List<PlacePhoto>> = mapOf(
        "Kestel Merkez" to listOf(castle, mosque, square),
        "Saitabat" to listOf(
            PlacePhoto("$ARCHIVE/SAITABAT-SELALESI-3-1024x683.jpg", "Saitabat Şelalesi"),
            PlacePhoto("$HISTORY/4VCCzc4fgiv7Txj.webp", "Şelalenin aşağısındaki dere"),
        ),
        "Babasultan" to listOf(
            PlacePhoto("$ARCHIVE/Kestel-babasultan_cinar-1024x624.jpg", "Babasultan Çınarı", sight = "Çınar"),
            PlacePhoto(ExternalSites.BABA_SULTAN_MOSQUE_PHOTO, "Baba Sultan Camisi", top = true, sight = "Cami", album = Album.HISTORY),
            PlacePhoto("$ROTA/6aedccda41107.webp", "Geyikli Baba Türbesi", sight = "Türbe", album = Album.HISTORY),
            PlacePhoto("$ARCHIVE/Keles-Geyikli-Baba--1024x683.jpg", "Türbedeki geyik boynuzları", album = Album.HISTORY),
        ),
        "Derekızık" to listOf(
            PlacePhoto("$ARCHIVE/Kureklidere-Selalesi1-1024x768.jpg", "Küreklidere Şelalesi"),
            PlacePhoto("$HISTORY/SIdf2eBe5sjnhen.webp", "Küreklidere"),
            PlacePhoto("$ARCHIVE/Kurekli-Dere-Selalesi--803x1024.jpg", "Şelalenin döküldüğü yer"),
        ),
        "Alaçam" to listOf(
            PlacePhoto("$ARCHIVE/ALACAM-SELALESI-1-1024x683.jpg", "Alaçam Şelalesi"),
            PlacePhoto("$ARCHIVE/ALACAM-SELALESI-2-1024x576.jpg", "Havadan Alaçam Şelalesi"),
            // Told apart by the shape of their shores on OpenStreetMap, as the paper does not name them one by one (K-265).
            PlacePhoto("${LAKES}3.jpg", "Aynalı Göl, Ağustos 2026", sight = "Aynalı Göl"),
            PlacePhoto("${LAKES}1.jpg", "Kara Göl, Ağustos 2026", sight = "Kara Göl"),
            PlacePhoto("${LAKES}8.jpg", "Kilimli Göl, Ağustos 2026", sight = "Kilimli Göl"),
            PlacePhoto("${LAKES}6.jpg", "Buzlu Göl, Ağustos 2026", sight = "Buzlu Göl"),
        ),
        "Aksu" to listOf(
            PlacePhoto("$ROTA/6b000dd4bd2d2.webp", "Köy meydanı ve çınar", sight = "Çınar", album = Album.VILLAGE),
            PlacePhoto("$ARCHIVE/DSC00394-683x1024.jpg", "Meydan çeşmesi", sight = "Çeşmeler", album = Album.HISTORY),
            PlacePhoto("$ARCHIVE/Kestel-Aksu-Kutuphanesi--1024x683.jpg", "Köy kütüphanesinin konağı", album = Album.VILLAGE),
        ),
        "Dudaklı" to listOf(
            PlacePhoto("$ARCHIVE/Kestek-Dudakli-1-1024x683.jpg", "Çınarlı Yol"),
            PlacePhoto("$ARCHIVE/Kestek-Dudakli-4-1024x576.jpg", "Çınarların arasında yürüyüş"),
            PlacePhoto("$ARCHIVE/Kestel-Dudakli-Yol--1024x555.jpg", "Sonbaharda Çınarlı Yol ve bahçeler"),
            PlacePhoto(PLANE_ROAD_PHOTO, "Yazın Çınarlı Yol"),
        ),
        "Gölbaşı" to listOf(
            PlacePhoto("$ARCHIVE/Kestel-Golbasi-Goleti--1024x576.jpg", "Gölbaşı Göleti"),
            PlacePhoto("$ROTA/685ee6605c5a6.webp", "Piknik alanının çınarlı yolu", sight = "Gölbaşı Piknik Alanı"),
        ),
        "Barakfakih" to listOf(PlacePhoto("$HOUSES/BARAKFAKIH-TARIHI-KONAK-6-1024x682.jpg", "Tarihî Konak", album = Album.HISTORY)),
        "Ağlaşan" to listOf(PlacePhoto(ExternalSites.AGLASAN_MOSQUE_PHOTO, "Ağlaşan Camii", album = Album.HISTORY)),
        "Kozluören" to listOf(PlacePhoto("$PROJECTS/vlcsnap-2026-11-26-10h10m39s853pngppu.jpg", "Kozluören Yağlı Güreşleri", sight = "Er Meydanı", album = Album.VILLAGE)),
        "Serme" to listOf(PlacePhoto(VILLAGE_PHOTO, "Serme’nin havadan görünüşü", album = Album.VILLAGE)),
        "Kale" to listOf(castle, PlacePhoto("$ARCHIVE/KESTEL-KALESI-1-1024x606.jpg", "Kale ve çevresi", album = Album.HISTORY), PlacePhoto("$ARCHIVE/KESTEL-KALESI-3-1024x683.jpg", "Kaleye çıkan merdivenler", album = Album.HISTORY)),
        "Vani Mehmet" to listOf(
            mosque, PlacePhoto("$ARCHIVE/VANI-MEHMED-EFENDI-CAMI-VE-TURBESI-2-1024x683.jpg", "Caminin avlusu ve minaresi", album = Album.HISTORY),
            PlacePhoto("$ARCHIVE/VANI-MEHMED-EFENDI-CAMI-VE-TURBESI-3-1024x683.jpg", "Vani Mehmet Efendi Türbesi", album = Album.HISTORY),
            PlacePhoto("$ARCHIVE/VANI-MEHMED-EFENDI-CAMI-VE-TURBESI-6-1024x683.jpg", "Avludaki şadırvan", album = Album.HISTORY),
            square,
        ),
        "Yeni Mahalle" to listOf(
            PlacePhoto("https://kestelonline.com/wp-content/uploads/2021/08/6.png", "Naim Süleymanoğlu Parkı ve Toplu Konutlar", album = Album.TOWN),
        ),
        "Ahmet Vefik Paşa" to listOf(
            PlacePhoto(TOWN_PHOTO, "Meydan Kestel", album = Album.TOWN),
            PlacePhoto(PARK_PHOTO, "Meydandaki ay yıldız", album = Album.TOWN),
        ),
        "Şükraniye" to listOf(
            PlacePhoto("$SITE/slaytlar/FqPhQFKiNI.webp", "Kazancı’da gölet ve karlı Uludağ"),
            PlacePhoto("${BUNDLED_IMAGES}sukraniye.jpg", "Şükraniye, gökyüzünden", sight = ""),
        ),
        "Nüzhetiye" to listOf(
            PlacePhoto("$NEWS/2026/37014-mty5yzm4zw-913f7f.jpg", "Narlıdere ile Nüzhetiye arasındaki vadi, 2026", album = Album.VILLAGE),
            PlacePhoto("${BUNDLED_IMAGES}nuzhetiye.jpg", "Nüzhetiye, gökyüzünden", sight = ""),
        ),
        "Narlıdere" to listOf(
            PlacePhoto("$HAKIMIYET/liml-1780902631-386-x750.png", "Narlıdere Şelalesi’nin çevresindeki dere", sight = "Narlıdere Şelalesi"),
            PlacePhoto("$HAKIMIYET/koy-halki-isyan-etti-bursa-daki-doga-harikasi-icin-yasak-karari-1780902622-836_large.webp", "Derenin açıldığı yer"),
            PlacePhoto("$NEWS/2026/37014-mty5yzm4zw-913f7f.jpg", "Narlıdere ile Nüzhetiye arasındaki vadi, 2026", album = Album.VILLAGE),
        ),
        "Erdoğan" to listOf(
            PlacePhoto("$CAMPING/9793975144.png", "Erdoğan Göleti"),
            PlacePhoto("$CAMPING/6475023885.png", "Göletin kıyısındaki çayır"),
            PlacePhoto("$CAMPING/erdogan-goleti-8718641357.png", "Göletin başka bir köşesi"),
        ),
        // A walk of December 2025 that passed above Orhaniye and Osmaniye.
        "Osmaniye" to listOf(PlacePhoto("https://www.yenidonem.com.tr/static/2025/12/29/4a8aeb19-fc91-4c34-83ad-2bc74ef76d53-1767018482-773-x750.jpeg", "Köyün üstünden geçen rotada karlı Uludağ, Aralık 2025", top = true, sight = "Alaçam-Saitabat Yürüyüşü")),
        "Orhaniye" to listOf(PlacePhoto("https://www.gezginaile.net/wp-content/uploads/2016/05/delicay.jpg", "Köyün yukarısındaki vadide Deliçay Şelalesi", sight = "Deliçay Vadisi")),
        "Şevketiye" to listOf(
            PlacePhoto("https://www.uludak.org/wp-content/uploads/2020/01/4-12.jpg", "Köyden Uludağ’a çıkan yürüyüşte sırt patikası"),
            PlacePhoto("https://www.uludak.org/wp-content/uploads/2020/01/5-12.jpg", "Yürüyüşte yüksek çayırlar ve orman"),
        ),
        "Esentepe" to listOf(PlacePhoto("https://esentepekonutlari.com/images/services/4512967773554-255-cami.png", "Esentepe Konutları ve camisi", album = Album.TOWN)),
        // The article names the four villages whose roads these are, not which one is in the picture; the caption says so.
        "Kayacık" to listOf(PlacePhoto(VILLAGE_ROAD, "Narlıdere, Kayacık, Nüzhetiye ve Gölcük köy yollarından, Eylül 2026", album = Album.VILLAGE)),
        "Gölcük" to listOf(PlacePhoto("https://www.bursahakimiyet.com.tr/static/2026/09/22/bursa-kestel-de-4-mahallenin-yollari-yenilendi-11-5-kilometrelik-calisma-tamamlandi-1790069296-891_large.webp", "Gölcük, Kayacık, Nüzhetiye ve Narlıdere arasındaki vadi, Eylül 2026", album = Album.VILLAGE)),
        "Çataltepe" to listOf(
            PlacePhoto("https://images.bursadabugun.com/haber/2026/09/04/1946884-adi-osmanli-kayitlarinda-cikti-bursa-daki-koyun-bilinmeyen-gecmisi-6a9aaccbd4955.webp", "Bahçelerin arasından Çataltepe", album = Album.VILLAGE),
        ),
        "Gözede" to listOf(PlacePhoto("${BUNDLED_IMAGES}gozede-uludag.jpg", "Gözede’den Uludağ", sight = "Uludağ Manzarası")),
        "Turan" to listOf(PlacePhoto("${BUNDLED_IMAGES}turan-foto.jpg", "Turan sırtlarından göl ve ova", sight = "Göl ve Ova Manzarası")),
        "Sayfiye" to listOf(PlacePhoto("${BUNDLED_IMAGES}sayfiye-foto.jpg", "Sayfiye’de kış", album = Album.VILLAGE)),
        "Lütfiye" to listOf(
            PlacePhoto("https://www.yenidonem.com.tr/static/2025/08/26/tmp-aw524801-01-1756193625-0-1756193631-751_large.webp", "Köyün geçim kaynağı ahududu, Ağustos 2025"),
            PlacePhoto("${BUNDLED_IMAGES}lutfiye-foto.jpg", "Ormanın içinde Lütfiye", album = Album.VILLAGE),
        ),
        "Seymen" to listOf(
            PlacePhoto("https://images.bursadabugun.com/editor/haber/09122019/whatsapp-image-2019-12-06-at-17-14-22-1-5dede9cf1a521.jpeg", "Seymen ile Erdoğan arasındaki çayırlardan karlı Uludağ"),
            PlacePhoto(WHEAT, "Seymen’in buğday tarlaları"),
        ),
        "Soğuksu" to listOf(
            PlacePhoto("$FIELDS/whatsapp-image-2024-04-29-at-20-09-02-1714812779-889-x750.jpeg", "Tarlaların arkasında Soğuksu, 2024", album = Album.VILLAGE),
            PlacePhoto("$FIELDS/whatsapp-image-2024-04-29-at-20-09-01-1-1714812967-65-x750.jpeg", "Soğuksu’nun ekili tarlaları, 2024"),
        ),
        // No photo of these three villages themselves was found; the captions say what the picture shows (K-264).
        "Burhaniye" to listOf(PlacePhoto("${BUNDLED_IMAGES}burhaniye-dere.jpg", "Burhaniye’nin yakınındaki dere, Kasım 2026")),
        "Ümitalan" to listOf(PlacePhoto("https://www.sehirmedya.com/static/2026/03/29/aw671485-11-1774770459-452-x750.jpeg", "Yamaçlarda çiçek açan şeftali bahçeleri, Mart 2026", sight = "Meyve Bahçeleri")),
        "Yağmurlu" to listOf(PlacePhoto(WHEAT, "Komşu köy Seymen’in buğday tarlaları")),
    )

    /** Photos of the town that belong to no single neighbourhood's page. */
    private val town = listOf(
        PlacePhoto(METRO_PHOTO, "Kestel istasyonunda BursaRay", album = Album.TOWN),
    )

    /** The gallery (K-233): every photo taken on the ground, with the place it was taken at. One village after another, so that neighbours differ. */
    val gallery: List<Pair<PlacePhoto, MapPlace?>> by lazy {
        val byPlace = TourismMap.ALL.map { p -> of(p).filter { !it.isFromAbove }.map { it to p as MapPlace? } } + listOf(town.map { it to null })
        (0 until byPlace.maxOf { it.size }).flatMap { i -> byPlace.mapNotNull { it.getOrNull(i) } }.distinctBy { it.first.url }
    }

    /** One photo for each day, the same for everyone. */
    fun ofDay(epochDay: Long): Pair<PlacePhoto, MapPlace?> = gallery[(epochDay.mod(gallery.size.toLong())).toInt()]

    fun of(place: MapPlace): List<PlacePhoto> = all[place.name].orEmpty()

    fun of(place: MapPlace, sight: Sight): PlacePhoto? = of(place).firstOrNull { it.sight == sight.name }
}

private val PATHS by lazy { MapPaths() }

/** The part of the municipality's map around [place], with the place marked. */
@Composable
internal fun PlaceDrawing(place: MapPlace, modifier: Modifier = Modifier) {
    Canvas(modifier.background(Ground).clipToBounds()) {
        val scale = maxOf(size.width / 150f, size.height / 105f)
        val center = Offset(size.width / 2, size.height / 2)
        fun line(width: Float) = Stroke(width.dp.toPx() / scale, cap = StrokeCap.Round, join = StrokeJoin.Round)
        withTransform({
            translate(center.x - place.x * scale, center.y - place.y * scale)
            scale(scale, scale, Offset.Zero)
        }) {
            drawPath(PATHS.town, Town)
            PATHS.roads.forEach { drawPath(it, Road, style = line(2f)) }
            PATHS.lakes.forEach { drawPath(it, Water) }
            PATHS.main.forEach { drawPath(it, Color(0xFFB98412), style = line(4.4f)) }
            PATHS.main.forEach { drawPath(it, MainRoad, style = line(3f)) }
        }
        val r = (size.minDimension * 0.09f).coerceIn(5.dp.toPx(), 10.dp.toPx())
        drawCircle(Color.White, r + 2.dp.toPx(), center)
        drawCircle(Color(0xFFB3261E), r, center)
    }
}

/** The place in a photo of its own; a drawn landscape while the photo loads and when there is none (K-228). */
@Composable
internal fun PlacePicture(place: MapPlace, modifier: Modifier = Modifier, photo: PlacePhoto? = PlacePhotos.of(place).firstOrNull()) {
    var failed by remember(photo) { mutableStateOf(false) }
    Box(modifier.clipToBounds()) {
        PlaceScene(TourismMap.ALL.indexOf(place), lake = MapGuide.sights(place).any { "Gölet" in it.name }, Modifier.matchParentSize())
        if (photo != null && !failed) {
            RemoteImage(
                url = photo.url, description = null, contentScale = ContentScale.Crop, alignment = if (photo.top) Alignment.TopCenter else Alignment.Center,
                onError = { failed = true }, modifier = Modifier.matchParentSize(),
            )
        }
    }
}

/** A row of a list of places, with the place's picture. */
@Composable
internal fun PlaceRow(place: MapPlace, title: String = place.name, photo: PlacePhoto? = PlacePhotos.of(place).firstOrNull(), onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick).heightIn(min = 72.dp).padding(horizontal = 14.dp, vertical = Spacing.s),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        PlacePicture(place, Modifier.size(70.dp, 56.dp).clip(RoundedCornerShape(10.dp)), photo)
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            val told = MapGuide.sights(place).take(3).joinToString(", ") { it.name }
            if (told.isNotEmpty() && title == place.name) Text(told, style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Icon(WebIcons.Chevron, null, tint = KestelWebColors.Teal)
    }
}

/** The name the municipality's list of mukhtars has for a place. */
internal fun mukhtarOf(place: MapPlace, all: List<MukhtarItem>): MukhtarItem? {
    val name = when (place.name) { "Turan" -> "Turanköy"; "Şükraniye" -> "Kazancı"; else -> place.name }
    return all.firstOrNull { it.neighborhood.trim().removeSuffix(" Mahallesi") == name }
}

private enum class PlaceTab { ABOUT, SIGHTS, WAY, MUKHTAR }

/** Everything on one village or neighbourhood, in tabs: what it is, what to see, how to go, whom to call (K-223). */
@Composable
internal fun PlaceScreen(place: MapPlace, mukhtars: WebContentViewModel<List<MukhtarItem>>, modifier: Modifier = Modifier, onPlace: (MapPlace) -> Unit = {}, onMukhtars: () -> Unit = {}, mine: MyPlace? = null, markets: WebContentViewModel<List<Market>>? = null, areas: WebContentViewModel<List<OpenArea>>? = null, onMarkets: () -> Unit = {}, onAreas: () -> Unit = {}, visited: Visited? = null, onTransport: () -> Unit = {}) {
    val guide = MapGuide.of(place)
    val photos = PlacePhotos.of(place)
    val actions = LocalWebActions.current
    val uri = LocalUriHandler.current
    val sights = remember(place) { MapGuide.sights(place) }
    val tabs = PlaceTab.entries.filter { it != PlaceTab.SIGHTS || sights.isNotEmpty() }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val state by mukhtars.state.collectAsStateWithLifecycle()
    val marketsHere = markets?.state?.collectAsStateWithLifecycle()?.value?.content.orEmpty().filter { it.address.startsWith(place.name) }
    val areasHere = areas?.state?.collectAsStateWithLifecycle()?.value?.content.orEmpty().filter { it.district == place.name }
    val weekdays = stringArrayResource(Res.array.web_weekdays)
    fun go(address: String) { runCatching { uri.openUri(ExternalLinks.directionsTo(address)) } }
    LazyColumn(modifier.fillMaxSize(), state = rememberScreenListState(), contentPadding = PaddingValues(bottom = Spacing.xl), verticalArrangement = Arrangement.spacedBy(Spacing.m)) {
        item(key = "header") {
            CompositionLocalProvider(LocalSiteBanner provides Banner(null, tall = true, picture = { PlacePicture(place, it) })) { PageHeader(place.name) }
        }
        item(key = "tabs") {
            WebTabs(tabs.map {
                stringResource(when (it) {
                    PlaceTab.ABOUT -> Res.string.web_place_about
                    PlaceTab.SIGHTS -> Res.string.web_place_sights
                    PlaceTab.WAY -> Res.string.web_place_way
                    PlaceTab.MUKHTAR -> Res.string.web_place_mukhtar
                })
            }, tab) { tab = it }
        }
        when (tabs[tab]) {
            PlaceTab.ABOUT -> {
                if (mine != null && place in MyPlace.CHOICES) padded("mine") {
                    val chosen by mine.place.collectAsStateWithLifecycle()
                    if (chosen == place) Chip(stringResource(Res.string.web_my_place_is), icon = WebIcons.Check)
                    else NavyButton(stringResource(Res.string.web_my_place_set), onClick = { mine.set(place) }, icon = WebIcons.Home, container = KestelWebColors.Teal)
                }
                if (visited != null && place in MyPlace.CHOICES) padded("visited") {
                    val seen = place.name in visited.names.collectAsStateWithLifecycle().value
                    NavyButton(stringResource(if (seen) Res.string.web_visited_yes else Res.string.web_visited_add), onClick = { visited.toggle(place) }, icon = if (seen) WebIcons.Check else WebIcons.Add, container = if (seen) Color(0xFF12873A) else KestelWebColors.Navy)
                }
                padded("about") {
                    WebCard(onClick = null) {
                        Text(guide?.about.orEmpty(), style = MaterialTheme.typography.bodyLarge)
                    }
                }
                if (CityMap.hoods.any { it.name == place.name }) padded("map") { MapButton(MapLink.hood(place.name)) }
                // What is there every day: the street market and where to gather after an earthquake (K-231).
                if (marketsHere.isNotEmpty()) padded("markets") {
                    RowGroup(marketsHere) { m -> MenuRow(m.name + " · " + weekdays.getOrElse(m.day - 1) { "" }, WebIcons.Market, external = false, onClick = onMarkets) }
                }
                if (areasHere.isNotEmpty()) {
                    padded("areasTitle") { SectionTitle(stringResource(Res.string.web_place_areas)) }
                    padded("areas") {
                        RowGroup(areasHere.take(AREAS)) { a ->
                            MenuRow(a.name, WebIcons.Map, external = false, onClick = { actions.map(MapLink.point(a.lat, a.lng, a.name)) })
                        }
                    }
                    padded("areasAll") { NavyButton(stringResource(Res.string.web_place_areas_all), onClick = onAreas, icon = WebIcons.Assembly) }
                }
                if (photos.isNotEmpty()) {
                    padded("photosTitle") { SectionTitle(stringResource(Res.string.web_place_photos)) }
                    padded("photo0") { PhotoCard(photos, 0, Modifier.fillMaxWidth(), 1.6f) }
                    photos.indices.drop(1).chunked(2).forEach { row ->
                        padded("photo${row.first()}") {
                            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) { row.forEach { PhotoCard(photos, it, Modifier.weight(1f), if (row.size == 1) 1.6f else 1.1f) } }
                        }
                    }
                }
                if (place.links.isNotEmpty()) padded("links") {
                    Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        place.links.forEach { l -> NavyButton(l.title, onClick = { actions.open(l.url, l.title, null) }, icon = WebIcons.Guide) }
                    }
                }
            }
            PlaceTab.SIGHTS -> sights.forEachIndexed { i, s ->
                padded("sight$i") { SightCard(place, s, onDirections = { go(CityMap.pointOf(place, s) ?: "${s.name}, ${place.address()}") }) }
            }
            PlaceTab.WAY -> {
                guide?.let { padded("way") { WayBox(it.way) } }
                val lines = BusLines.of(place)
                if (lines.isNotEmpty()) padded("bus") {
                    WebCard(onClick = onTransport) {
                        Column(verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
                            Text(stringResource(Res.string.web_transport_here), style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                            LineBadges(lines)
                            Text(stringResource(Res.string.web_transport_more), style = MaterialTheme.typography.bodySmall, color = KestelWebColors.Teal)
                        }
                    }
                }
                padded("go") { NavyButton(stringResource(Res.string.web_directions), onClick = { go(place.address()) }, icon = WebIcons.Directions, container = Way) }
                if (place in TourismMap.PLACES) padded("map") {
                    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
                        PlaceDrawing(place, Modifier.fillMaxWidth().aspectRatio(1.5f))
                        Text(stringResource(Res.string.web_place_on_map), style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560), modifier = Modifier.padding(Spacing.m))
                    }
                }
            }
            PlaceTab.MUKHTAR -> {
                val mukhtar = state.content?.let { mukhtarOf(place, it) }
                when {
                    mukhtar != null -> padded("mukhtar") { MukhtarCard(mukhtar) }
                    state.content == null && state.isLoading -> item(key = "wait") { SkeletonCard(Modifier.pageSide()) }
                    else -> padded("none") {
                        WebCard(onClick = null) { Text(stringResource(if (place.name == "Kestel Merkez") Res.string.web_place_town_mukhtar else Res.string.web_place_no_mukhtar), style = MaterialTheme.typography.bodyLarge) }
                    }
                }
                padded("all") { NavyButton(stringResource(Res.string.web_place_all_mukhtars), onClick = onMukhtars, icon = WebIcons.Person) }
            }
        }
        val near = if (place in TourismMap.HOODS) TourismMap.HOODS - place
        else TourismMap.PLACES.filter { it != place }.sortedBy { (Offset(it.x, it.y) - Offset(place.x, place.y)).getDistanceSquared() }.take(4)
        padded("nearTitle") { SectionTitle(stringResource(if (place in TourismMap.HOODS) Res.string.web_map_hoods else Res.string.web_place_near)) }
        padded("near") { RowGroup(near, inset = 98.dp) { p -> PlaceRow(p, onClick = { onPlace(p) }) } }
    }
}

@Composable
private fun PhotoCard(photos: List<PlacePhoto>, index: Int, modifier: Modifier, ratio: Float) {
    val p = photos[index]
    WebCard(onClick = null, modifier = modifier, padding = PaddingValues(0.dp)) {
        EnlargeableImage(photos.map { it.url }, index, Modifier.cardPhoto(ratio)) {
            NewsPhoto(p.url, Modifier.fillMaxSize(), alignment = if (p.top) Alignment.TopCenter else Alignment.Center)
        }
        Column(Modifier.padding(Spacing.m)) {
            Text(p.shows, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
            PhotoCredit(p)
        }
    }
}

@Composable
private fun PhotoCredit(photo: PlacePhoto) {
    photo.credit?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = Color(0xFF5F6B76)) }
}

private const val AREAS = 5

/** A sight with its photo, if there is one that shows it, what it is and how to reach it. */
@Composable
private fun SightCard(place: MapPlace, sight: Sight, onDirections: () -> Unit) {
    val guide = MapGuide.of(place, sight)
    val photo = PlacePhotos.of(place, sight)
    WebCard(onClick = null, padding = PaddingValues(0.dp)) {
        if (photo != null) NewsPhoto(photo.url, Modifier.cardPhoto(1.9f), alignment = if (photo.top) Alignment.TopCenter else Alignment.Center)
        Column(Modifier.padding(Spacing.l), verticalArrangement = Arrangement.spacedBy(Spacing.s)) {
            Text(sight.name, style = MaterialTheme.typography.titleMedium, color = KestelWebColors.Navy)
            Text(stringResource(sight.kind.label), style = MaterialTheme.typography.bodySmall, color = sight.kind.color)
            Text(guide?.about.orEmpty(), style = MaterialTheme.typography.bodyMedium)
            guide?.way?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Way) }
            NavyButton(stringResource(Res.string.web_map_go_sight), onClick = onDirections, icon = WebIcons.Directions, container = Way)
            photo?.let { PhotoCredit(it) }
        }
    }
}

/** The sight on the card and its place; the photo is the place's own of it. */
private val HIGHLIGHTS by lazy {
    listOf("Saitabat" to "Saitabat Şelalesi", "Dudaklı" to "Çınarlı Yol", "Gölbaşı" to "Gölbaşı Göleti", "Derekızık" to "Küreklidere Şelalesi", "Aksu" to "Çınar", "Babasultan" to "Çınar", "Narlıdere" to "Narlıdere Şelalesi", "Erdoğan" to "Erdoğan Göleti",
        "Alaçam" to "Kara Göl", "Alaçam" to "Aynalı Göl", "Alaçam" to "Kilimli Göl", "Alaçam" to "Buzlu Göl")
    .map { (name, sight) ->
        val place = TourismMap.PLACES.first { it.name == name }
        Triple(place, if (sight == "Çınar") "$name Çınarı" else sight, PlacePhotos.of(place).first { it.sight == sight })
    }
}

/** The best known sights in photos, all in sight at once within the page; each opens the page of its village (K-225). */
@Composable
internal fun ExploreGrid(onOpen: (MapPlace) -> Unit) {
    val window = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.width.toDp() }
    TileGrid(HIGHLIGHTS, wide = if (window > 600.dp) 3 else 2) { (place, title, photo), m ->
        WebCard(onClick = { onOpen(place) }, modifier = m, padding = PaddingValues(0.dp)) {
            NewsPhoto(photo.url, Modifier.cardPhoto(1.45f))
            Column(Modifier.padding(horizontal = Spacing.m, vertical = Spacing.s)) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = KestelWebColors.Navy)
                Text(place.name, style = MaterialTheme.typography.bodySmall, color = Color(0xFF4A5560))
            }
        }
    }
}
