package app.kestelim.web.ui

import androidx.compose.ui.graphics.vector.ImageVector
import app.kestelim.web.source.SpotKind

/** The subjects of "Kestelim’e Sor" to leaf through when one does not know what to ask (K-272). [first]: questions other parts answer. */
internal enum class AskGroup(val title: String, val icon: ImageVector, vararg val first: String) {
    SHOP("Dükkân ve iş yeri", Art.Work, "Dükkân açmak için ne yapmalıyım?"),
    TAX("Vergi ve borç", Art.Payment, "Emlak vergisi ne zaman ödenir?", "Borcumu nasıl öderim?"),
    BUILD("Ev, imar ve inşaat", Art.Construction, "İnşaat yapacağım, nereden başlamalıyım?", "Ev aldım, ne yapmalıyım?"),
    AID("Yardım ve sağlık", Art.Handshake, "Evde sağlık hizmeti nasıl alınır?", "Oğlum askerde, yardım var mı?"),
    FAMILY("Aile ve nüfus", Art.Rings, "Nikâh için ne lazım?", "Bebeğimiz oldu, ne yapmalıyız?", "Bir yakınım vefat etti, ne yapmalıyım?", "Taşındım, ne yapmalıyım?"),
    GUARD("Zabıta ve şikâyet", Art.Police, "Yol bozuk, nasıl şikâyet ederim?"),
    CLEAN("Temizlik ve çevre", Art.Landscape, "Çöpler ne zaman toplanıyor?"),
    ROAD("Ulaşım ve otopark", Art.Bus, "Bursa’ya hangi otobüs gider?"),
    PETS("Hayvanlar", Art.Pets, "Yaralı bir hayvan gördüm, ne yapmalıyım?"),
    RIGHTS("Belediye ve haklarım", Art.Building, "Belediyenin telefonu nedir?"),
    LIFE("Kültür, spor, gezi", Art.Event, "Yaklaşan etkinlikler neler?", "Ücretsiz kurs var mı?", "Yüzme havuzu var mı?", "Kütüphanede yer nasıl ayırtılır?", "Nereye gezmeye gidebilirim?"),
    ;

    val questions: List<String> get() = first.toList() + AskBook.ALL.filter { it.group == this && it.listed }.map { it.question }
}

/** One question with its answer. [listed] false: answered when asked, but not offered. [strong] and [weak]: see [AskWords]. */
internal class AskEntry(
    val group: AskGroup, val title: String, val question: String, val text: String, val strong: String, val weak: String = "",
    val papers: List<String> = emptyList(), val links: List<GuideLink> = emptyList(), val listed: Boolean = true,
)

/**
 * What a citizen may want from the municipality (K-272). Read on 28.12.2026 from the municipality's own regulations (social aid, zabıta,
 * cleaning, parks, animals, zoning) and from the state's law texts on mevzuat.gov.tr: the regulation on workplace licences (2005/9207)
 * and laws 1319, 2464, 2942, 3071, 3194, 4736, 4982, 5199, 5216, 5326, 5393, 5957, 6306. No fees or fines: they change every year.
 * What no official page says is not made up; the answer then names who knows.
 */
internal object AskBook {
    private val centre = GuideLink("Çağrı merkezi: ${KestelContact.PHONE.replace(' ', '\u00A0')}", "tel:${KestelContact.PHONE}")
    private val report = GuideLink("Fotoğrafla bildir", Routes.REQUEST)
    private val licence = GuideLink("Ruhsat başvurusu", ExternalSites.BUSINESS_LICENCE)
    private const val STATE = "https://www.turkiye.gov.tr/kestel-belediyesi"
    private val state = GuideLink("Kestel Belediyesi e-Devlet’te", STATE)
    private fun life(key: String, label: String) = GuideLink(label, "w/life/$key")

    val ALL = listOf(
        // Shops and workplaces
        AskEntry(
            AskGroup.SHOP, "Kafe, kahvehane ve eğlence yeri", "Kafe veya kahvehane açmanın şartları neler?",
            "Kahvehane, internet salonu, bar gibi umuma açık yerlerde kurallar daha sıkıdır.\n• Belediye ruhsattan önce yeri inceler ve kolluğun görüşünü alır.\n• Başvuru bir ay içinde sonuçlanır.\n• Kahvehane, internet salonu ve içkili yerler okula en az 100 metre uzakta olmalıdır.\n• İtfaiye raporu gerekir.\n• Çalışanların sağlık raporu altı ayda bir yenilenir.\nİçkisiz bir kafenin bu gruba girip girmediğini önce belediyeye sorun.",
            "kahvehane kiraathane meyhane gazino|bar ac|bar ruhsat|bar icin|kafe ac|cafe ac|kafe veya|internet kafe|internet salon|oyun salon|eglence yeri|icki ruhsat|umuma acik", "sart ruhsat kafe",
            links = listOf(licence, centre),
        ),
        AskEntry(
            AskGroup.SHOP, "Lokanta, fırın ve gıda işi", "Lokanta veya fırın açmak için ne gerekir?",
            "Ruhsat başvurusu öteki dükkânlar gibi yapılır, ama birkaç ek kural var.\n• Tapuda konut görünen yerde lokanta, pastane veya fırın açmak için bütün kat maliklerinin kararı gerekir.\n• Ekmek fırını, kural olarak kendine ait ayrı bir binada açılır ve binanın iskânı olmalıdır.\n• Gıda işletmeleri için İlçe Tarım ve Orman Müdürlüğü’nün işlemlerini de ayrıca sorun.",
            "lokanta restoran firin pastane kasap manav bakkal bufe doner|gida isi|yemek satis|evde yemek|kofteci|pideci", "ac acmak ruhsat gerekir",
            links = listOf(licence, life("isyeri", "Ruhsatın adımları"), centre),
        ),
        AskEntry(
            AskGroup.SHOP, "İmalathane, atölye ve depo", "Atölye veya imalathane ruhsatı nereden alınır?",
            "Çevresini gürültü, koku veya atıkla etkileyebilecek işler “gayrisıhhî müessese” sayılır ve üç sınıfa ayrılır.\n• Birinci sınıfın ruhsatını Büyükşehir Belediyesi verir.\n• İkinci ve üçüncü sınıfa ilçe belediyesi bakar.\n• Organize sanayi bölgesindeki yerlerde ruhsatı bölge yönetimi verir.\nİşinizin sınıfını başvurmadan önce sorun.",
            "imalat imalathane atolye fabrika depo sanayi marangoz tamirhane gayrisihhi|oto yikama|oto tamir", "ruhsat ac",
            links = listOf(centre, licence, GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600")),
        ),
        AskEntry(
            AskGroup.SHOP, "Konutta iş yeri", "Apartman dairesinde iş yeri açabilir miyim?",
            "Tapuya bakın. Bağımsız bölüm tapuda konut (mesken) olarak görünüyorsa dükkân, lokanta, fırın, imalathane veya eğlence yeri açmak için bütün kat maliklerinin oy birliği gerekir. Tapuda iş yeri görünüyorsa bu karar aranmaz; yalnız kahvehane gibi umuma açık yerlerde kat maliklerinin çoğunluğu istenir.",
            "|dairede is|dairesinde is|konutta is|evde is yeri|evimi is yeri|evi is yeri|apartmanda is|apartmanda dukkan|kat malik|mesken", "apartman daire",
            links = listOf(centre, life("isyeri", "Ruhsatın adımları")),
        ),
        AskEntry(
            AskGroup.SHOP, "İş yerini devralmak veya taşımak", "Dükkânı devralıyorum, yeni ruhsat gerekir mi?",
            "• Devir: Yapılan iş, alan ve adres değişmiyorsa eski dosyadaki belgelerle sizin adınıza yeni ruhsat düzenlenir. Dosyada eksik varsa önce o giderilir.\n• Taşınma: Yeni adres için yeniden ruhsat alınır.\n• Ortak girmesi veya ayrılması: Yeni ruhsat gerekmez.\n• İşletenin vefatı: Ruhsat mirasçılara uyarlanır.\nBaşvuru süresi üç ay, mirasçılar için altı aydır.",
            "devral devret devir|dukkani devir|isyeri devir|ruhsat devri|ruhsati devr|dukkani tasi|isyerimi tasi|is yerimi tasi|yeni ortak", "ruhsat dukkan isyeri",
            links = listOf(licence, centre),
        ),
        AskEntry(
            AskGroup.SHOP, "Ruhsat denetimi", "Ruhsattan sonra denetim olur mu?",
            "Evet. Ruhsat sizin beyanınıza göre verilir; belediye en geç bir ay içinde gelip bakar. Eksik bulunursa bir kez 15 gün süre verilir. Bu sürede giderilmezse ruhsat iptal edilir ve iş yeri kapatılır. Ruhsatı iş yerinde herkesin görebileceği bir yere asın.",
            "denetim denetle|ruhsat iptal|ruhsatim iptal|dukkan kapat|isyeri kapat|ruhsatsiz calis|ruhsatsiz ac|ruhsat ceza", "ruhsat ceza muhur",
            links = listOf(centre, life("isyeri", "Ruhsatın adımları")),
        ),
        AskEntry(
            AskGroup.SHOP, "İtfaiye raporu", "Hangi iş yerleri itfaiye raporu alır?",
            "Rapor şu yerlerden istenir:\n• kahvehane, bar, sinema, otel gibi umuma açık yerler,\n• yanıcı ve patlayıcı madde üretilen, satılan veya depolanan yerler,\n• 30’dan fazla kişinin çalıştığı iş yerleri,\n• iş hanı ve çarşılar (raporu bina yönetimi alır).\nÖteki iş yerlerinde rapor aranmaz, ama yangın önlemi yine alınmalıdır. İtfaiye hizmeti Büyükşehir Belediyesi’ndedir.",
            "|itfaiye rapor|yangin rapor|itfaiyeden rapor|yangin belge|yangin onlem", "itfaiye yangin rapor",
            links = listOf(GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600"), centre),
        ),
        AskEntry(
            AskGroup.SHOP, "Tabela ve reklam vergisi", "Dükkânıma tabela asmak için ne yapmalıyım?",
            "Asmadan önce ölçüsünü ve yerini belediyeye sorun. Tabela, ilan ve reklam vergisine tabidir ve yıllık hesaplanır. Dükkânın adını ve işini gösteren, yarım metrekareyi geçmeyen ışıksız tabeladan vergi alınmaz; daha büyükse yalnız aşan kısmı sayılır.\nSokağa veya parka izinsiz afiş ve pankart asmak cezalıdır.",
            "tabela reklam afis pankart brosur totem|ilan vergi|ilan ve reklam|tabela vergi|reklam vergi|tabela as|isikli levha", "ilan as",
            links = listOf(centre, state),
        ),
        AskEntry(
            AskGroup.SHOP, "Kaldırıma masa veya ürün koymak", "Dükkânın önüne masa koyabilir miyim?",
            "Kaldırım, yol ve meydan herkesindir: masa, sandalye, tezgâh veya ürün koymak için belediyeden yazılı izin alınır ve işgal harcı ödenir. İzinsiz kullanımda zabıta ceza keser; harç yine alınır.",
            "isgal isgaliye|masa koy|masa sandalye|kaldirima masa|onune masa|kaldirima koy|tezgah koy|kaldirim kullan", "masa sandalye kaldirim izin",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.SHOP, "Pazarda yer almak", "Pazarda tezgâh açmak istiyorum, nasıl yer alırım?",
            "Semt pazarındaki yerleri belediye verir. Evrakı Zabıta hazırlar, kararı Encümen alır; yer devri de aynı yoldan yapılır. Yerlerin en az yüzde yirmisi kendi ürününü satan üreticilere ayrılır. Boş yer olup olmadığını ve istenen belgeleri çağrı merkezinden Zabıta’ya sorun.",
            "pazarci pazarcilik|pazarda tezgah|pazarda yer|pazar tezgah|pazar yeri al|pazarda satis|pazar yeri devir|pazarda sat|uretici pazar", "tezgah pazar",
            links = listOf(centre, GuideLink("Semt pazarları", Routes.MARKETS)),
        ),
        AskEntry(
            AskGroup.SHOP, "Seyyar satış", "Sokakta seyyar satış yapabilir miyim?",
            "Belediyenin yazılı izni olmadan cadde, sokak ve kaldırımda satış yapılamaz; zabıta engeller ve ceza keser. İzin verilip verilmediğini ve koşullarını Zabıta’ya sorun. Düzenli satış için semt pazarında yer istemek de bir yoldur.",
            "seyyar isporta|sokakta sat|sokak satici|gida araci|karavan satis|foodtruck", "satici",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.SHOP, "Kapanış saati ve canlı müzik", "İş yerinde canlı müzik için izin gerekir mi?",
            "Evet. Müzik için ruhsattan ayrı bir müzik yayın izni alınır ve iş yerinde bulundurulur. Kahvehane, bar gibi umuma açık yerlerin açılış ve kapanış saatlerini Belediye Encümeni belirler.",
            "|canli muzik|muzik yayin|muzik izn|kapanis saat|acilis saat|kacta kapatmali|kaca kadar acik kalabilir", "muzik",
            links = listOf(centre),
        ),
        // Taxes and debts
        AskEntry(
            AskGroup.TAX, "Borç sorgulama", "Belediyeye borcum var mı, nasıl öğrenirim?",
            "Borcunuzu iki yerden görebilirsiniz: belediyenin e-Belediye sayfası veya e-Devlet’teki Kestel Belediyesi hizmetleri. e-Devlet’te geçmiş ödemeleriniz ve bildirimleriniz de görünür. Su borcu belediyede değil, BUSKİ’dedir.",
            "|borc sorgu|borcum var|borcum ne kadar|borcum kac|borc ogren|borcumu ogren|borcumu gor|ne kadar borc", "borc",
            links = listOf(state, GuideLink("Borç öde", Asker.PAY)),
        ),
        AskEntry(
            AskGroup.TAX, "Emlak vergisi oranları", "Emlak vergisi nasıl hesaplanır?",
            "Vergi, taşınmazın vergi değeri üzerinden hesaplanır. Büyükşehirlerde yıllık oranlar:\n• Konut: binde 2\n• Öteki binalar: binde 4\n• Arsa: binde 6\n• Arazi: binde 2\nİlk taksit Mart–Mayıs arasında, ikincisi Kasım’da ödenir. Son günden sonra gecikme zammı eklenir.",
            "|emlak vergisi nasil hesap|vergi oran|vergisi oran|emlak vergisi kac|vergisi ne kadar|vergi hesap|vergisi hesap|binde kac", "emlak vergi hesap",
            links = listOf(GuideLink("Borç öde", Asker.PAY), GuideLink("Arsa rayiç değeri", "$STATE-arsa-rayic-degeri-sorgulama-v2")),
        ),
        AskEntry(
            AskGroup.TAX, "Emlak vergisinde indirim", "Emekliler emlak vergisi öder mi?",
            "Kanun bazı kişiler için konut vergisinin sıfıra indirilmesine izin verir: geliri olmayanlar, geliri yalnızca emekli aylığı olanlar, gaziler, engelliler ve şehitlerin dul ve yetimleri.\nKoşul: Türkiye’de brüt 200 metrekareyi geçmeyen tek bir eviniz olmalı ve ev yazlık gibi dönemlik kullanılmamalı.\nİndirim için belediyeye başvurun; güncel koşulları ve formu oradan sorun.",
            "|vergi muaf|vergisi muaf|vergiden muaf|muafiyet|vergi indirim|vergisi indirim|emekli vergi|emekli emlak|emekliler emlak|emekli indirim|vergi odemez|engelli vergi|engelli emlak|vergisi oder mi|vergi oder mi|emekliler vergi", "emekli emlak indirim gazi",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.TAX, "Borcu taksitlendirme", "Borcumu taksitle ödeyebilir miyim?",
            "Belediyeye olan borcunuz için e-Devlet’te borç yapılandırma başvurusu var. Hangi borçların yapılandırıldığını ve koşulları başvurudan önce çağrı merkezinden sorabilirsiniz.",
            "yapilandir taksitlendir|borc taksit|borcumu taksit|taksitle ode|borc yapiland|icra", "taksit borc",
            links = listOf(GuideLink("Borç yapılandırma, e-Devlet’te", "$STATE-kendi-borc-yapilandirma-basvurusu"), centre),
        ),
        AskEntry(
            AskGroup.TAX, "Çevre temizlik vergisi", "Çevre temizlik vergisi nasıl ödenir?",
            "Konutlarda bu vergi su faturasının içindedir; ayrıca bir şey yapmazsınız. İş yerlerinde belediyeye ödenir ve binayı kullanan kişi sorumludur; kiracıysanız vergi sizindir.",
            "|cevre temizlik|cop vergi|temizlik vergi", "",
            links = listOf(GuideLink("Borç öde", Asker.PAY), centre),
        ),
        AskEntry(
            AskGroup.TAX, "Rayiç değer ve beyan", "Arsanın rayiç değerini nereden öğrenirim?",
            "Arsa rayiç değeri, emlak beyanınız ve bildirim suretiniz e-Devlet’ten görülür. Tapu, miras veya mahkeme için bir kurum onaylı belge isterse belediyeye başvurun.",
            "rayic|emlak beyan sure|beyan sorgu|bildirim suret|sicil no|sicil numara|emlak degeri", "deger beyan",
            links = listOf(GuideLink("Arsa rayiç değeri", "$STATE-arsa-rayic-degeri-sorgulama-v2"), GuideLink("Bildirim sureti", "$STATE-emlak-vergisi-bildirim-sureti-sorgu"), GuideLink("Beyan sorgulama", "$STATE-beyan-sorgulama-v2")),
        ),
        // Houses, zoning, building
        AskEntry(
            AskGroup.BUILD, "Yapı ruhsatı belgeleri", "Yapı ruhsatı için hangi belgeler gerekir?",
            "Belgeler tamsa belediye ruhsatı en geç 30 gün içinde verir; eksik varsa 15 gün içinde yazıyla bildirir. Ruhsat alınca inşaata iki yıl içinde başlanır ve beş yıl içinde bitirilir. Zemin etüdü ve ruhsat için belediyenin çevrim içi formları var.",
            "|yapi ruhsati icin hangi|ruhsat belge|ruhsat evrak|insaat ruhsati icin hangi|insaat ruhsati kac gun|ruhsat kac gun|insaat ruhsati sure|ruhsat sure", "ruhsat insaat belge",
            papers = listOf("Dilekçe", "Tapu", "Mimari proje", "Statik proje", "Elektrik ve tesisat projeleri", "Kroki"),
            links = listOf(GuideLink("Yapı ruhsatı başvurusu", ExternalSites.BUILDING_PERMIT), GuideLink("Zemin etüdü başvurusu", ExternalSites.SOIL_REPORT), life("insaat", "İnşaatın adımları")),
        ),
        AskEntry(
            AskGroup.BUILD, "Ruhsatsız yapılabilecek onarımlar", "Boya, badana veya çatı onarımı için ruhsat gerekir mi?",
            "Hayır. Sıva, boya, badana, oluk, doğrama, döşeme ve tavan kaplaması, elektrik ve su tesisatı tamiri, çatı onarımı ve kiremit aktarma ruhsat istemez.\nTaşıyıcıya dokunan işler (kolon, kiriş, perde duvar kesmek), kat çıkmak veya balkonu kapatıp alan büyütmek için önce belediyeye sorun. Dış cephe rengini ve kaplamasını belirleme yetkisi belediyededir.",
            "boya badana siva kiremit mantolama|cati onar|cati tamir|catiyi onar|balkon kapat|duvar yik|kolon kes|ev tamir|dis cephe|ruhsatsiz onar", "ruhsat onarim tamir tadilat",
            links = listOf(centre, life("insaat", "Tadilatın adımları")),
        ),
        AskEntry(
            AskGroup.BUILD, "Yapı kullanma izni (iskân)", "İskân nasıl alınır?",
            "Bina bitince oturmak için yapı kullanma izni gerekir. Yapı ruhsatına ve projesine uygunsa belediye başvuruyu en geç 30 gün içinde sonuçlandırır. Yapının bir bölümü bittiyse yalnız o bölüm için de istenebilir. Önce iş bitirme randevusu alın.",
            "iskan|iskan|yapi kullanma|oturma izni|oturma ruhsat|is bitirme", "",
            links = listOf(GuideLink("İş bitirme randevusu", ExternalSites.COMPLETION_VISIT), centre),
        ),
        AskEntry(
            AskGroup.BUILD, "Kaçak yapı", "Kaçak yapıyı nasıl bildiririm?",
            "Adresi ve fotoğrafıyla belediyeye bildirin. Ruhsatsız veya ruhsatına aykırı yapı mühürlenir ve inşaat durdurulur. Yapı sahibi bir ay içinde yapıyı ruhsata uygun hâle getirmezse yapı yıktırılabilir.\nYapınız mühürlendiyse bu bir aylık süreyi kaçırmamak için hemen belediyeye başvurun.",
            "kacak|kacak insaat|kacak yapi|kacak kat|kacak bina|izinsiz insaat|izinsiz yapi|ruhsatsiz yapi|ruhsatsiz insaat|ruhsatsiz bina|kat cikti|kat cikiyor|insaat muhur|yikim karar", "muhur",
            links = listOf(report, centre),
        ),
        AskEntry(
            AskGroup.BUILD, "Tehlikeli veya boş bina", "Yıkılmak üzere bir bina var, kime söylemeliyim?",
            "Hemen çağrı merkezini arayın; can tehlikesi varsa 112’yi. Belediye yapıyı tehlikeli bulursa sahibine en çok 30 gün süre verir. Sahibi gidermezse belediye yıkar ve masrafını sahibinden alır.",
            "metruk harabe|yikilacak bina|yikilmak uzere|tehlikeli bina|bos bina|eski bina|terk edilmis bina|tehlikeli yapi", "bina yikil",
            links = listOf(centre, report),
        ),
        AskEntry(
            AskGroup.BUILD, "Riskli yapı ve kentsel dönüşüm", "Binam depreme dayanıklı mı, nasıl öğrenirim?",
            "Riskli yapı tespitini, lisanslı kuruluşlara ev sahiplerinden biri yaptırabilir; ücretini başvuran öder. Riskli çıkarsa sonuç tapuya işlenir, binaya asılır ve muhtarlıkta 15 gün ilan edilir. Bu sürede itiraz edilebilir. Kira yardımı gibi destekler Kentsel Dönüşüm Başkanlığı’nın işidir.",
            "|kentsel donus|riskli yapi|riskli bina|depreme dayan|deprem test|karot|binam saglam|bina saglam|deprem risk", "dayanikli risk",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.BUILD, "Kapı numarası", "Kapı numarası nasıl alınır?",
            "Yeni bina, dükkân veya numarası olmayan ev için belediyenin numarataj formu doldurulur. Adresiniz kayıtlarda görünmüyorsa da aynı yere başvurun; elektrik, su ve adres bildirimi için bu numara gerekir.",
            "numarataj|kapi numara|bina numara|adres belgesi|numara levha|adresim gorunmuyor|adres kayitli degil", "",
            links = listOf(GuideLink("Numarataj başvurusu", ExternalSites.HOUSE_NUMBER), centre),
        ),
        AskEntry(
            AskGroup.BUILD, "Askıdaki imar planı", "İmar planına nasıl itiraz edilir?",
            "Onaylanan plan bir ay ilan edilir. Bu bir ay içinde belediyeye dilekçeyle itiraz edebilirsiniz; itirazı Belediye Meclisi karara bağlar. Askıdaki planlar uygulamada da görünür.",
            "|imar plan|askidaki plan|plana itiraz|planina itiraz|askiya cik|plan degis|aski ilan", "plan itiraz imar",
            links = listOf(GuideLink("Askıdaki planlar", Routes.news(NewsTab.PLANS)), centre),
        ),
        AskEntry(
            AskGroup.BUILD, "Kamulaştırma", "Arsam kamulaştırılıyor, ne yapmalıyım?",
            "İdare önce satın almayı dener ve size resmî bir yazı gönderir. Yazı elinize geçtikten sonra 15 gün içinde başvurursanız bedel için görüşme yapılır. Anlaşma olmazsa bedeli mahkeme belirler. Yolu veya tesisi hangi kurum yapıyorsa kamulaştırmayı o yapar: belediye, Büyükşehir, BUSKİ ya da Karayolları.",
            "kamulastir istimlak|yol gecti|yol geciyor", "arsa tapu",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.BUILD, "Asansör", "Asansör ruhsatını kim verir?",
            "Asansörün projesini belediye onaylar, montaj bitince yerinde kontrol edip işletme ruhsatını verir. Bozuk veya tehlikeli asansörü önce bina yönetimine, düzelmezse belediyeye bildirin.",
            "asansor", "", links = listOf(centre),
        ),
        // Aid and health
        AskEntry(
            AskGroup.AID, "Kimler yardım alabilir?", "Belediyeden kimler yardım alabilir?",
            "Kestel’de oturan veya okuyan ve geliri düşük olanlar; engelliler, yaşlılar, öğrenciler, asker ve şehit aileleri ile afet görenler başvurabilir.\nVerilebilen yardımlar: gıda, giysi, yakacak, ev eşyası, kırtasiye, tıbbi cihaz, elektrik, su ve gaz faturası, kira ve barınma, ev onarımı, ev temizliği ve kişisel bakım.\nKoşulları taşımak yardımın kesin verileceği anlamına gelmez; kararı kurul verir.",
            "|kimler yardim|yardim alabilir|hangi yardim|yardim cesit|yardim sart|kira yardim|fatura yardim|komur yardim|yakacak yardim|odun yardim|esya yardim|giysi yardim|kiyafet yardim|ne yardim|kirtasiye yardim", "yardim komur yakacak odun",
            links = listOf(centre, GuideLink("Belediyenin destekleri", Routes.SUPPORT)),
        ),
        AskEntry(
            AskGroup.AID, "Sosyal yardım başvurusu", "Yardım başvurusunda hangi belgeler istenir?",
            "Dilekçeyle belediyeye gidin, postayla gönderin veya çağrı merkezini arayın. Sosyal çalışma görevlisi evinize gelir; kurul en az iki haftada bir toplanıp karar verir. Size uymayan belge istenmez. Evde bakım, kişisel bakım, sıcak yemek ve ikinci el giysi için inceleme dışında belge aranmaz.",
            "|yardim icin hangi|yardim belge|yardim evrak|yardim basvurusunda|yardim basvurusu icin|fakirlik belge|fakir belge|yardim dilekce", "belge evrak yardim",
            papers = listOf("Dilekçe", "Fakirlik belgesi", "Gelir veya SGK kaydı", "Tapu ve araç kaydı", "Sosyal Yardımlaşma Vakfı yazısı", "Öğrenciyse öğrenci belgesi", "Engelliyse sağlık kurulu raporu"),
            links = listOf(centre, GuideLink("Devletin sosyal yardımı", ExternalSites.SOCIAL_SUPPORT)),
        ),
        AskEntry(
            AskGroup.AID, "Bir komşu için yardım istemek", "İhtiyacı olan komşumu bildirebilir miyim?",
            "Evet. Yardıma ihtiyacı olan birini komşusu veya mahallenin muhtarı da belediyeye bildirebilir. Adını ve adresini verin; görevliler evine gidip bakar.",
            "|komsum ihtiyac|komsumun ihtiyac|komsum yardim|komsumu bildir|baskasi icin yardim|yardima muhtac|yalniz yasayan", "komsu",
            links = listOf(centre, GuideLink("Muhtarlıklar", Routes.MUKHTARS)),
        ),
        AskEntry(
            AskGroup.AID, "Engelliler için", "Engelliler hangi haklardan yararlanır?",
            "• Belediyenin sosyal yardımları, tıbbi cihaz desteği ve evde bakımı.\n• Hastaneye ücretsiz gidiş dönüş için hasta nakil aracı.\n• En az yüzde 40 engelli raporu olanlara şehir içi toplu taşıma ücretsizdir; ağır engellinin yanındaki bir kişi de ücret ödemez.\n• Koşulları taşıyanlara emlak vergisinde indirim.",
            "|engelli hak|engelliler|engelli kart|tekerlekli sandalye|engelli arac|engelli icin|engelli yardim", "engelli",
            links = listOf(GuideLink("Belediyenin destekleri", Routes.SUPPORT), centre),
        ),
        AskEntry(
            AskGroup.AID, "Öğrenci desteği, burs ve yurt", "Öğrenciler için destek var mı?",
            "Öğrenciler belediyenin sosyal yardımlarına ve kırtasiye desteğine başvurabilir; öğrenci belgesi istenir. Otobüs kartı için ayrı bir form var. Devletin burs, kredi ve yurt başvuruları belediyede değil, e-Devlet’te Gençlik ve Spor Bakanlığı’ndadır.",
            "burs yurt yurdu|ogrenci yurd|ogrenci destek|ogrenciler icin|ogrenci yardim|ogrencilere|kirtasiye", "ogrenci",
            links = listOf(GuideLink("Öğrenci otobüs kartı", ExternalSites.BUS_PASS), centre),
        ),
        AskEntry(
            AskGroup.AID, "Kreş", "Belediyenin kreşi var mı?",
            "Uygulamada belediyenin kreşi hakkında bir bilgi yok; güncel durumu çağrı merkezi söyler. Çocuklar için atölyeler kurslar ekranında, devletin anaokulları haritada.",
            "kres|gunduz bakim|cocuk bakim", "",
            links = listOf(centre, GuideLink("Kurslar", Routes.COURSES), GuideLink("Okullar haritada", Routes.cityMap(MapLink.kind(SpotKind.SCHOOL)))),
        ),
        AskEntry(
            AskGroup.AID, "Aşı, tahlil ve kan bağışı", "Aşı için nereye gidilir?",
            "Aşı, tahlil, reçete ve rapor için aile hekiminize gidin. Hastane randevusu 182’den alınır. Kan bağışını Türk Kızılay alır. Kuduz şüphesi varsa beklemeden hastaneye gidin.",
            "tahlil recete|asi icin|asi icin nereye|asi nere|asi ol|asi yap|asisi|kan bagis|kan ver|hastane randevu|mhrs|asi takvim", "",
            links = listOf(GuideLink("Hastane randevusu: 182", "tel:182"), GuideLink("Sağlık yerleri", Routes.cityMap(MapLink.kind(SpotKind.HEALTH)))), listed = false,
        ),
        // Zabıta and complaints
        AskEntry(
            AskGroup.GUARD, "Zabıta neye bakar?", "Zabıtaya hangi konularda başvurulur?",
            "• Ruhsatsız iş yerleri ve seyyar satıcılar\n• Kaldırım ve yol işgali\n• Etiketsiz veya bozuk ürün, eksik tartı\n• Ev ve iş yerinden gelen gürültü\n• Sokağa çöp, moloz veya izinsiz afiş\n• Etrafı açık kuyu ve tehlikeli arsa\n• Kayıp eşya\nKavga, hırsızlık ve can güvenliği polisin işidir: 112.",
            "zabita|zabitaya hangi|zabita ne", "",
            links = listOf(centre, GuideLink("Nöbetçi zabıta", ExternalSites.GUARD), report),
        ),
        AskEntry(
            AskGroup.GUARD, "Gürültü", "Komşum çok gürültü yapıyor, ne yapmalıyım?",
            "Ev veya iş yerinden gelen gürültüde zabıta da polis de ceza kesebilir. Gündüz belediyeyi, gece veya tartışma çıkabilecek bir durumda 112’yi arayın. Apartmanda ayrıca bina yönetimine yazılı bildirin. Saatleri not etmek işinizi kolaylaştırır.",
            "gurultu|yuksek ses|ses yap|cok ses|muzik sesi|matkap", "komsu",
            links = listOf(centre, GuideLink("Acil: 112", "tel:112")),
        ),
        AskEntry(
            AskGroup.GUARD, "Bozuk ürün, fiyat ve tartı", "Aldığım ürün bozuk çıktı, kime şikâyet edilir?",
            "Etiketsiz ürün, kasada farklı fiyat ve eksik tartıyı zabıtaya bildirin; fişinizi saklayın. Bozuk gıda için Alo Gıda 174, para iadesi ve ayıplı mal için Tüketici Hakem Heyeti’ne başvurulur.",
            "etiket|bozuk urun|urun bozuk|aldigim urun|urunu iade|bozuk gida|eksik tart|eksik gram|pahali sat|fahis|fiyat farkli|tuketici|son kullanma", "fiyat urun",
            links = listOf(GuideLink("Alo Gıda: 174", "tel:174"), centre),
        ),
        AskEntry(
            AskGroup.GUARD, "Kayıp eşya", "Eşyamı kaybettim, nereye sorabilirim?",
            "Sokakta bulunan eşyalara Zabıta bakar; çağrı merkezinden bağlanın. Otobüste veya metroda unuttuysanız Büyükşehir’i arayın. Kimliğinizi kaybettiyseniz yenisi için nüfus müdürlüğünden randevu alın.",
            "|kayip esya|esyami kaybet|esya kaybet|cuzdanimi|cuzdan kaybet|cantami|telefonumu kaybet|otobuste unut|anahtarimi|buldugum esya|cuzdan bul|esya bul", "kaybettim unuttum",
            links = listOf(centre, GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600"), GuideLink("Alo Nüfus: 199", "tel:199")),
        ),
        AskEntry(
            AskGroup.GUARD, "Terk edilmiş araç", "Sokakta terk edilmiş bir araç var, ne yapmalıyım?",
            "Yerini ve plakasını fotoğrafla birlikte belediyeye bildirin. Kullanılmaz hâldeki aracı sokağa bırakmak yasaktır; kaldırma masrafı sahibinden alınır. Evinizin önünü kapatan bir araç için 112’den trafik ekibi isteyin.",
            "|terk edilmis arac|terk edilmis araba|terk edilmis bir ara|hurda arac|hurda araba|yillardir duran ara|garajimin onu|evimin onune park|yanlis park|cekici", "arac araba terk",
            links = listOf(report, centre),
        ),
        // Cleaning and environment
        AskEntry(
            AskGroup.CLEAN, "Eski eşya ve mobilya", "Eski koltuğumu nasıl atabilirim?",
            "Sokağa bırakmayın; çağrı merkezini arayıp alınacağı günü öğrenin. Temizlik İşleri koltuk, dolap, buzdolabı gibi büyük eşyayı toplar, kullanılabilir olanı ihtiyacı olana verir. Belirlenen günün dışında sokağa eşya bırakmanın cezası var.",
            "koltuk mobilya cekyat dolap buzdolabi|eski esya|esya at|esya bagis|esya ver|eski yatak|beyaz esya", "eski at",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.CLEAN, "Moloz ve inşaat atığı", "Molozu nereye dökebilirim?",
            "Moloz yalnız gösterilen yere dökülür. Yola, dereye veya boş arsaya dökenden hem ceza hem temizleme masrafı alınır. Tadilata başlamadan çağrı merkezini arayıp döküm yerini ve taşıma koşullarını öğrenin.",
            "moloz hafriyat|insaat atig|insaat atik|insaat cop", "dok",
            links = listOf(centre, GuideLink("Kaçak dökümü bildir", Routes.REQUEST)),
        ),
        AskEntry(
            AskGroup.CLEAN, "Geri dönüşüm, pil ve atık yağ", "Atık pil ve yağları nereye verebilirim?",
            "Belediye ambalaj atığını (kâğıt, cam, plastik, metal), atık pili, elektronik eşyayı, bitkisel atık yağı ve eski lastiği ayrı toplar. Yağı lavaboya dökmeyin; şişede biriktirin. En yakın toplama noktasını ve alım gününü çağrı merkezi söyler.",
            "pil lastik ambalaj plastik|geri donus|atik yag|kizartma yag|elektronik atik|atik pil|kagit topla|cam kumbara|sifir atik", "atik",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.CLEAN, "Çöp konteyneri", "Sokağımıza çöp konteyneri istiyoruz",
            "Yeni konteyner, onarım, yer değiştirme ve yıkama isteğinizi belediyeye bildirin. Yerini haritada işaretleyip fotoğraf eklerseniz ekip kolay bulur.",
            "konteyner|cop kutusu|cop kova|cop bidon", "",
            links = listOf(GuideLink("İstek gönder", Routes.REQUEST), centre),
        ),
        AskEntry(
            AskGroup.CLEAN, "Ağaç budama ve kesme", "Ağaç budatmak için kime başvurulur?",
            "Yol, kaldırım ve parktaki ağaçları Park ve Bahçeler Müdürlüğü budar; çürüyen ve devrilmek üzere olanları keser. Fotoğrafıyla bildirin. Kendi bahçenizdeki bir ağacı kesmeden önce de izin gerekip gerekmediğini sorun. Elektrik teline değen dal için 186’yı arayın.",
            "budama budat|agac kes|agac buda|agac dal|agaci kes|dallar|agac tehlike", "agac",
            links = listOf(report, centre),
        ),
        AskEntry(
            AskGroup.CLEAN, "Park ve çocuk oyun alanı", "Parktaki kırık oyuncağı kime bildirmeliyim?",
            "Parkların temizliği, sulaması ve oyun araçlarının onarımı Park ve Bahçeler Müdürlüğü’nün işidir. Kırık salıncak veya bank için fotoğraflı bildirim yapın; çocuklar için tehlikeliyse arayın. Mahallenize yeni park isteği de aynı yoldan iletilir.",
            "salincak|cocuk park|oyun park|oyun alan|parktaki|park istiyoruz|parkta|oyuncak kir|kirik oyuncak|kirik bank|yeni park", "park",
            links = listOf(report, centre),
        ),
        AskEntry(
            AskGroup.CLEAN, "Fidan ve ağaç dikme", "Belediye fidan veriyor mu?",
            "Belediyenin sürekli bir fidan dağıtımı duyurusu uygulamada görünmüyor; dönemlik kampanyalar duyurularda çıkar. Mahallenize ağaç dikilmesi için istek gönderebilirsiniz.",
            "fidan|agac dik|hobi bahce|bostan", "",
            links = listOf(GuideLink("Duyurular", Routes.news(NewsTab.ANNOUNCEMENTS)), centre), listed = false,
        ),
        // Getting around
        AskEntry(
            AskGroup.ROAD, "65 yaş üstü ücretsiz ulaşım", "65 yaş üstüne otobüs ücretsiz mi?",
            "Evet. 65 yaş ve üzeri Türk vatandaşları şehir içi otobüs, metro ve tramvaya ücretsiz biner. 60–65 yaş arasında indirim yapılıp yapılmadığı şehre göre değişir. Kart işlemleri Bursa’da Büyükşehir’in ulaşım şirketi Burulaş’tadır; belgeleri oradan sorun.",
            "|65 yas|altmis bes yas|60 yas|yasli kart|yaslilar otobus|ucretsiz otobus|ucretsiz kart|emekli kart|otobus bedava|yaslilara otobus", "ucretsiz yas otobus",
            links = listOf(GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600"), GuideLink("Ulaşım", Routes.TRANSPORT)),
        ),
        AskEntry(
            AskGroup.ROAD, "Yol ve kaldırım kimin işi?", "Bozuk yolu belediye mi Büyükşehir mi yapar?",
            "Mahalle içindeki sokak ve kaldırımlar ilçe belediyesinindir. Büyükşehir ana cadde, bulvar ve mahalleleri bağlayan yollara, şehirler arası yola ise Karayolları bakar. Hangisi olduğunu bilmiyorsanız yine de bildirin; belediye doğru yere yönlendirir.",
            "|kim yapar|yolu kim|yol kimin|buyuksehir mi|hangi belediye|yolu belediye|yol yapim|asfalt ne zaman|yol ne zaman", "yol",
            links = listOf(report, centre),
        ),
        AskEntry(
            AskGroup.ROAD, "Sokağı düğün için kapatmak", "Düğün için sokağı kapatabilir miyim?",
            "İzinsiz kapatılamaz. Günü, saati ve sokağı yazıp önceden belediyeye başvurun; trafik için polisin de haberi olmalıdır. Kapalı salon düşünürseniz belediyenin salonlarının boş günlerine bakın.",
            "|sokagi kapat|sokak kapat|sokak dugun|sokakta dugun|yolu kapat|cadir kur|dugun icin sokag|sokak etkinli", "sokak kapat",
            links = listOf(centre, GuideLink("Salon takvimi", Routes.HALLS)),
        ),
        AskEntry(
            AskGroup.ROAD, "Bisiklet, hız kesici ve trafik işareti", "Sokağımıza hız kesici konabilir mi?",
            "İsteğinizi yeri ve nedeniyle yazın; okul önü gibi bir gerekçe varsa belirtin. Trafik düzenine ve bisiklet yollarına Büyükşehir karar verir, belediye mahalle isteğini oraya iletebilir.",
            "bisiklet kasis tumsek|hiz kesici|trafik levha|trafik isaret|trafik isigi|trafik lamba|yaya gecidi|ayna istiyoruz", "trafik",
            links = listOf(GuideLink("İstek gönder", Routes.REQUEST), GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600")),
        ),
        AskEntry(
            AskGroup.ROAD, "Taksi", "Taksi durağı nerede?",
            "Taksilere izni Büyükşehir verir; uygulamada durak listesi yok. Telefonunuzun haritasında “taksi” diye arayın. Bir taksiyi şikâyet edecekseniz plakasını not edip Büyükşehir’i arayın.",
            "taksi|taksi durag|taksi cagir", "", links = listOf(GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600"), GuideLink("Otobüsler", Routes.TRANSPORT)), listed = false,
        ),
        // Animals
        AskEntry(
            AskGroup.PETS, "Hayvan sahiplenme", "Köpek sahiplenmek için ne gerekir?",
            "Belediyenin hayvan bakımevinde bir sahiplenme formu doldurulur, veteriner hekim onaylar ve hayvan pasaportuyla size verilir. Apartmanda oturuyorsanız köpek için yöneticiden izin belgesi istenir. Altı aylıktan küçük yavrunun kısırlaştırılması için gün verilir.",
            "|sahiplenmek icin|sahiplenme sart|sahiplenme belge|kopek sahiplenmek icin|kedi sahiplenmek icin|apartmanda kopek", "sahiplen",
            links = listOf(GuideLink("Yuva arayanlar", Routes.ANIMALS), centre),
        ),
        AskEntry(
            AskGroup.PETS, "Mikroçip ve kayıt", "Köpeğime çip taktırmak zorunlu mu?",
            "Evet. Kedi ve köpek sahipleri hayvanını dijital kimlikle (mikroçip) kaydettirmek zorundadır. Bunun için bir veteriner hekime veya İlçe Tarım ve Orman Müdürlüğü’ne başvurun. Hayvanın verdiği zarardan sahibi sorumludur; sokağa bırakmak yasaktır.",
            "mikrocip|cip tak|cip zorunlu|hayvan kayit|kopek kayit|kedi kayit|hayvan pasaport", "cip",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.PETS, "Hayvanıma bakamıyorum", "Köpeğime artık bakamıyorum, ne yapmalıyım?",
            "Sokağa bırakmayın. Belediyenin hayvan bakımevi, sahibi ölen veya sahibi bakamayacağını bildiren kedi ve köpekleri kabul eder ve yeni yuva arar. Önce çağrı merkezini arayın.",
            "|bakamiyorum|bakamayacagim|hayvan birak|kopegimi birak|kedimi birak|hayvanimi birak|barinaga ver|sahibi oldu", "bakam",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.PETS, "Saldırgan sokak köpeği", "Sokakta saldırgan bir köpek var, kime bildirmeliyim?",
            "Uzak durun, koşmayın. Çağrı merkezine yeri tarif edin; ekip hayvanı bakımevine götürür. Saldırı sürüyorsa 112’yi arayın. Isırılırsanız yarayı su ve sabunla yıkayıp beklemeden hastaneye gidin.",
            "saldirgan|basibos|kopek saldir|kopekler saldir|kopek suru|kopek kovala|kopekten kork|sokak kopekleri", "kopek",
            links = listOf(centre, GuideLink("Acil: 112", "tel:112")),
        ),
        // The municipality and one's rights
        AskEntry(
            AskGroup.RIGHTS, "Dilekçe ve cevap süresi", "Belediye dilekçeme kaç günde cevap verir?",
            "Dilekçe ve şikâyetlere en geç 30 gün içinde cevap verilir. Adınız, adresiniz ve imzanız bulunmalıdır. Teslim ederken evrak numarasını alın; başvurunuzu bu numarayla sorarsınız.\nCevap gelmezse veya memnun kalmazsanız aynı konuyu CİMER’e de yazabilirsiniz.",
            "dilekce cimer|kac gunde cevap|cevap gelmedi|cevap vermiyor|cevap sure|basvurum ne oldu|sikayetim ne oldu|evrak takip|evrak numara", "cevap basvuru",
            links = listOf(GuideLink("Gönderdiklerim", Routes.SENT), centre),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Bilgi edinme hakkı", "Belediyeden bilgi ve belge nasıl istenir?",
            "Bilgi edinme başvurusunu herkes yapabilir. Belediye 15 iş günü içinde cevap verir; başka bir birimden bilgi gerekiyorsa süre 30 iş gününe çıkabilir. Başvuru belediyenin kendi sayfasında veya dilekçeyle yapılır.",
            "|bilgi edinme|bilgi edin|bilgi ve belge|belge iste|bilgi iste|bilgi alma hak", "",
            links = listOf(GuideLink("Bilgi edinme", ExternalSites.INFO_ACCESS)),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Meclis toplantıları", "Meclis toplantısını izleyebilir miyim?",
            "Evet, toplantılar halka açıktır. Belediye Meclisi her ayın ilk haftasında toplanır; gündem önceden duyurulur. Bir konunun görüşülmesini istiyorsanız meclis üyelerine veya belediyeye yazabilirsiniz.",
            "|meclis toplan|meclisi izle|meclise katil|meclis ne zaman|meclis gundem|meclis nerede", "meclis",
            links = listOf(GuideLink("Meclis kararları", "${ExternalSites.SITE}/mecliskararlari"), GuideLink("Meclis üyeleri", "${ExternalSites.SITE}/meclisuyeleri")),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Belediye mi, Büyükşehir mi?", "Hangi iş belediyenin, hangisi Büyükşehir’in?",
            "Kestel Belediyesi: çöp, mahalle yolu ve kaldırımı, park, iş yeri ruhsatı, yapı ruhsatı, emlak vergisi, nikâh, zabıta, sosyal yardım.\nBüyükşehir: otobüs ve metro, ana yollar, itfaiye, mezarlıklar, su ve kanal (BUSKİ).\nNüfus, tapu, okul, hastane ve polis belediyenin değil, devlet kurumlarının işidir.",
            "|hangi is beledi|buyuksehir neye|buyuksehir ne is|belediye neye|belediye ne is|belediye neler yap|belediyenin gorev|belediye gorev|neye bakar|neler sorabilirim|ne sorabilirim", "gorev buyuksehir",
            links = listOf(centre, GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600")),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Gönüllü olmak ve bağış", "Belediyede gönüllü olabilir miyim?",
            "Evet; belediyenin sosyal yardım çalışmalarında gönüllülere yer vardır. Bağış yapmak veya kullanılabilir eşya vermek için de önce çağrı merkezini arayın. Sizden belediye adına elden para isteyen olursa vermeyin ve belediyeye sorun.",
            "gonullu bagis hayirsever|yardim etmek istiyorum|bagis yap", "",
            links = listOf(centre),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Belediyenin yapmadığı işler", "İnternetim yok, belediye bakar mı?",
            "Bu iş belediyenin değil. İnternet, telefon ve kargo için ilgili şirketi arayın. Bankamatik, benzinlik ve benzeri yerleri telefonunuzun haritasında bulabilirsiniz.",
            "kargo atm bankamatik benzinlik benzin wifi postane|internet yok|internet cek|internetim|telefon cek", "",
            links = listOf(GuideLink("Telefon rehberi", Routes.PHONES)), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Umumi tuvalet", "Umumi tuvalet nerede?",
            "Uygulamada tuvaletlerin listesi yok; açık olanları çağrı merkezi söyler. Camilerin tuvaletleri de kullanılabilir.",
            "tuvalet wc lavabo", "", links = listOf(centre, GuideLink("Camiler haritada", Routes.cityMap(MapLink.kind(SpotKind.WORSHIP)))), listed = false,
        ),
    )

    fun of(question: String): AskEntry? = ALL.firstOrNull { it.question == question }
}
