package app.kestelim.web.ui

import app.kestelim.core.time.KestelTime
import app.kestelim.web.source.DutyPharmacy
import app.kestelim.web.source.CityMap
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.ImportantDays
import app.kestelim.web.source.KestelWebContent
import app.kestelim.web.source.MapGuide
import app.kestelim.web.source.MapPlace
import app.kestelim.web.source.Market
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.PrayerTimes
import app.kestelim.web.source.Sky
import app.kestelim.web.source.SpotKind
import app.kestelim.web.source.TourismMap
import app.kestelim.web.source.Weather
import kotlin.math.roundToInt
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.plus

/**
 * How a question is understood (K-271): no network, no language model. A list of stems is written "word word|a phrase|another phrase":
 * a word of the question that begins with a stem counts 2, a phrase that stands in it 3, a weak stem 1. Letters are folded, so
 * "nikah" also finds "Nikâhımız".
 */
internal class AskWords(question: String) {
    private val text = SearchText.fold(question).map { if (it.isLetterOrDigit()) it else ' ' }.joinToString("").split(' ').filter { it.isNotEmpty() }.joinToString(" ")
    val words: List<String> = text.split(' ').filter { it.isNotEmpty() }
    private val padded = " $text"

    fun has(list: String): Boolean = score(list) > 0

    fun score(strong: String, weak: String = ""): Int {
        val phrases = strong.split('|')
        return count(phrases.first()) * 2 + phrases.drop(1).count { " $it" in padded } * 3 + count(weak)
    }

    private fun count(stems: String) = stems.split(' ').count { s -> s.isNotEmpty() && words.any { it.startsWith(s) || soft(s)?.let(it::startsWith) == true } }

    /** "bebek" becomes "bebeğim", "kitap" "kitabı". */
    private fun soft(stem: String): String? = if (stem.length < 4) null else when (stem.last()) { 'k' -> stem.dropLast(1) + 'g'; 'p' -> stem.dropLast(1) + 'b'; else -> null }

    /** The neighbourhood the question names; the longest name wins, so that "Yeni Mahalle" is not only "Yeni". */
    fun place(): MapPlace? = TourismMap.ALL.filter { p -> names(p).any { " $it" in padded } }.maxByOrNull { it.name.length }

    /** The question without the name of [place] and its ending. */
    fun without(place: MapPlace): AskWords {
        val name = names(place).filter { " $it" in padded }.maxByOrNull { it.length } ?: return this
        val from = padded.indexOf(" $name")
        return AskWords(padded.take(from) + " " + padded.drop(from + 1 + name.length).dropWhile { it != ' ' })
    }

    private fun names(p: MapPlace): List<String> {
        val name = SearchText.fold(p.name)
        return listOf(name, name.replace(" ", ""), name.removeSuffix("koy").takeIf { it != name && it.length > 4 }.orEmpty()).filter { it.isNotEmpty() }
    }

    val telling: List<String> get() = words.filter { it.length > 2 && it !in IDLE }

    /** Whether every word of [name] stands in the question; a name of one word is too little to go by. */
    fun holds(name: String, short: Boolean = false): Boolean {
        val its = SearchText.fold(name).split(' ', '(', ')', '’', '-').filter { it.length > 3 || it == "gol" }
        return its.size > (if (short) 0 else 1) && its.all { n -> words.any { near(it, n) } }
    }

    /** How well [entry] fits: the question's telling words that it holds, with whatever ending. */
    fun fit(entry: String): Int {
        val its = SearchText.fold(entry).split(' ', ',', '’', '\'', '·', '/').filter { it.length > 2 }
        return telling.count { w -> its.any { near(w, it) } }
    }

    private fun near(a: String, b: String): Boolean {
        val same = a.zip(b).takeWhile { (x, y) -> x == y }.size
        val short = minOf(a.length, b.length)
        return same == short && short >= 3 && (short >= 4 || a.length - b.length in 0..4) || same >= 4 && same >= short - 1
    }

    private companion object {
        /** Words that say nothing about the subject. */
        val IDLE = setOf(
            "ben", "bir", "ama", "icin", "nasil", "nerede", "nereye", "nereden", "hangi", "kim", "kimin", "kac", "var", "yok", "mi", "mu", "ile", "bana", "beni", "neler", "nedir", "neden",
            "lazim", "gerek", "gerekli", "gerekiyor", "istiyorum", "istiyoruz", "yapmam", "yapilir", "yapabilirim", "yapacagim", "olur", "olarak", "kestel", "kestelde", "kestelin", "belediye",
            "belediyesi", "mudurlugu", "mudurluk", "belediyenin", "belediyeye", "zaman", "bugun", "yarin", "simdi", "lutfen", "hakkinda", "bilgi", "misin", "musunuz", "eder", "ediyorum", "sey", "daha", "cok", "acaba",
        )
    }
}

/** [sure] false: the app does not know, says so and offers the menu's nearest entries instead. */
internal class AskAnswer(
    val text: String, val links: List<GuideLink> = emptyList(), val topic: LifeTopic? = null, val sure: Boolean = true, val entry: AskEntry? = null,
) {
    val title: String? get() = topic?.title ?: entry?.title
    val papers: List<String> get() = topic?.papers ?: entry?.papers ?: emptyList()
}

/** Answers a question from what the app already shows. The question itself is sent nowhere. */
internal class Asker(
    private val clock: Clock,
    private val duty: suspend () -> DutyList?, private val weather: suspend () -> Weather?, private val prayers: suspend () -> PrayerTimes?,
    private val markets: suspend () -> List<Market>?, private val heads: suspend () -> List<MukhtarItem>?, private val numbers: suspend () -> List<PhoneEntry>?,
    private val ahead: suspend () -> List<DutyPharmacy>? = { null },
) {
    constructor(content: KestelWebContent, clock: Clock) : this(
        clock, { content.dutyPharmacies().value }, { content.weather().value }, { content.prayerTimes().value },
        { content.markets().value }, { content.mukhtars().value }, { content.phoneDirectory().value },
        { content.dutyAhead().value },
    )

    private class Intent(val strong: String, val weak: String = "", val answer: suspend (AskWords) -> AskAnswer?) {
        /** In the book a side word alone does not make the subject: with that many entries it would hit something nearly always. */
        fun fit(w: AskWords): Int = w.score(strong).let { s -> w.score("", weak).let { side -> if (s > 0 || side >= 3) s + side else 0 } }
    }

    private fun simple(strong: String, weak: String, text: String, vararg links: GuideLink) = Intent(strong, weak) { AskAnswer(text, links.toList()) }

    private val intents: List<Intent> = listOf(
        simple("iban havale eft|banka hesap", "banka hesap", "Belediyenin banka hesap numaraları burada; numarayı dokunup kopyalayabilirsiniz.", GuideLink("Banka hesapları", ExternalSites.BANK_ACCOUNTS)),
        Intent("eczane nobetci|ilac al|ilac lazim|ilac nere") { w -> if (w.has("zabita noter")) null else dutyDay(w)?.let { pharmacyOn(it) } ?: pharmacy() },
        simple("|su fatura|su borc|buski", "", "Su faturasına BUSKİ bakar; borcunuzu e-Devlet’teki BUSKİ sayfasından görebilirsiniz.", GuideLink("BUSKİ, e-Devlet’te", "https://www.turkiye.gov.tr/bursa-su-ve-kanalizasyon-idaresi-genel-mudurlugu"), GuideLink("Su arıza: 185", "tel:185")),
        simple("|elektrik fatura|gaz fatura|dogalgaz fatura|dogalgaz abone|elektrik abone|gaz abone|kombi", "", "Elektrik ve doğal gazın aboneliğine ve faturasına kendi şirketleri bakar, belediye bakmaz. Numarası faturanızın üzerindedir. Arıza için elektrikte 186, gazda 187 aranır.", GuideLink("Acil ve arıza hatları", Routes.EMERGENCY)),
        simple("|nufusu|nufus kac|kac kisi yas", "", "Kestel’in nüfusu ve öteki bilgileri belediyenin tanıtım sayfasında.", GuideLink("Kestel hakkında", ExternalSites.ABOUT)),
        simple("pasaport ehliyet|nufus mudur|nufus kayit|nufus cuzdan|nufus ornek|kimlik cikar|kimlik yenile|kimlik kart|kimligimi|yeni kimlik", "kimlik", "Kimlik, pasaport ve ehliyet işlemleri belediyede değil, nüfus müdürlüğündedir. Randevu Alo 199’dan alınır.", GuideLink("Alo Nüfus: 199", "tel:199")),
        simple("polis jandarma itfaiye|acil hat|acil numara", "", "Polis, jandarma, itfaiye ve ambulans için tek numara 112’dir.", GuideLink("Acil: 112", "tel:112"), GuideLink("Bütün acil hatlar", Routes.EMERGENCY)),
        simple("|e devlet|edevlet", "", "Kestel Belediyesi’nin e-Devlet’teki hizmetleri burada.", GuideLink("Kestel Belediyesi e-Devlet’te", "https://www.turkiye.gov.tr/kestel-belediyesi")),
        simple("|uygulama kim|uygulamayi kim|bu uygulama|uygulama hakk", "", "Kestelim, bağımsız bir hemşehri uygulamasıdır; belediyenin resmî uygulaması değildir. Bilgilerin nereden geldiği burada yazar.", GuideLink("Uygulama hakkında", Routes.ABOUT)),
        Intent("tatil bayram kandil ramazan arife kurban yilbasi berat mirac kadir regaib mevlid asure") { w -> holiday(w) },
        Intent("hava sicaklik derece firtina ruzgar semsiye|kar yag|sel uyari|meteoroloji|hava uyari", "yagmur soguk sicak") { w -> forecast(w) },
        Intent("namaz ezan imsak iftar sahur imsakiye", "ogle ikindi aksam yatsi vakit") { w -> prayer(w) },
        Intent("pazari pazarlar pazarda pazarin|semt pazar|pazar kur|pazar nere|pazar yer|pazar var|hangi pazar|pazar alan", "pazar") { w -> bazaar(w) },
        Intent("muhtar") { w -> mukhtar(w) },
        simple("|atik topla|evsel atik|cop ne zaman|copler ne zaman|cop saat|cop toplama|cop kacta|cop gun", "cop", "Evsel çöpün toplama günü ve saati mahalleye göre değişir; belediyenin yayımladığı bir liste yok. Sokağınızı söylerseniz çağrı merkezi saatini söyler. Çöpü o saate yakın çıkarın; büyük eşya ve moloz için ayrıca haber verin.", CENTRE, GuideLink("Çöp sorunu bildir", Routes.REQUEST)),
        simple("borc|vergi odem|vergi oden|vergisi odem|vergisi oden|vergisini ode|vergimi ode|emlak vergisi|cop vergisi|cevre temizlik|ode yap|online ode", "vergi ode", "Borcunuzu e-Belediye sayfasında veya e-Devlet’te görebilirsiniz.\n• Kartla: e-Belediye sayfasından.\n• Havaleyle: belediyenin banka hesabına; açıklamaya adınızı ve neyi ödediğinizi yazın.\nSu borcu belediyede değil, BUSKİ’dedir.", GuideLink("Borç öde", PAY), GuideLink("e-Devlet’te borcum", "https://www.turkiye.gov.tr/kestel-belediyesi"), GuideLink("Banka hesapları", ExternalSites.BANK_ACCOUNTS)),
        simple("kutuphane kitap|ders calis|masa ayir|calisma yer|calisacak yer|calisma masa", "okumak masa odunc sinav", "Kütüphane her gün 08.00–00.00 arasında açıktır; ilk saatte temizlik yapılır. Burada kitap arayabilir, doluluğa bakabilir ve çalışma masası ayırtabilirsiniz.", GuideLink("Kütüphane", Routes.LIBRARY)),
        simple("salon rezervasyon|dugun salon|salon kira|salon tahsis|nikah salon|salon bos", "dugun", "Belediyenin salonlarının boş günleri takvimde. Tahsis için belediyenin formu doldurulur.", GuideLink("Salon takvimi", Routes.HALLS), GuideLink("Salon tahsis formu", ExternalSites.HALL)),
        simple("spor tenis fitness havuz pilates yuzme basketbol voleybol futbol zumba|hali saha|spor salon", "kort", "Spor merkezleri, branşlar ve üyelik bilgileri burada.", GuideLink("Spor merkezleri", Routes.SPORTS), GuideLink("Randevu ve rezervasyon", Routes.BOOKINGS)),
        simple("randevu", "rezervasyon", "Alınabilecek bütün randevular tek ekranda.", GuideLink("Randevu ve rezervasyon", Routes.BOOKINGS)),
        simple("kurs kagem atolye dikis ingilizce akademi", "egitim ogrenmek", "Ücretsiz kurslar ve KAGEM bilgileri burada.", GuideLink("Kurslar", Routes.COURSES)),
        simple("etkinli konser tiyatro sinema festival senlik|etkinli|yilbasi etkinli", "", "Yaklaşan etkinlikler burada.", GuideLink("Etkinlikler", Routes.EVENTS)),
        simple("otobus minibus metro bursaray durak ulasim bursakart otopark dolmus|toplu tasima|park yer|araba park|arac park|arabami park", "sefer", "Hatlar, duraklar ve otoparklar ulaşım ekranında.", GuideLink("Ulaşım", Routes.TRANSPORT)),
        simple("|otobus kart|ogrenci kart|ogrenci abonman|ogrenci otobus|abonman", "", "Lise ve üniversite öğrencileri için otobüs kartı başvurusu belediyenin formuyla yapılır.", GuideLink("Öğrenci otobüs kartı", ExternalSites.BUS_PASS)),
        simple("yardimci|baskan yardim", "", "Başkan yardımcıları belediyenin sayfasında.", GuideLink("Başkan yardımcıları", "${ExternalSites.SITE}/baskanyardimcilari")),
        simple("baskan|baskan kim|belediye baskan", "", "Kestel Belediye Başkanı Ferhat Erol. Özgeçmişine bakabilir veya mesaj gönderebilirsiniz.", GuideLink("Başkan", Routes.MAYOR), GuideLink("Başkana mesaj", ExternalSites.MAYOR_MESSAGE)),
        simple("meclis encumen|meclis karar", "", "Meclis üyeleri ve kararları burada.", GuideLink("Meclis kararları", "${ExternalSites.SITE}/mecliskararlari"), GuideLink("Meclis üyeleri", "${ExternalSites.SITE}/meclisuyeleri")),
        Intent("mudurlu birim|mudurluk", "mudur") { w -> phone(w) ?: AskAnswer("Bütün müdürlükler ve görevleri burada.", listOf(GuideLink("Müdürlükler", Routes.DIRECTORATES), CENTRE)) },
        simple("haber duyuru", "guncel", "Belediyenin son haberleri ve duyuruları.", GuideLink("Haberler", Routes.news(NewsTab.NEWS)), GuideLink("Duyurular", Routes.news(NewsTab.ANNOUNCEMENTS))),
        simple("ihale", "", "Açık ihaleler ve şartları burada. Katılmak için ilanda yazan teminatı ve belgeleri hazırlayıp son günden önce belediyeye verin; şartname ilanda adı geçen müdürlükte görülür.", GuideLink("İhaleler", Routes.news(NewsTab.TENDERS))),
        simple("proje|ne yapiliyor", "yatirim", "Belediyenin projeleri burada.", GuideLink("Projeler", Routes.PROJECTS)),
        Intent("okul ilkokul ortaokul lise liseler anaokul", "") { w -> near(w, SpotKind.SCHOOL, "okul") },
        Intent("cami mescit", "ibadet") { w -> near(w, SpotKind.WORSHIP, "cami") },
        Intent("hastane doktor muayene|saglik oca|saglik evi|saglik merkez|aile hekim|aile sagligi", "saglik") { w -> near(w, SpotKind.HEALTH, "sağlık yeri") },
        simple("gezi gezil gezme gezecek selale golet gol piknik tarihi manzara turizm kale|nere gid|nereye gid|gorulecek yer|hafta sonu ne|hafta sonu gez|kamp yap|kamp alan|mangal|muze", "yuruyus", "Kestel’in şelaleleri, gölleri ve tarihî yerleri haritada; hazır gezi rotaları da var.", GuideLink("Gezi rotaları", Routes.TOURS), GuideLink("Gezilecek yerler", Routes.cityMap(MapLink.kind(SpotKind.TRIP)))),
        simple("sehit sehitler", "", "Kestel’in şehitlerinin adları burada.", GuideLink("Şehitlerimiz", Routes.MARTYRS)),
        simple("|deprem oldu|deprem mi|son deprem|sallandi", "", "Çevredeki son sarsıntılar burada. Yaralı veya yangın varsa 112’yi arayın.", GuideLink("Son depremler", Routes.QUAKES), GuideLink("Toplanma alanları", Routes.cityMap(MapLink.kind(SpotKind.ASSEMBLY)))),
        Intent("|calisma saat|mesai|kacta kapan|kacta acil|kaca kadar|belediye acik|belediye bugun acik|belediye cumartesi|belediye pazar gunu|belediye hafta sonu|acilis saat|kapanis saat", "saat acik kapali") { w -> if (w.has("eczane kutuphane pazari")) null else hours() },
        Intent("whatsapp|belediyenin telefon|belediye telefon|belediyenin numara|belediye nerede|belediyenin adres|cagri merkez", "telefon numara iletisim mail adres saat") { w ->
            phone(w) ?: AskAnswer("Belediye: Kale Mah. Cuma Cad. No:1, Kestel. Çağrı merkezi ${KestelContact.PHONE}. Hafta içi 08.00–12.00 ve 13.00–17.00 arasında açıktır.", listOf(CENTRE, GuideLink("Telefon rehberi", Routes.PHONES)))
        },
    )

    suspend fun answer(question: String): AskAnswer {
        val whole = AskWords(question)
        if (whole.words.isEmpty()) return AskAnswer("Sorunuzu yazın; örneğin “Nikâh için ne lazım?”")
        danger(whole)?.let { return it }
        // "Yağmurlu" is a neighbourhood and no weather, "Gölcük" no lake: the name does not count as a subject. "Kale" is both.
        val place = whole.place()
        val w = if (place == null || place.name == "Kale") whole else whole.without(place)
        (sight(whole) ?: spot(whole))?.let { return it }
        val topic = LifeGuide.ALL.map { it to w.score(it.strong, it.weak) }.maxBy { it.second }
        // The best that has something to say; of equals the one that stands first.
        val ranked = (intents.map { it to w.score(it.strong, it.weak) } + BOOK.map { it to it.fit(w) }).filter { it.second > 0 }.sortedByDescending { it.second }
        for ((intent, score) in ranked) {
            if (score < topic.second) break
            intent.answer(whole)?.let { return it }
        }
        if (topic.second > 0) return about(topic.first)
        phone(w, all = true)?.let { return it }
        place?.let { return of(it) }
        if (w.has("merhaba selam gunaydin iyi|iyi gunler|iyi aksam")) return AskAnswer("Merhaba! Size nasıl yardımcı olabilirim? Dükkân açmak, vergi, inşaat, nikâh, sosyal yardım, çöp, ulaşım gibi belediyeyle ilgili her konuda sorabilirsiniz.")
        if (w.has("tesekkur sagol eyvallah|sag ol")) return AskAnswer("Rica ederim. Başka bir sorunuz olursa buradayım.")
        if (w.has("|nasilsin|naber|ne haber")) return AskAnswer("Teşekkür ederim, iyiyim. Belediyeyle ilgili ne öğrenmek istersiniz?")
        if (w.has("robot|ne yapabilirsin|ne ise yarar|neler biliyor|sen kim|kimsin|yapay zek|sen nesin")) return AskAnswer("Ben uygulamanın soru kutusuyum. Yapay zekâ değilim: yalnızca uygulamadaki bilgilerden yanıt verir, bilmediğimi de söylerim.")
        return AskAnswer("Bunun yanıtını bilmiyorum; yanlış bilgi vermek istemem. Çağrı merkezi yardımcı olur. Başka kelimelerle de sorabilir veya konulara bakabilirsiniz.", listOf(CENTRE, GuideLink("Bütün rehber", Routes.LIFE)), sure = false)
    }

    /** Life first: nothing else is read out when somebody may be in danger. */
    private fun danger(w: AskWords): AskAnswer? {
        if (w.has("|gaz koku|gaz kac")) return AskAnswer("Ateş yakmayın, elektrik düğmelerine dokunmayın. Pencereyi açıp dışarı çıkın ve 187’yi arayın.", listOf(GuideLink("Doğal gaz acil: 187", "tel:187"), GuideLink("Acil: 112", "tel:112")))
        if (w.has("|kopek isir|kopegi isir|kedi isir|kedi tirmal|isirdi|isirildim")) return AskAnswer("Yarayı hemen bol su ve sabunla yıkayın ve beklemeden en yakın sağlık kuruluşuna gidin; kuduz aşısı gerekebilir. Ağır yaralanmada 112’yi arayın.", listOf(GuideLink("Acil: 112", "tel:112"), GuideLink("Sağlık yerleri", Routes.cityMap(MapLink.kind(SpotKind.HEALTH)))))
        val urgent = "yangin imdat bayildi zehirlen bogul|kalp krizi|nefes al|kaza yap|kaza oldu|trafik kaza|acil yardim|kavga var|kavga ediyor|silah ses|hirsiz|sel geliyor|ambulans cagir|ambulans lazim|yaralandi|yarali var|intihar"
        if (w.has(urgent) && !w.has("hayvan kopek kedi kopeg")) return AskAnswer("Acil bir durum varsa hemen 112’yi arayın: ambulans, itfaiye, polis ve jandarma aynı numarada.", listOf(GuideLink("Acil: 112", "tel:112"), GuideLink("Bütün acil hatlar", Routes.EMERGENCY)))
        return null
    }

    private fun about(t: LifeTopic) = AskAnswer(
        t.steps.withIndex().joinToString("\n\n") { (i, s) -> "${i + 1}. ${s.title.trimEnd('?')}\n${s.text}" }, topic = t,
        links = listOf(GuideLink("Adım adım takip et", t.route)) + t.steps.mapNotNull { it.link }.distinctBy { it.to }.take(2),
    )

    /** A place on the map that is no sight of a neighbourhood's page: a school or a museum by its whole name. */
    private fun spot(w: AskWords): AskAnswer? = CityMap.spots.filter { w.holds(it.name) }.maxByOrNull { it.name.length }?.let { s ->
        AskAnswer(listOfNotNull(s.name, s.where?.takeIf { it !in s.name }).joinToString(", ") + ".", listOfNotNull(GuideLink("Haritada göster", Routes.cityMap(MapLink.point(s.lat, s.lng, s.name))), s.page?.let { GuideLink("${it.name} sayfası", Routes.place(it)) }))
    }

    /** A sight asked for by its whole name ("Saitabat Şelalesi", "Aynalı Göl") or with its neighbourhood ("Aksu hamamı"). Mosques are looked for on the map. */
    private fun sight(w: AskWords): AskAnswer? {
        val at = w.place()
        val rest = at?.let(w::without)
        val (place, s) = SIGHTS.filter { (_, s) -> w.holds(s.name) }.maxByOrNull { (_, s) -> s.name.length }
            ?: SIGHTS.firstOrNull { (p, s) -> p == at && s.name != "Cami" && rest?.holds(s.name, short = true) == true } ?: return null
        val told = MapGuide.of(place, s)?.about ?: return null
        val spot = CityMap.pointOf(place, s)?.split(',')?.let { (lat, lng) -> GuideLink("Haritada göster", Routes.cityMap(MapLink.point(lat.toDouble(), lng.toDouble(), s.name))) }
        return AskAnswer("${s.name}, ${place.name}. $told", listOfNotNull(GuideLink("Resimler ve yol tarifi", Routes.place(place)), spot))
    }

    private fun holiday(w: AskWords): AskAnswer {
        val screen = GuideLink("Önemli günler", Routes.DAYS)
        val today = KestelTime.date(clock.now())
        val asked = HOLIDAYS.firstOrNull { (words, _) -> w.has(words) } ?: return AskAnswer("Resmî tatiller, dinî günler ve vergi tarihleri takvimde.", listOf(screen))
        val day = ImportantDays.coming(today).firstOrNull { it.name.key == asked.second.first } ?: return AskAnswer("Tarih takvimde.", listOf(screen))
        val dates = KestelTime.ddmmyyyy(day.from) + if (day.to != day.from) " – ${KestelTime.ddmmyyyy(day.to)}" else ""
        return AskAnswer("${asked.second.second}: $dates.", listOf(screen))
    }

    /** The coming day that a question about the duty names; null: it asks about now. */
    private fun dutyDay(w: AskWords): LocalDate? {
        val today = KestelTime.date(clock.now())
        fun inDays(n: Int) = today.plus(n, DateTimeUnit.DAY)
        if (w.has("|yarindan sonra|obur gun|ertesi gun")) return inDays(2)
        if (w.has("yarin")) return inDays(1)
        val day = DUTY_DAYS.firstOrNull { (words, _) -> w.has(words) }?.second ?: return null
        return inDays((day - today.dayOfWeek.isoDayNumber + 7) % 7).takeIf { it != today }
    }

    private suspend fun pharmacyOn(date: LocalDate): AskAnswer {
        val screen = GuideLink("Nöbetçi eczaneler", Routes.PHARMACIES)
        val day = "${KestelTime.ddmmyyyy(date)} ${DAYS[date.dayOfWeek.isoDayNumber - 1]}"
        val told = (ahead().orEmpty() + duty()?.pharmacies.orEmpty())
            .filter { p -> p.startMs?.let { KestelTime.date(Instant.fromEpochMilliseconds(it)) } == date }.distinctBy { SearchText.fold(it.name) }
        if (told.isEmpty()) return AskAnswer("$day gününün nöbetçi eczanesi elimde yok; liste henüz açıklanmamış olabilir.", listOf(screen))
        return AskAnswer("$day günü nöbetçi:\n" + told.joinToString("\n") { "${it.name}: ${it.address}" }, told.mapNotNull { p -> p.phone?.let { GuideLink("${p.name}: ${readable(it)}", "tel:$it") } } + screen)
    }

    private suspend fun pharmacy(): AskAnswer {
        val screen = GuideLink("Nöbetçi eczaneler", Routes.PHARMACIES)
        val list = duty() ?: return AskAnswer("Nöbetçi eczane listesine şu an ulaşılamıyor. Biraz sonra yeniden sorun.", listOf(screen))
        val now = clock.now().toEpochMilliseconds()
        val open = list.pharmacies.filter { it.isOnDuty(now) }
        val next = list.pharmacies.filter { it.startMs != null && it.startMs > now }.sortedBy { it.startMs }
        val told = open.ifEmpty { next }
        if (told.isEmpty()) return AskAnswer(if (list.published) "Şu an için nöbetçi eczane bilgisi görünmüyor; ayrıntı eczane ekranında." else "Bugünün listesi henüz açıklanmadı.", listOf(screen))
        val lines = told.take(3).joinToString("\n") { p -> "${p.name}: ${p.address}" + p.endMs?.takeIf { open.isNotEmpty() }?.let { " (${hhmm(it)}’e kadar)" }.orEmpty() }
        val head = if (open.isNotEmpty()) "Şu an nöbetçi:" else "Şu an nöbet saati değil. Sıradaki nöbetçi, ${hhmm(told.first().startMs!!)} itibarıyla:"
        return AskAnswer("$head\n$lines", told.take(3).mapNotNull { p -> p.phone?.let { GuideLink("${p.name}: ${readable(it)}", "tel:$it") } } + screen)
    }

    private suspend fun forecast(w: AskWords): AskAnswer {
        val screen = GuideLink("Hava durumu", Routes.WEATHER)
        val now = clock.now().toEpochMilliseconds()
        val all = weather()
        val tomorrow = all?.days(now)?.firstOrNull()
        if (w.has("yarin") && tomorrow != null) return AskAnswer("Yarın Kestel’de hava ${tomorrow.sky?.let { sky(it) + ", " }.orEmpty()}en düşük ${tomorrow.min.roundToInt()}°, en yüksek ${tomorrow.max.roundToInt()}°.", listOf(screen))
        val at = all?.at(now) ?: return AskAnswer("Hava durumuna şu an ulaşılamıyor.", listOf(screen))
        val wet = all.next(now, 12).firstOrNull { it.rainMm >= 0.2 }
        val rain = if (wet == null) "Önümüzdeki 12 saatte yağış görünmüyor." else "Saat ${hhmm(wet.ms)} civarında yağış bekleniyor."
        return AskAnswer("Kestel’de hava şu an ${at.sky?.let { sky(it) + ", " }.orEmpty()}${at.temp.roundToInt()}°. $rain", listOf(screen))
    }

    private fun sky(s: Sky) = when (s) {
        Sky.SUN -> "açık"; Sky.PART -> "parçalı bulutlu"; Sky.CLOUD -> "bulutlu"; Sky.FOG -> "sisli"
        Sky.RAIN -> "yağmurlu"; Sky.SLEET -> "karla karışık yağmurlu"; Sky.SNOW -> "karlı"; Sky.STORM -> "gök gürültülü"
    }

    /** The hours as the municipality's wedding page gives them; the call centre's number answers at night too (its funeral page). */
    private fun hours(): AskAnswer {
        val rest = KestelTime.date(clock.now()).dayOfWeek.isoDayNumber > 5
        return AskAnswer(
            (if (rest) "Bugün hafta sonu, belediye kapalı.\n" else "") + "Belediye hafta içi 08.00–12.00 ve 13.00–17.00 arasında açıktır; hafta sonu ve resmî tatillerde kapalıdır. Çağrı merkezi mesai dışında da aranabilir.\nAdres: Kale Mah. Cuma Cad. No:1, Kestel.\nKütüphane ve spor tesisleri hafta sonu da açıktır.",
            listOf(CENTRE, GuideLink("Belediye haritada", Routes.cityMap(MapLink.kind(SpotKind.OFFICE))), GuideLink("Tesisler", Routes.SPORTS)),
        )
    }

    private suspend fun prayer(w: AskWords): AskAnswer {
        val screen = GuideLink("Namaz vakitleri", Routes.PRAYERS)
        val tomorrow = w.has("yarin")
        val date = KestelTime.date(clock.now()).let { if (tomorrow) it.plus(1, DateTimeUnit.DAY) else it }
        val times = prayers()?.on(date)?.times?.takeIf { it.size == NAMES.size } ?: return AskAnswer("Namaz vakitlerine şu an ulaşılamıyor.", listOf(screen))
        val day = if (tomorrow) "Yarın" else "Bugün"
        val asked = NAMES.indices.firstOrNull { w.has(PRAYER_WORDS[it]) }
        val text = if (asked != null) "$day ${NAMES[asked].lowercase()} vakti ${times[asked]}." else "$day: " + NAMES.indices.joinToString(", ") { "${NAMES[it]} ${times[it]}" } + "."
        return AskAnswer(text, listOf(screen))
    }

    private suspend fun bazaar(w: AskWords): AskAnswer {
        val screen = GuideLink("Semt pazarları", Routes.MARKETS)
        val all = markets()?.ifEmpty { null } ?: return AskAnswer("Pazar listesine şu an ulaşılamıyor.", listOf(screen, GuideLink("Haritada pazarlar", Routes.cityMap(MapLink.kind(SpotKind.MARKET)))))
        val today = KestelTime.date(clock.now()).dayOfWeek.isoDayNumber
        // "pazar" is also Sunday: only "pazar günü" or "pazar pazarı" asks for that day.
        val day = DAY_WORDS.indexOfFirst(w::has).takeIf { it >= 0 }?.plus(1) ?: if (w.has("bugun")) today else if (w.has("yarin")) today % 7 + 1 else null
        val told = if (day != null) all.filter { it.day == day } else nextMarkets(all, today)
        if (told.isEmpty()) {
            val next = nextMarkets(all, today)
            return AskAnswer("${DAYS[day!! - 1]} günü kurulan pazar görünmüyor. Sıradaki: " + next.joinToString("; ") { "${it.name}, ${DAYS[it.day - 1]}" } + ".", listOf(screen))
        }
        return AskAnswer(told.joinToString("\n") { "${it.name}: ${DAYS[it.day - 1]}, ${it.address}" }, listOf(screen))
    }

    private suspend fun mukhtar(w: AskWords): AskAnswer {
        val list = GuideLink("Muhtarlıklar", Routes.MUKHTARS)
        val place = w.place() ?: return AskAnswer("Hangi mahallenin muhtarını arıyorsunuz? Mahalle adıyla sorabilir veya listeye bakabilirsiniz.", listOf(list))
        val head = heads()?.let { mukhtarOf(place, it) } ?: return AskAnswer("${place.name} muhtarının bilgisine şu an ulaşılamıyor.", listOf(list))
        return AskAnswer("${place.name} muhtarı ${head.name}.", listOfNotNull(head.phone?.let { GuideLink("Ara: ${readable(it)}", "tel:$it") }, GuideLink("${place.name} sayfası", Routes.place(place)), list))
    }

    /** [all]: only an entry that holds every telling word of the question. */
    private suspend fun phone(w: AskWords, all: Boolean = false): AskAnswer? {
        if (all && w.telling.isEmpty()) return null
        val entries = numbers()?.filter { "Muhtar" !in it.name && it.phones.isNotEmpty() } ?: return null
        val best = entries.map { it to w.fit(it.name) }.filter { it.second > 0 }.ifEmpty { return null }
        val top = best.maxOf { it.second }
        if (all && top < w.telling.size) return null
        val told = best.filter { it.second == top }.map { it.first }.take(3)
        return AskAnswer(told.joinToString("\n") { "${it.name}: ${readable(it.phones.first())}" }, told.map { GuideLink("Ara: ${it.name}", "tel:${it.phones.first()}") } + GuideLink("Telefon rehberi", Routes.PHONES))
    }

    private fun near(w: AskWords, kind: SpotKind, what: String): AskAnswer {
        val map = GuideLink("Haritada göster", Routes.cityMap(MapLink.kind(kind)))
        val of = CityMap.spots.filter { it.kind == kind }
        val place = w.place() ?: return AskAnswer("Kestel’deki ${of.size} $what haritada. Mahalle adı da yazarsanız oradakileri söylerim.", listOf(map))
        val hood = CityMap.hoods.firstOrNull { it.name == place.name } ?: return AskAnswer("${place.name} çevresindekiler haritada.", listOf(map))
        val here = of.filter { it.hood == hood }
        val links = listOf(GuideLink("${place.name} haritada", Routes.cityMap(MapLink.hood(hood.name))), map)
        if (here.isNotEmpty()) return AskAnswer("${place.name}: " + here.take(6).joinToString(", ") { it.name } + if (here.size > 6) " ve ${here.size - 6} yer daha." else ".", links)
        val from = CityMap.heartOf(hood, CityMap.spots.filter { it.hood == hood })
        val next = of.minByOrNull { CityMap.metres(it.at, from) } ?: return AskAnswer("Haritada görünmüyor.", links)
        return AskAnswer("${place.name} içinde kayıtlı bir $what yok. En yakını ${next.name}, kuş uçuşu ${distance(CityMap.metres(next.at, from))}.", links)
    }

    private fun distance(metres: Int) = if (metres < 1000) "$metres metre" else "${metres / 1000},${metres % 1000 / 100} km"

    private fun of(p: MapPlace) = AskAnswer(
        "${p.name} için gezilecek yerler, ulaşım ve muhtar bilgisi mahallenin sayfasında; okul, cami ve sağlık yerleri haritada.",
        listOf(GuideLink("${p.name} sayfası", Routes.place(p))) + listOfNotNull(CityMap.hoods.firstOrNull { it.name == p.name }?.let { GuideLink("Haritada göster", Routes.cityMap(MapLink.hood(it.name))) }),
    )

    private fun hhmm(ms: Long) = KestelTime.hhmm(Instant.fromEpochMilliseconds(ms))

    companion object {
        private val BOOK = AskBook.ALL.map { e -> Intent(e.strong, e.weak) { AskAnswer(e.text, e.links, entry = e) } }

        /** Opens the municipality's payment page, whose address is read anew each time. */
        const val PAY = "pay"
        private val CENTRE = GuideLink("Çağrı merkezi: ${KestelContact.PHONE.replace(' ', '\u00A0')}", "tel:${KestelContact.PHONE}")
        private val NAMES = listOf("İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı")
        private val PRAYER_WORDS = listOf("imsak sahur", "gunes", "ogle ogul", "ikindi", "aksam iftar", "yatsi")
        private val DAYS = listOf("Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar")
        private val DAY_WORDS = listOf("pazartesi", "sali", "carsamba", "persembe", "|cuma pazar|cuma gun|cuma hangi", "cumartesi", "|pazar gunu|pazar pazar")

        /** "cumartesi" stands before "cuma", which it begins with. */
        private val DUTY_DAYS = listOf("pazartesi" to 1, "sali" to 2, "carsamba" to 3, "persembe" to 4, "cumartesi" to 6, "cuma" to 5, "pazar" to 7)

        private val SIGHTS by lazy { TourismMap.ALL.flatMap { p -> MapGuide.sights(p).map { p to it } } }

        /** The more exact words first; the key is that of the day's name. */
        private val HOLIDAYS = listOf(
            "|ramazan bayram|seker bayram" to ("web_day_eid" to "Ramazan Bayramı"), "kurban" to ("web_day_sacrifice" to "Kurban Bayramı"),
            "ramazan oruc" to ("web_day_ramadan" to "Ramazan başlangıcı"), "yilbasi" to ("web_day_new_year" to "Yılbaşı"),
            "berat" to ("web_day_berat" to "Berat Kandili"), "mirac" to ("web_day_mirac" to "Miraç Kandili"), "kadir" to ("web_day_kadir" to "Kadir Gecesi"),
            "regaib" to ("web_day_regaib" to "Regaib Kandili"), "mevlid" to ("web_day_mevlid" to "Mevlid Kandili"), "asure" to ("web_day_ashura" to "Aşure Günü"),
            "cumhuriyet" to ("web_day_republic" to "Cumhuriyet Bayramı"), "zafer" to ("web_day_victory" to "Zafer Bayramı"),
        )

        val EXAMPLES = listOf("Bugün hangi eczane nöbetçi?", "Dükkân açmak için ne yapmalıyım?", "Emekliler emlak vergisi öder mi?", "Pazar nerede kuruluyor?")

        /** What one may ask next: the neighbours of [answer] in its group, without what was [asked] already. */
        fun next(answer: AskAnswer?, asked: List<String>): List<String> {
            val own = answer?.entry?.question ?: answer?.topic?.let { GROUP_OF[it.key]?.first }
            val group = answer?.entry?.group ?: answer?.topic?.let { GROUP_OF[it.key]?.second }
            val all = group?.questions ?: EXAMPLES
            val from = all.indexOf(own) + 1
            return (all.drop(from) + all.take(from)).filter { it != own && it !in asked }.take(3)
        }

        private val GROUP_OF = mapOf(
            "isyeri" to ("Dükkân açmak için ne yapmalıyım?" to AskGroup.SHOP), "insaat" to ("İnşaat yapacağım, nereden başlamalıyım?" to AskGroup.BUILD), "ev" to ("Ev aldım, ne yapmalıyım?" to AskGroup.BUILD),
            "destek" to ("" to AskGroup.AID), "bakim" to ("Evde sağlık hizmeti nasıl alınır?" to AskGroup.AID), "asker" to ("Oğlum askerde, yardım var mı?" to AskGroup.AID),
            "evlilik" to ("Nikâh için ne lazım?" to AskGroup.FAMILY), "bebek" to ("Bebeğimiz oldu, ne yapmalıyız?" to AskGroup.FAMILY), "vefat" to ("Bir yakınım vefat etti, ne yapmalıyım?" to AskGroup.FAMILY), "tasinma" to ("Taşındım, ne yapmalıyım?" to AskGroup.FAMILY),
            "sorun" to ("Yol bozuk, nasıl şikâyet ederim?" to AskGroup.GUARD), "hayvan" to ("Yaralı bir hayvan gördüm, ne yapmalıyım?" to AskGroup.PETS),
        )
    }
}

/** The menu's entries that fit a question best, for what [Asker] cannot answer. */
internal fun nearestEntries(question: String, menu: List<MenuEntry>): List<MenuEntry> {
    val w = AskWords(question)
    val fits = menu.map { it to w.fit(it.words) }.filter { it.second > 0 }
    val top = fits.maxOfOrNull { it.second } ?: return emptyList()
    return fits.filter { it.second == top }.map { it.first }.take(3)
}
