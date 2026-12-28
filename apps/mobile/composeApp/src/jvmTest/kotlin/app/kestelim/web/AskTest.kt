package app.kestelim.web

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.runComposeUiTest
import app.kestelim.core.locale.LocalAppLocale
import app.kestelim.web.ui.AskScreen
import app.kestelim.web.ui.AskViewModel
import app.kestelim.web.ui.GuideLink
import app.kestelim.web.source.DutyList
import app.kestelim.web.source.DutyPharmacy
import app.kestelim.web.source.Market
import app.kestelim.web.source.MukhtarItem
import app.kestelim.web.source.PhoneEntry
import app.kestelim.web.source.PrayerDay
import app.kestelim.web.source.PrayerTimes
import app.kestelim.web.source.Weather
import app.kestelim.web.source.WeatherHour
import app.kestelim.web.ui.AskAnswer
import app.kestelim.web.ui.AskBook
import app.kestelim.web.ui.AskGroup
import app.kestelim.web.ui.Asker
import app.kestelim.web.ui.ExternalSites
import app.kestelim.web.ui.LifeGuide
import app.kestelim.web.ui.Routes
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.LocalDate

/** "Kestelim’e Sor" (K-271): everyday questions, also without Turkish letters, reach the right answer. */
class AskTest {
    /** A Monday, 21.00 in Kestel. */
    private val now = Instant.parse("2026-12-28T18:00:00Z")
    private val ms = now.toEpochMilliseconds()
    private val hour = 3_600_000L

    private fun asker(online: Boolean = true) = Asker(
        object : Clock { override fun now() = now },
        duty = { DutyList(true, ms, listOf(DutyPharmacy("Örnek Eczanesi", "Örnek Cad. 1", "+902240000000", null, null, ms - hour, ms + 11 * hour))).takeIf { online } },
        weather = { Weather((0..40).map { WeatherHour(ms + it * hour, 4.0, if (it == 5) "rain" else "cloudy", if (it == 5) 1.0 else 0.0) }).takeIf { online } },
        prayers = { PrayerTimes(listOf(PrayerDay(LocalDate(2026, 12, 28), "x", listOf("06:45", "08:15", "13:10", "15:30", "17:50", "19:15")))).takeIf { online } },
        markets = { listOf(Market("Salı Pazarı", 2, "A Sokak", "", null, null), Market("Cuma Pazarı", 5, "B Sokak", "", null, null)).takeIf { online } },
        heads = { listOf(MukhtarItem("Örnek Kişi", "Saitabat Mahallesi", "02240000000", null, "", "", 0)).takeIf { online } },
        numbers = { listOf(PhoneEntry("Fen İşleri Müdürlüğü", listOf("02240000001"), "", 0), PhoneEntry("Zabıta Amirliği", listOf("02240000002"), "", 0)).takeIf { online } },
    )

    private fun ask(q: String, online: Boolean = true): AskAnswer = runBlocking { asker(online).answer(q) }

    @Test
    fun questionsReachTheirSubject() {
        val wrong = mutableListOf<String>()
        fun topic(key: String, vararg questions: String) = questions.forEach { q -> ask(q).let { if (it.topic?.key != key) wrong += "$q -> ${it.topic?.key} / ${it.text.take(60)}, not $key" } }
        fun leads(to: String, vararg questions: String) = questions.forEach { q -> ask(q).let { a -> if (a.links.none { it.to.startsWith(to) }) wrong += "$q -> ${a.topic?.key} ${a.links.map { it.to }}, not $to" } }
        topic("evlilik", "Nikâh için ne lazım?", "nikah icin hangi evraklar lazim", "evlenmek istiyorum", "Evlilik başvurusu nasıl yapılır")
        topic("bebek", "bebeğim oldu ne yapmalıyım", "Doğum kaydı nerede yapılır", "yeni doğan bebek çantası")
        topic("vefat", "Babam vefat etti ne yapacağım", "cenaze işlemleri", "cenaze aracı nasıl istenir", "mezar yeri sorgulama")
        topic("ev", "ev aldım belediyeye bildirecek miyim", "Arsa aldım", "tapu aldıktan sonra ne yapılır", "emlak beyannamesi vermek istiyorum")
        topic("tasinma", "Taşındım, ne yapmalıyım?", "adres değişikliği nasıl yapılır", "ikametgahımı nasıl alırım", "su aboneliği nasıl alınır")
        topic("insaat", "ev yapmak istiyorum", "inşaat ruhsatı nasıl alınır", "tadilat için izin gerekir mi", "imar durumu nereden öğrenilir")
        topic("isyeri", "dükkan açmak istiyorum", "iş yeri ruhsatı", "işyeri açacağım")
        topic("bakim", "annem yatalak evde bakım var mı", "hasta nakil ambulansı", "yaşlı babamı hastaneye götürecek araç", "evde sağlık hizmeti")
        topic("destek", "alışveriş kartı nasıl alınır", "sosyal yardım başvurusu", "maddi yardım istiyorum", "ücretsiz ekmek kime verilir")
        topic("asker", "oğlum askerde yardım var mı", "asker maaşı")
        topic("is", "iş arıyorum", "staj başvurusu", "belediyede iş ilanı var mı")
        topic("hayvan", "yaralı köpek gördüm", "kedi sahiplenmek istiyorum", "barınak nerede")
        topic("sorun", "sokağımızda çöp toplanmıyor", "yol bozuk", "kaldırım kırık şikayet etmek istiyorum", "sokak lambası yanmıyor", "sinek ilaçlaması istiyorum")
        topic("kesinti", "su kesintisi var mı", "elektrikler kesildi", "sular yok", "su borusu patladı arıza")
        topic("afet", "deprem toplanma alanı nerede", "afet durumunda ne yapmalıyım")
        leads(Routes.PHARMACIES, "Bugün hangi eczane nöbetçi?", "nobetci eczane", "açık eczane var mı", "pazar günü nöbetçi eczane")
        leads(Routes.WEATHER, "Yarın hava nasıl?", "yağmur yağacak mı", "hava kaç derece")
        leads(Routes.PRAYERS, "akşam ezanı kaçta", "iftar saat kaçta", "cuma namazı kaçta")
        leads(Routes.MARKETS, "Pazar nerede kuruluyor?", "salı pazarı nerede", "bugün pazar var mı", "cuma pazarı nerede kuruluyor")
        leads(Routes.LIBRARY, "kütüphane açık mı", "ders çalışacak yer", "kitap ödünç almak")
        leads(Asker.PAY, "emlak vergisi nasıl ödenir", "borcumu ödemek istiyorum", "çöp vergisi")
        leads(Routes.HALLS, "düğün salonu kiralamak istiyorum", "salon rezervasyonu")
        leads(Routes.SPORTS, "yüzme havuzu var mı", "tenis kortu", "spor salonu üyelik")
        leads(Routes.COURSES, "dikiş kursu var mı", "ücretsiz kurslar")
        leads(Routes.TRANSPORT, "Bursa’ya otobüs var mı", "metro nerede", "otopark nerede", "arabamı nereye park ederim, park yeri")
        leads(Routes.MAYOR, "belediye başkanı kim", "başkanla görüşmek istiyorum")
        leads("${ExternalSites.SITE}/baskanyardimcilari", "başkan yardımcıları kim")
        leads(Routes.TOURS, "nereye gidilir", "gezilecek yerler", "şelale nerede")
        leads(ExternalSites.BANK_ACCOUNTS, "belediyenin iban numarası", "havale yapmak istiyorum")
        leads("tel:02240000000", "Saitabat muhtarı kim?", "saitabat muhtarının telefonu")
        leads(Routes.MUKHTARS, "muhtar kim")
        leads("tel:02240000001", "fen işleri telefonu", "fen işleri müdürlüğü")
        leads(Routes.PHONES, "belediyenin telefon numarası", "belediye nerede")
        leads("w/city", "okul nerede", "Osmaniye’de okul var mı", "kozluören camii", "Gölcük’te okul var mı", "hastane nerede", "Kozluören sağlık ocağı")
        leads("w/place/", "Yağmurlu nasıl bir yer", "Soğuksu", "Gölcük nerede")
        leads("tel:112", "yangın var", "kalp krizi geçiriyor", "trafik kazası oldu", "ambulans çağırın")
        leads("tel:187", "evde gaz kokusu var")
        topic("evlilik", "hafta sonu nikah kıyılır mı"); topic("vefat", "cenaze için otobüs"); topic("sorun", "kar yağdı yol kapalı", "ruhsatsız iş yeri şikayet", "ağaç devrildi")
        leads("https://www.turkiye.gov.tr/bursa-su", "su faturası ödeme"); leads(Routes.EMERGENCY, "elektrik faturası", "doğalgaz aboneliği")
        leads("tel:199", "kimlik nasıl çıkarılır", "pasaport randevusu"); leads("tel:112", "itfaiye numarası", "polis"); leads(Routes.DAYS, "ramazan ne zaman", "bayram tatili ne zaman")
        leads("w/place/", "Saitabat şelalesi", "Aynalı göl nasıl gidilir"); leads("tel:02240000001", "fen işleri"); leads(Routes.LIBRARY, "sınav için çalışma yeri"); leads(Routes.TOURS, "mangal yapılır mı", "kamp alanı")
        topic("vefat", "babam öldü"); topic("bebek", "oğlum doğdu")
        leads("tel:112", "köpek ısırdı"); leads(ExternalSites.ABOUT, "Kestel’in nüfusu kaç"); leads(Routes.DAYS, "emlak vergisi son ödeme tarihi", "vergi taksitleri ne zaman ödenir")
        leads("tel:0224 372", "çöpler ne zaman toplanıyor", "moloz attırmak istiyorum", "atık yağ"); leads(Routes.DIRECTORATES, "park ve bahçeler müdürlüğü"); leads(Routes.EVENTS, "yılbaşı etkinliği"); leads("w/place/", "Aksu hamamı"); leads("w/city-at", "Kozluören çınarı", "aksu müzesi", "Barakfakih ilkokulu nerede")
        assertEquals(emptyList(), wrong, wrong.joinToString("\n"))
    }

    /** The book (K-272): every question that is offered finds its own answer, and people's own words find it too. */
    @Test
    fun theBookAnswers() {
        val wrong = mutableListOf<String>()
        AskBook.ALL.forEach { e -> ask(e.question).let { if (it.entry != e) wrong += "${e.question} -> ${it.title ?: it.text.take(50)}" } }
        AskGroup.entries.forEach { g -> g.first.forEach { q -> ask(q).let { if (!it.sure) wrong += "$q -> ?" } } }
        fun entry(title: String, vararg questions: String) = questions.forEach { q -> ask(q).let { if (it.entry?.title != title) wrong += "$q -> ${it.title ?: it.text.take(50)}, not $title" } }
        entry("Kafe, kahvehane ve eğlence yeri", "kafe açacağım", "kıraathane açmak istiyorum", "internet kafe ruhsatı")
        entry("Lokanta, fırın ve gıda işi", "restoran açacağım", "kasap dükkanı açmak istiyorum", "fırın açmak için")
        entry("İmalathane, atölye ve depo", "oto yıkama açacağım", "marangoz atölyesi ruhsatı", "depo ruhsatı")
        entry("İş yerini devralmak veya taşımak", "dükkanı devraldım", "ruhsat devri nasıl olur", "iş yerimi taşıyorum")
        entry("Tabela ve reklam vergisi", "tabela vergisi ne kadar", "reklam asmak istiyorum", "pankart izni")
        entry("Kaldırıma masa veya ürün koymak", "kaldırıma masa koymak istiyorum", "işgaliye ücreti")
        entry("Pazarda yer almak", "pazarda yer almak istiyorum", "pazarcılık yapmak istiyorum", "pazar tezgahı nasıl alınır")
        entry("İtfaiye raporu", "itfaiye raporu nasıl alınır")
        entry("Kapanış saati ve canlı müzik", "canlı müzik izni")
        entry("Emlak vergisinde indirim", "emekli emlak vergisi muafiyeti", "vergi muafiyeti", "engelli emlak vergisi öder mi")
        entry("Borcu taksitlendirme", "borç yapılandırma", "borcumu taksitlendirmek istiyorum")
        entry("Borç sorgulama", "borcum var mı", "borç sorgulama")
        entry("Ruhsatsız yapılabilecek onarımlar", "çatı tamiri için izin lazım mı", "evi boyatacağım boya için izin")
        entry("Yapı kullanma izni (iskân)", "iskan ruhsatı", "yapı kullanma izni")
        entry("Kaçak yapı", "komşum kaçak kat çıkıyor", "kaçak inşaat şikayeti")
        entry("Riskli yapı ve kentsel dönüşüm", "kentsel dönüşüm", "binam sağlam mı deprem riski")
        entry("Kapı numarası", "numarataj", "kapı numarası almak istiyorum")
        entry("Kimler yardım alabilir?", "kömür yardımı", "kira yardımı var mı", "fatura yardımı")
        entry("Engelliler için", "engelli hakları", "tekerlekli sandalye istiyorum")
        entry("Öğrenci desteği, burs ve yurt", "burs veriyor musunuz", "öğrenci yurdu")
        entry("Gürültü", "komşum gürültü yapıyor", "gece yüksek sesle müzik")
        entry("Kayıp eşya", "cüzdanımı kaybettim", "kayıp eşya bürosu")
        entry("Eski eşya ve mobilya", "eski koltuk atmak istiyorum", "eski eşya alımı", "mobilya attırmak")
        entry("Moloz ve inşaat atığı", "moloz dökme yeri", "hafriyat")
        entry("Geri dönüşüm, pil ve atık yağ", "geri dönüşüm kutusu nerede", "atık yağ")
        entry("Çöp konteyneri", "çöp konteyneri istiyorum", "konteyner dolu")
        entry("Ağaç budama ve kesme", "ağaç budama talebi", "ağaç kesmek için izin")
        entry("Park ve çocuk oyun alanı", "çocuk parkı", "salıncak kırılmış")
        entry("65 yaş üstü ücretsiz ulaşım", "65 yaş kartı", "yaşlılara otobüs ücretsiz mi")
        entry("Mikroçip ve kayıt", "köpeğime mikroçip")
        entry("Saldırgan sokak köpeği", "başıboş köpekler var")
        entry("Dilekçe ve cevap süresi", "dilekçe nasıl verilir", "başvurum ne oldu", "cimer")
        entry("Meclis toplantıları", "meclis toplantısı ne zaman")
        entry("Bilgi edinme hakkı", "bilgi edinme başvurusu")
        entry("Belediye mi, Büyükşehir mi?", "belediye neye bakar", "ne sorabilirim")
        entry("Zabıta neye bakar?", "zabıta", "zabıtayı nasıl ararım")
        assertEquals(emptyList(), wrong, wrong.joinToString("\n"))
        assertEquals(AskBook.ALL.size, AskBook.ALL.map { it.title }.toSet().size)
        assertEquals(3, Asker.next(ask("kafe açacağım"), listOf("kafe açacağım")).size)
        assertTrue("Lokanta veya fırın açmak için ne gerekir?" in Asker.next(ask("kafe açacağım"), emptyList()))
    }

    @Test
    fun answersSayWhatIsKnownNow() {
        assertEquals("Ramazan Bayramı: 09.03.2027 – 11.03.2027.", ask("ramazan bayramı ne zaman").text)
        assertTrue("Örnek Eczanesi: Örnek Cad. 1" in ask("nöbetçi eczane").text)
        assertTrue("yağış bekleniyor" in ask("yağmur yağacak mı").text)
        assertEquals("Bugün akşam vakti 17:50.", ask("akşam ezanı kaçta").text)
        assertEquals("Salı Pazarı: Salı, A Sokak", ask("pazar nerede").text)
        assertEquals("Cuma Pazarı: Cuma, B Sokak", ask("cuma pazarı nerede").text)
        assertTrue("Pazartesi günü kurulan pazar görünmüyor" in ask("bugün pazar var mı").text)
        assertEquals("Saitabat muhtarı Örnek Kişi.", ask("Saitabat muhtarı kim").text)
        assertTrue("kayıtlı bir okul yok. En yakını" in ask("Osmaniye’de okul var mı").text)
        assertTrue("Kozluören Sağlık Evi" in ask("Kozluören sağlık evi").text)
    }

    @Test
    fun withoutANetworkItSaysSo() {
        listOf("nöbetçi eczane", "hava nasıl", "ezan kaçta", "salı pazarı", "Saitabat muhtarı").forEach { q -> assertTrue("ulaşılamıyor" in ask(q, online = false).text, q) }
        assertEquals("evlilik", ask("nikah", online = false).topic?.key)
    }

    @Test
    fun whatItDoesNotKnowItAdmits() {
        listOf("dünyanın en uzun nehri hangisi", "asdf qwer", "makarna nasıl pişirilir", "nöbetçi noter", "ev kiralamak istiyorum", "dolar kaç lira", "maç kaç kaç", "bana şiir yaz").forEach { q -> ask(q).let { assertFalse(it.sure, "$q -> ${it.text}") } }
        assertTrue(ask("asdf").links.any { it.to.startsWith("tel:") })
        assertTrue(ask("   ").text.isNotBlank())
    }

    @OptIn(ExperimentalTestApi::class)
    @Test
    fun theScreenAnswersAndOpensTheWay() = runComposeUiTest {
        var opened: GuideLink? = null
        val model = AskViewModel { asker().answer(it) }
        setContent { CompositionLocalProvider(LocalAppLocale provides "tr") { AskScreen(model, emptyList(), { opened = it }) } }
        onNodeWithContentDescription("Sorunuzu yazın").performTextInput("nikah icin ne lazim")
        onNodeWithContentDescription("Gönder").performClick()
        waitUntil(timeoutMillis = 5_000) { model.turns.value.lastOrNull()?.answer != null }
        waitForIdle()
        onNodeWithText("4 vesikalık fotoğraf").assertExists()
        onNodeWithText("Adım adım takip et").performScrollTo().performClick()
        assertEquals("w/life/evlilik", opened?.to)
    }

    @Test
    fun everyLinkOfTheGuideLeadsSomewhere() {
        val links = LifeGuide.ALL.flatMap { t -> t.links + t.steps.mapNotNull { it.link } } + AskBook.ALL.flatMap { it.links }
        links.forEach { l ->
            val ok = when {
                l.to.startsWith("tel:") -> l.to.count(Char::isDigit) in 3..11
                l.to.startsWith("w/life/") -> LifeGuide.of(l.to.removePrefix("w/life/")) != null
                l.to.startsWith("w/") || l.to == Asker.PAY -> true
                else -> ExternalSites.isAllowed(l.to)
            }
            assertTrue(ok, "${l.label} ${l.to}")
        }
        assertEquals(LifeGuide.ALL.size, LifeGuide.ALL.map { it.key }.toSet().size)
    }
}
