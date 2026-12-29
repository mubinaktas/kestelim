package app.kestelim.web.ui

import androidx.compose.ui.graphics.vector.ImageVector
import app.kestelim.web.source.SpotKind

/** The subjects of "Kestelim’e Sor" to leaf through when one does not know what to ask (K-272). [first]: questions other parts answer. */
internal enum class AskGroup(val title: String, val icon: ImageVector, vararg val first: String) {
    SHOP("Dükkân ve iş yeri", Art.Work, "Dükkân açmak için ne yapmalıyım?"),
    TAX("Vergi ve borç", Art.Payment, "Borcumu nasıl öderim?"),
    BUILD("Ev, imar ve inşaat", Art.Construction, "İnşaat yapacağım, nereden başlamalıyım?", "Ev aldım, ne yapmalıyım?"),
    AID("Yardım ve sağlık", Art.Handshake, "Evde sağlık hizmeti nasıl alınır?", "Oğlum askerde, yardım var mı?"),
    FAMILY("Aile ve nüfus", Art.Rings, "Nikâh için ne lazım?", "Bebeğimiz oldu, ne yapmalıyız?", "Bir yakınım vefat etti, ne yapmalıyım?", "Taşındım, ne yapmalıyım?"),
    GUARD("Zabıta ve şikâyet", Art.Police, "Yol bozuk, nasıl şikâyet ederim?"),
    CLEAN("Temizlik ve çevre", Art.Landscape, "Çöpler ne zaman toplanıyor?"),
    ROAD("Ulaşım ve otopark", Art.Bus, "Bursa’ya hangi otobüs gider?"),
    PETS("Hayvanlar", Art.Pets, "Yaralı bir hayvan gördüm, ne yapmalıyım?"),
    RIGHTS("Belediye ve haklarım", Art.Building, "Belediyenin çalışma saatleri nedir?", "Belediyenin telefonu nedir?"),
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
            AskGroup.TAX, "Rayiç değer ve beyan", "Rayiç bedel belgesi nereden alınır?",
            "Rayiç bedel belgesi e-Devlet’te “Emlak Vergisi Bildirim Sureti (Rayiç Bedel)” adıyla alınır; belediyeye gitmeniz gerekmez. Orada görünmüyorsa veya tapu, miras ya da mahkeme için onaylı belge isteniyorsa kimliğinizle belediyeye başvurun. Arsanın birim değeri ve beyanınız da e-Devlet’tedir.",
            "rayic|emlak beyan sure|beyan sorgu|bildirim suret|sicil no|sicil numara|emlak degeri", "deger beyan",
            links = listOf(GuideLink("Rayiç bedel belgesi", "$STATE-emlak-vergisi-bildirim-sureti-sorgu"), GuideLink("Arsa rayiç değeri", "$STATE-arsa-rayic-degeri-sorgulama-v2"), GuideLink("Beyan sorgulama", "$STATE-beyan-sorgulama-v2")),
        ),
        AskEntry(
            AskGroup.TAX, "Son ödeme tarihleri", "Vergilerin son ödeme tarihi ne zaman?",
            "• Emlak vergisi: ilk taksit Mart–Mayıs arasında, ikincisi Kasım’da ödenir.\n• Çevre temizlik vergisi: konutlarda su faturasıyla ödenir. İş yerlerinde emlak vergisiyle aynı aylarda, iki taksittir.\n• İlan ve reklam (tabela) vergisi: tabela asılmadan önce beyan edilip ödenir. Her yıl süren tabelaların dönemini belediye belirler; bu yılın tarihini çağrı merkezinden öğrenin.\nTarih geçerse gecikme zammı eklenir.",
            "|son odeme|odeme tarih|vergi taksit|vergisi taksit|ne zaman oden|vergisi ne zaman|vergi ne zaman|vergiler ne zaman|taksit tarih|son gun|hangi ay oden|vergi hangi ay|vergisi hangi ay", "vergi",
            links = listOf(GuideLink("Borç öde", Asker.PAY), GuideLink("Önemli günler", Routes.DAYS), centre),
        ),
        AskEntry(
            AskGroup.TAX, "Makbuz ve borcu yoktur yazısı", "Ödediğim verginin makbuzunu nereden alırım?",
            "e-Devlet’teki Kestel Belediyesi borç işlemleri sayfasında borcunuzu ve ödemelerinizi görürsünüz. Tapu veya ihale için imzalı “borcu yoktur” yazısı istenirse belediyeye başvurun. Yanlış veya fazla ödediğinizi düşünüyorsanız makbuzla birlikte dilekçe verin.",
            "makbuz dekont|vergi makbuz|verginin makbuz|borcu yoktur|borcu yok yazi|borcu yok kagid|ilisik kes|fazla ode|yanlis ode|parami geri|para iade|vergi iade", "odeme borc",
            links = listOf(state, centre),
        ),
        // Houses, zoning, building
        AskEntry(
            AskGroup.BUILD, "İmar durumu sorgulama", "Arsamın imar durumunu nasıl öğrenirim?",
            "Belediyenin imar durumu sayfasında mahalleyi, ada ve parsel numarasını yazın; ne yapılabileceği, kat sayısı ve yola çekme mesafesi gibi bilgiler görünür. Ada ve parsel tapunuzda yazar. Bu sayfa bilgi içindir: satın almadan veya proje çizdirmeden önce belediyeden resmî imar durumu belgesi isteyin.",
            "|imar durum|imari var|imar sorgu|imarli mi|imar var mi|ada parsel|kac kat izin|kac kat cik", "imar arsa parsel",
            links = listOf(GuideLink("İmar durumu", ExternalSites.ZONING_STATUS), centre, life("insaat", "İnşaatın adımları")),
        ),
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
            AskGroup.AID, "Yaşlılar için", "Yaşlılara hangi destekler var?",
            "• Geliri düşük olanlar belediyenin sosyal yardımlarına başvurabilir: gıda, yakacak, tıbbi cihaz, ev temizliği ve kişisel bakım gibi.\n• Muayene, pansuman, iğne ve tansiyon ölçümü evde yapılabilir.\n• Hastaneye gidiş dönüş için ücretsiz hasta nakil aracı vardır.\n• 65 yaşından itibaren şehir içi toplu taşıma ücretsizdir.\n• Tek geliri emekli aylığı olanlar, koşulları taşıyorsa ev vergisinde indirim alır.",
            "|yaslilara|yaslilar icin|yasliya|yasli destek|yasli yardim|yasli hak|yasliyim|yasli hizmet|huzurevi|huzur evi", "yasli destek",
            links = listOf(GuideLink("Belediyenin destekleri", Routes.SUPPORT), life("bakim", "Evde sağlık ve hasta nakil"), centre),
        ),
        AskEntry(
            AskGroup.AID, "Zor durumda olanlar", "Şiddet görüyorum, kime başvurabilirim?",
            "Tehlike anında 112’yi arayın. Kadın, çocuk, yaşlı ve engelliler için danışma ve koruma hattı 183’tür; gün boyu açıktır. Sokakta kalan veya yemek bulamayan birini görürseniz yerini 112’ye ya da belediyeye bildirin.",
            "siddet evsiz istismar|siddet gor siginma|siginma ev|sokakta kal|sokakta yasayan|dovuyor|tehdit edil", "",
            links = listOf(GuideLink("Acil: 112", "tel:112"), GuideLink("Sosyal destek: 183", "tel:183"), centre),
        ),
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
        AskEntry(
            AskGroup.CLEAN, "Çöpün toplanmaması", "Çöpümüz alınmadı, ne yapmalıyım?",
            "Önce sokağınızın toplama saatini çağrı merkezinden öğrenin; saatler mahalleye göre değişir. Saat geçtiyse sokağınızı söyleyin veya fotoğrafla bildirin. Çöpü poşetleyip ağzını bağlayın ve saatinden çok önce sokağa bırakmayın.",
            "|cop alinma|copler alinma|copumuz alin|copumu al|cop toplanma|copler toplanma|copler topla|copumuz|cop birik|copler birik|cop gelme|cop kamyon", "cop",
            links = listOf(centre, report),
        ),
        AskEntry(
            AskGroup.CLEAN, "Yolda ölü hayvan", "Yolda ölü bir hayvan var, kim alır?",
            "Dokunmayın; yerini çağrı merkezine bildirin, belediye ekibi alır. Otoyolda veya çevre yolundaysa trafiği tehlikeye attığı için 112’ye de haber verin. Kulağında küpe veya tasma varsa söyleyin.",
            "|olu |olu bir hayvan|olu hayvan|olu kopek|olu kedi|hayvan olu|kopek olmus|kedi olmus|hayvan lesi|les var", "hayvan",
            links = listOf(centre, report), listed = false,
        ),
        AskEntry(
            AskGroup.CLEAN, "Su baskını ve tıkalı mazgal", "Yağmurda sokağı su basıyor, kime söylemeliyim?",
            "Yağmur suyu mazgalı ve kanal için BUSKİ’yi (185) arayın. Su eve giriyorsa veya biri mahsur kaldıysa 112’yi arayın. Elektrik panosuna su değiyorsa yaklaşmayın.",
            "mazgal logar rogar|su bas|sel bas|sokagi su|su tasi|kanal tas|kanal tik|kanalizasyon tik|gider tik|kanalizasyon", "yagmur kanal",
            links = listOf(GuideLink("Su ve kanal: 185", "tel:185"), GuideLink("Acil: 112", "tel:112"), centre),
        ),
        AskEntry(
            AskGroup.CLEAN, "Kar ve buzlanma", "Yolumuz kardan kapandı, kime haber vereyim?",
            "Mahalle içindeki sokaklar için belediyenin çağrı merkezini, ana yollar ve mahalle bağlantı yolları için Büyükşehir’i arayın. Hasta, gebe veya diyaliz hastası varsa bunu ilk söyleyin; acil durumda 112’yi arayın. Kendi kapınızın önündeki kaldırımı temizlemek de düşmeleri önler.",
            "|kar kure|kardan kapan|kar temiz|yol buz|yollar buz|buzlan|tuzlama|tuz atil|kar yuzunden|kar yolu kapa", "kar yol",
            links = listOf(centre, GuideLink("Büyükşehir: 0224 444 16 00", "tel:02244441600"), GuideLink("Acil: 112", "tel:112")),
        ),
        AskEntry(
            AskGroup.CLEAN, "Duvar yazısı ve izinsiz afiş", "Duvarımıza yazı yazmışlar, temizlenir mi?",
            "Fotoğrafını çekip yerini bildirin. İzinsiz afiş ve duvar yazısı yasaktır; yapan bulunursa hem ceza hem temizleme masrafı alınır. Hakaret veya tehdit içeriyorsa polise de haber verin.",
            "grafiti afis|duvar yazi|duvara yazi|duvarimiza yazi|ilan yapistir", "duvar yazi",
            links = listOf(report, centre), listed = false,
        ),
        // Getting around
        AskEntry(
            AskGroup.ROAD, "Yolda çukur veya bozuk kaldırım", "Yolda çukur var, nasıl bildiririm?",
            "Fotoğrafını çekin, yerini haritada işaretleyip gönderin; yol ve kaldırım işine Fen İşleri Müdürlüğü bakar. Araç veya yaya için tehlikeliyse beklemeden çağrı merkezini arayın. Ana cadde ve mahalleler arası yol Büyükşehir’in, su veya kanal kazısından kalan çukur BUSKİ’nindir (185).",
            "cukur|yol coktu|yol cok|kaldirim kir|kaldirim boz|kaldirim tas|yolda cukur|parke tas", "yol kaldirim",
            links = listOf(report, centre, life("sorun", "Bildirirken nelere bakılır?")),
        ),
        AskEntry(
            AskGroup.ROAD, "Sokak lambası", "Sokak lambası yanmıyor, kime bildirmeliyim?",
            "Cadde ve sokak lambalarına elektrik dağıtım şirketi bakar: 186’yı arayın. Direğin üzerindeki numarayı söylerseniz ekip kolay bulur; verilen kayıt numarasını saklayın. Parkın içindeki lamba için belediyeye fotoğraflı bildirim yapın. Açıkta kablo görürseniz yaklaşmayın, hemen 186’yı arayın.",
            "|sokak lamba|lambasi yan|lamba yan|aydinlatma yan|aydinlatma direg|sokak aydinlat|sokagimiz karanlik|sokak karanlik|parktaki lamba|parktaki aydinlat|direk devril|elektrik direg|acikta kablo", "lamba aydinlatma",
            links = listOf(GuideLink("Elektrik arıza: 186", "tel:186"), report, centre),
        ),
        AskEntry(
            AskGroup.ROAD, "Hatalı park eden araç", "Garajımın önüne park etmişler, ne yapmalıyım?",
            "Yolu, kaldırımı veya garaj girişini kapatan araca trafik polisi bakar: 112’yi arayıp plakayı ve yeri söyleyin. Kaldırıma sürekli park ediliyorsa yerini belediyeye de bildirin; duba gibi bir önlem istenebilir.",
            "|garajimin onu|garaj onu|onume park|onune park|hatali park|yanlis park|kaldirima park|cift sira|aracimi cek|arac cekildi|arabam cekildi|cekici", "park garaj",
            links = listOf(GuideLink("Trafik: 112", "tel:112"), report),
        ),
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
            "bisiklet tumsek|kasis ist|hiz kesici|trafik levha|trafik isaret|trafik isigi|trafik lamba|yaya gecidi|ayna istiyoruz", "trafik",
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
            AskGroup.RIGHTS, "Talebimin durumu", "Gönderdiğim talebin durumunu nasıl öğrenirim?",
            "Uygulama belediyenin kayıt sistemine bağlı değil, bu yüzden numaranıza bakıp durumunu söyleyemem. Kayıt veya evrak numaranızı çağrı merkezine söyleyin; hangi birimde olduğunu öğrenirsiniz.\n• Uygulamadan yazdıysanız gönderim gününüz ve metniniz “Gönderdiklerim” ekranındadır.\n• CİMER’e yazdıysanız sonucu CİMER’in kendi sayfasında görünür.\n• Cevap için yasal süre 30 gündür.",
            "talebim|talebin|talebimin|talebim ne|talep durum|numarali talep|numarali basvuru|numarali sikayet|basvurumun durum|basvuru durum|basvurumu nasil takip|basvurum ne|basvurum|basvuru takip|basvuru sorgu|sikayetim ne|sikayetim|sikayetimin|sikayet takip|talep takip|talebim", "durum numarali basvuru talep",
            links = listOf(centre, GuideLink("Gönderdiklerim", Routes.SENT), GuideLink("CİMER", "https://www.cimer.gov.tr")),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Dilekçe ve cevap süresi", "Belediye dilekçeme kaç günde cevap verir?",
            "Dilekçe ve şikâyetlere en geç 30 gün içinde cevap verilir. Adınız, adresiniz ve imzanız bulunmalıdır. Teslim ederken evrak numarasını alın; başvurunuzu bu numarayla sorarsınız.\nCevap gelmezse veya memnun kalmazsanız aynı konuyu CİMER’e de yazabilirsiniz.",
            "dilekce cimer|kac gunde cevap|cevap gelmedi|cevap vermiyor|cevap sure|evrak takip|evrak numara", "cevap basvuru",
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
        AskEntry(
            AskGroup.RIGHTS, "Personel şikâyeti", "Bir belediye çalışanını nasıl şikâyet ederim?",
            "Yeri, günü ve olanı yazıp dilekçe verin veya uygulamadan istek ve şikâyet gönderin. Belediyenin kendisi hakkında yazmak isterseniz CİMER’i kullanabilirsiniz. Sizden işiniz için elden para istenirse vermeyin ve hemen bildirin.",
            "personel memur rusvet calisanini|personeli sikayet|calisanini|memuru|personel sikayet|calisanini sikayet|calisan sikayet|calisani sikayet|memuru sikayet|zabitayi sikayet|rusvet|kotu davran", "sikayet",
            links = listOf(GuideLink("İstek ve şikâyet", Routes.REQUEST), GuideLink("CİMER", "https://www.cimer.gov.tr"), centre), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Tapu işlemleri", "Tapu işlemleri nerede yapılır?",
            "Satış, miras ve tapu kaydı belediyede değil, tapu müdürlüğünde yapılır. Bilgi için 181’i arayın; tapularınızı e-Devlet’te görebilirsiniz. Satıştan önce emlak vergisi borcu ve rayiç değer için belediyeye başvurulur, aldıktan sonra da belediyeye emlak bildirimi verilir.",
            "|tapu mudur|tapu islem|tapu devr|tapu randevu|tapu nere|tapumu|tapu kayd", "tapu",
            links = listOf(GuideLink("Tapu bilgi: 181", "tel:181"), life("ev", "Ev alınca yapılacaklar")), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Trafik cezası, araç vergisi ve muayene", "Trafik cezamı nereden öderim?",
            "Bunlar belediyenin işi değil. Trafik cezası ve motorlu taşıtlar vergisi Gelir İdaresi’ne ödenir; ikisi de e-Devlet’ten görülür. Araç muayenesinin randevusu muayene istasyonundan alınır.",
            "mtv|mtv|trafik ceza|trafik cezam|motorlu tasit|mtv|arac vergi|araba vergi|arac muayene|muayene istasyon|gelir vergi|vergi dairesi", "ceza",
            links = listOf(GuideLink("e-Devlet", "https://www.turkiye.gov.tr")), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Emeklilik ve sigorta", "Emeklilik işlemleri nerede yapılır?",
            "Sigorta, emeklilik ve işsizlik işleri Sosyal Güvenlik Kurumu ile İŞKUR’undur. Danışma hattı 170’tir; hizmet dökümü ve emeklilik başvurusu e-Devlet’tedir.",
            "sgk sigorta emeklilik iskur|emekli olabil|ne zaman emekli|issizlik maas|prim gun|hizmet dokum", "",
            links = listOf(GuideLink("Danışma: 170", "tel:170"), GuideLink("e-Devlet", "https://www.turkiye.gov.tr")), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Okul kaydı", "Çocuğumu okula nasıl kaydettiririm?",
            "Okul kaydını belediye değil, okul ve Millî Eğitim yapar. İlkokul ve ortaokul adresinize göre belirlenir; hangi okul olduğu e-Devlet’te görünür. Adresiniz eskiyse önce onu düzeltin. Soru için 444 0 632 aranır.",
            "kaydettir|okul kayd|okula kayd|okul kayit|okula kayit|okula yazdir|okul nakil|nakil islem", "okul",
            links = listOf(GuideLink("Millî Eğitim: 444 0 632", "tel:4440632"), GuideLink("Okullar haritada", Routes.cityMap(MapLink.kind(SpotKind.SCHOOL)))), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Seçim ve oy verme", "Nerede oy kullanacağımı nasıl öğrenirim?",
            "Seçmen kaydını ve sandık yerini Yüksek Seçim Kurulu belirler; ikisi de YSK’nın sayfasında ve e-Devlet’te görünür. Adresiniz güncel değilse nüfus müdürlüğüne bildirin.",
            "secmen sandik|oy kullan|oy ver|secim ne zaman", "secim",
            links = listOf(GuideLink("e-Devlet", "https://www.turkiye.gov.tr")), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Noter", "Nöbetçi noter nerede?",
            "Noterler belediyeye bağlı değildir. Hafta sonu nöbetçi olanları Türkiye Noterler Birliği’nin sayfası gösterir. Vekâlet, araç satışı ve imza onayı noterde yapılır.",
            "noter vekalet|arac satis|imza onay", "",
            links = listOf(GuideLink("e-Devlet", "https://www.turkiye.gov.tr"), GuideLink("Telefon rehberi", Routes.PHONES)), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Kiralık yer", "Belediyenin kiralık yeri var mı?",
            "Uygulamada kiralık ev ilanı yok. Belediye dükkân, arsa ve bina gibi kendi yerlerini ihaleyle kiraya verir veya satar; açık olanlar ihaleler sayfasındadır. Kira yardımı için sosyal yardıma başvurulur.",
            "kiralik|ev kirala|ev ariyorum|dukkan kirala|kiraya ver|belediyenin arsa|arsa satis|satilik arsa", "kira",
            links = listOf(GuideLink("İhaleler", Routes.news(NewsTab.TENDERS)), centre), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Kişisel verilerim", "Uygulama bilgilerimi saklıyor mu?",
            "Sorularınız telefonunuzdan çıkmaz. Kimlik numaranızı veya parolanızı istemez. Konumunuzu yalnız siz izin verirseniz, uzaklıkları göstermek için kullanır; konumunuz telefonunuzda kalır. Belediyenin kendi sayfalarında doldurduğunuz formlar için belediyenin aydınlatma metni geçerlidir.",
            "kvkk gizlilik|kisisel veri|bilgilerimi sakl|verilerim|bilgilerim guvende|konumumu", "",
            links = listOf(GuideLink("Uygulama hakkında", Routes.ABOUT)), listed = false,
        ),
        AskEntry(
            AskGroup.LIFE, "Belediyenin tesisleri", "Belediyenin tesisleri nerede?",
            "• Millet Kütüphanesi: her gün 08.00–00.00.\n• 15 Temmuz Şehitleri Spor Salonu: Kale Mah. Kurtuluş Cad. No:59. Hafta içi 08.00–21.00, hafta sonu 08.00–16.00.\n• Çilek Sosyal Yaşam Merkezi (kadınlara): Kale Mah. Cuma Cad. No:21, Katlı Otopark 2. kat. Hafta içi 09.00–21.00, cumartesi 09.00–17.00.\n• 360 Genç Yaşam Merkezi: Vani Mehmet Mah. İmren Sok. No:13. Hafta içi 08.00–22.30, hafta sonu 10.00–18.00.\nGitmeden önce arayın; saatler değişebilir.",
            "|sosyal tesis|belediye tesis|belediyenin tesis|tesisler nere|tesislerin|genclik merkez|genc merkez|360 genc|cilek sosyal|yasam merkez|spor merkezlerinin|spor merkezleri nere", "tesis",
            links = listOf(GuideLink("Spor tesisleri", Routes.SPORTS), GuideLink("Kütüphane", Routes.LIBRARY), GuideLink("Haritada spor yerleri", Routes.cityMap(MapLink.kind(SpotKind.SPORT)))),
        ),
        AskEntry(
            AskGroup.LIFE, "Parklar", "Yakınımda hangi park var?",
            "Haritadaki toplanma alanlarının çoğu mahalle parkıdır; mahallenize yakın olanı orada görüp yol tarifi alabilirsiniz. Merkezde Kent Meydanı, Aile Parkı ve Şehitler Parkı var. Parklarda ateş yakmak ve çöp bırakmak yasaktır; mangal için izinli piknik yerlerini kullanın.",
            "|parklar|hangi park|yakin park|yakinimda park|park nere|parki nere|millet bahce|yuruyus yol|yuruyus park", "park",
            links = listOf(GuideLink("Parklar ve toplanma alanları", Routes.cityMap(MapLink.kind(SpotKind.ASSEMBLY))), GuideLink("Gezilecek yerler", Routes.cityMap(MapLink.kind(SpotKind.TRIP)))),
        ),
        AskEntry(
            AskGroup.LIFE, "Hava kalitesi", "Kestel’de hava kirli mi?",
            "Hava kalitesini Çevre Bakanlığı’nın istasyonları ölçer; uygulamada bu ölçüm yok. Bacadan yoğun duman, koku veya atık yakıldığını görürseniz yerini ve saatini belediyeye ya da 181’e bildirin.",
            "|hava kalite|hava kirli|baca duman|bacadan|duman var|koku var|kotu koku|pis kok", "kirlilik",
            links = listOf(GuideLink("Çevre: 181", "tel:181"), report), listed = false,
        ),
        AskEntry(
            AskGroup.GUARD, "Dilenci", "Dilencileri kime bildirebilirim?",
            "Dilencilik yasaktır; Zabıta bakar. Yerini çağrı merkezine bildirin. Yanında çocuk varsa veya biri zorla dilendiriliyorsa 183’ü ya da 112’yi arayın.",
            "dilenci|dilenen|dileniyor", "",
            links = listOf(centre, GuideLink("Sosyal destek: 183", "tel:183")), listed = false,
        ),
        AskEntry(
            AskGroup.CLEAN, "Sinek, fare ve haşere ilaçlaması", "Sokağımızda sinek çok, ilaçlama yapılıyor mu?",
            "Sokak, park ve su birikintileri için ilaçlama isteğinizi yerini yazarak belediyeye bildirin. Kova, saksı ve lastikte su bırakmamak sivrisineği azaltır. Evin içindeki haşere için izin belgesi olan bir ilaçlama şirketi çağrılır.",
            "sivrisinek sinek ilacla ilaclama fare hasere hamambocegi|fare var|bocek", "sokak",
            links = listOf(report, centre), listed = false,
        ),
        AskEntry(
            AskGroup.CLEAN, "Arı ve yılan", "Bahçede yılan gördüm, ne yapmalıyım?",
            "Yaklaşmayın, öldürmeye çalışmayın; çocukları ve hayvanları uzaklaştırın. Evin içine giren yılan veya kapıya yuva yapan arı için 112’yi arayın. Isırılma veya sokulma sonrası nefes darlığı ya da şişme varsa hemen 112.",
            "yilan akrep|ari kovan|ari yuva|ari sok|esek ari|yaban ari|domuz", "",
            links = listOf(GuideLink("Acil: 112", "tel:112"), centre), listed = false,
        ),
        AskEntry(
            AskGroup.FAMILY, "Boşanma ve evlat edinme", "Boşanma işlemi nereden yapılır?",
            "Belediye yalnız nikâh kıyar. Boşanma davası aile mahkemesinde açılır; avukat tutacak durumunuz yoksa baronun adli yardımına başvurabilirsiniz. Evlat edinme ve koruyucu aile için Aile ve Sosyal Hizmetler Müdürlüğü’ne gidilir; danışma hattı 183’tür.",
            "bosan nafaka velayet|evlat edin|koruyucu aile", "",
            links = listOf(GuideLink("Sosyal destek: 183", "tel:183"), GuideLink("Telefon rehberi", Routes.PHONES)), listed = false,
        ),
        AskEntry(
            AskGroup.GUARD, "Stant, kermes ve çekim izni", "Stant açmak için izin gerekir mi?",
            "Evet. Meydan, park veya kaldırımda stant, kermes, tanıtım ya da çekim için önceden belediyeden yazılı izin alınır. Dilekçeye günü, saati, yeri, amacı ve sorumlu kişiyi yazın. Yardım toplanacaksa ayrıca Kaymakamlığın izni gerekir.",
            "kermes stant stand cekimi|stant ac|stant icin|film cek|video cek|dizi cek|brosur dagit|el ilani|imza topla|meydanda etkinlik", "izin",
            links = listOf(centre, GuideLink("Telefon rehberi", Routes.PHONES)), listed = false,
        ),
        AskEntry(
            AskGroup.GUARD, "Drone ve havai fişek", "Havai fişek atmak serbest mi?",
            "Havai fişek için önceden Kaymakamlıktan izin alınır; izinsiz atılırsa 112’ye bildirilebilir. Drone uçurmak için Sivil Havacılık’ın kayıt ve uçuş izni kuralları geçerlidir. İkisinin de iznini belediye vermez.",
            "drone|dron uc|havai fisek|havai|fisek at|maytap", "",
            links = listOf(GuideLink("Telefon rehberi", Routes.PHONES), GuideLink("Acil: 112", "tel:112")), listed = false,
        ),
        AskEntry(
            AskGroup.PETS, "Kurban ve adak", "Kurban nerede kesilir?",
            "Kurban satış ve kesim yerleri bayramdan önce belirlenir ve belediyenin duyurularında yayımlanır. Sokakta, parkta veya yol kenarında kesim yapılmaz. Adak için kesim yapan izinli bir yere başvurun; yerini çağrı merkezine sorabilirsiniz.",
            "adak|kurban kes|kurban nere|kurban sat|kurban pazar|kurbanlik|kesim yer|nerede kesilir", "",
            links = listOf(GuideLink("Duyurular", Routes.news(NewsTab.ANNOUNCEMENTS)), centre), listed = false,
        ),
        AskEntry(
            AskGroup.PETS, "Kayıp hayvan", "Köpeğim kayboldu, ne yapmalıyım?",
            "Çağrı merkezini arayıp cinsini, rengini ve kaybolduğu yeri söyleyin; belediyenin bakımevine getirilmiş olabilir. Çipi varsa numarasını verin. Uygulamadaki Sahiplen sayfasındaki hayvanlara da bakın.",
            "|kopegim kay|kedim kay|kopegimi kay|kedimi kay|kayip kopek|kayip kopeg|kayip kedi|kayip kedim", "kopek kedi",
            links = listOf(centre, GuideLink("Sahiplen", Routes.ANIMALS)), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Bütçe ve faaliyet raporu", "Belediyenin bütçesi nerede yayımlanıyor?",
            "Belediyenin faaliyet raporları kendi sayfasındadır; bütçeyi Belediye Meclisi karara bağlar. Aradığınız bilgi orada yoksa bilgi edinme başvurusu yapabilirsiniz.",
            "butce faaliyet stratejik denetim|faaliyet rapor|belediyenin borcu", "rapor",
            links = listOf(GuideLink("Faaliyet raporları", "${ExternalSites.SITE}/faaliyet-raporlari"), GuideLink("Bilgi edinme", ExternalSites.INFO_ACCESS)), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Belediyede işe girmek", "Belediye personel alıyor mu?",
            "Memur ve zabıta alımları resmî ilanla ve sınavla yapılır; ilanlar duyurularda çıkar. Ayrıca İstihdam Merkezi’ne özgeçmişinizi bırakabilirsiniz. İşe alım için para isteyen olursa vermeyin ve bildirin.",
            "|memur al|personel al|zabita al|isci al|belediyede calis|belediyeye gir", "is",
            links = listOf(GuideLink("Duyurular", Routes.news(NewsTab.ANNOUNCEMENTS)), GuideLink("İş arıyorum", Routes.JOBS)), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Bir görevliyle konuşmak", "Bir insanla görüşmek istiyorum",
            "Çağrı merkezindeki görevliyle konuşabilir veya aynı numaraya WhatsApp’tan yazabilirsiniz. Yüz yüze görüşmek için hafta içi 08.00–12.00 ve 13.00–17.00 arasında belediyeye gelin.",
            "temsilci operator|canli destek|insanla|gorevliyle|yetkiliyle|birine baglan|musteri hizmet|gercek kisi", "gorusmek",
            links = listOf(centre, GuideLink("Telefon rehberi", Routes.PHONES)), listed = false,
        ),
        AskEntry(
            AskGroup.LIFE, "Yemek ve konaklama", "Kestel’de nerede yemek yenir?",
            "Uygulama işletme önermez; lokanta ve otelleri telefonunuzun haritasında bulabilirsiniz. Gezmeye çıkıyorsanız mahalle sayfalarındaki gezilecek yerlere ve hazır rotalara bakın.",
            "otel pansiyon konaklama|yemek yen|nerede yemek|nerede yenir|ne yenir|kahvalti|kafe oner|lokanta oner", "",
            links = listOf(GuideLink("Gezi rotaları", Routes.TOURS), GuideLink("Gezilecek yerler", Routes.cityMap(MapLink.kind(SpotKind.TRIP)))), listed = false,
        ),
        AskEntry(
            AskGroup.LIFE, "Sünnet, şenlik ve toplu etkinlikler", "Belediye sünnet şöleni yapıyor mu?",
            "Sünnet, toplu iftar ve şenlik gibi etkinlikler her yıl ayrıca duyurulur. Başvuru açıksa duyurularda ve etkinliklerde görünür; görünmüyorsa çağrı merkezine sorun.",
            "sunnet|toplu iftar|iftar cadir|toplu nikah", "",
            links = listOf(GuideLink("Duyurular", Routes.news(NewsTab.ANNOUNCEMENTS)), GuideLink("Etkinlikler", Routes.EVENTS), centre), listed = false,
        ),
        AskEntry(
            AskGroup.RIGHTS, "Bildirimler", "Bildirimleri nasıl açarım?",
            "Bildirimler sayfasında açın, sonra konularını seçin: haber ve duyurular, nöbetçi eczane, semt pazarları, etkinlikler, hava uyarıları ve önemli günler. İstediğinizi istediğiniz zaman kapatabilirsiniz. Telefon izin sorarsa “İzin ver”e dokunun.",
            "|bildirimler|bildirim ac|bildirim al|bildirim gel|bildirim kapa|bildirim ayar|bana haber ver|bana hatirlat|hatirlatma", "",
            links = listOf(GuideLink("Bildirimler", Routes.ALERTS)),
        ),
        AskEntry(
            AskGroup.RIGHTS, "Konum ve uzaklıklar", "Uzaklıklar neden görünmüyor?",
            "Uzaklık yalnız konum izni verilince hesaplanır. İzni vermediyseniz telefonun ayarlarından KESTELİM için konumu “kullanırken” olarak açın. Konumunuz telefonunuzda kalır.",
            "|uzaklik neden|uzakliklar neden|uzaklik gorun|uzaklik yanlis|mesafe gorun|mesafe yanlis|konum izni|konum ac|konumu ac|konum calis|konumum yanlis|konumu yanlis", "",
            links = listOf(GuideLink("Eczanelerin uzaklığı", Routes.near(SpotKind.PHARMACY)), GuideLink("Kent haritası", Routes.CITY_MAP)), listed = false,
        ),
        AskEntry(
            AskGroup.ROAD, "Elektrikli araç şarjı", "Elektrikli araç nerede şarj edilir?",
            "Uygulamada şarj istasyonlarının listesi yok; telefonunuzun haritasında “şarj istasyonu” diye arayın. Binanıza kurmak için elektrik dağıtım şirketine ve bina yönetimine başvurulur.",
            "|sarj istasyon|arac sarj|araba sarj|araci sarj|elektrikli arac|elektrikli araba", "",
            links = listOf(GuideLink("Ulaşım", Routes.TRANSPORT)), listed = false,
        ),
        AskEntry(
            AskGroup.AID, "Gazi ve şehit yakınları", "Gazi ve şehit yakınlarının hakları neler?",
            "Şehir içi toplu taşıma ücretsizdir; koşulları taşıyanlar ev vergisinde indirim alır. Belediyenin sosyal yardımlarına şehit aileleri de başvurabilir. Aylık ve kart işlemlerine Aile ve Sosyal Hizmetler Müdürlüğü ile SGK bakar.",
            "|gazi kart|gaziler|gaziyim|sehit yakin|sehit aile|gazi hak", "",
            links = listOf(centre, GuideLink("Belediyenin destekleri", Routes.SUPPORT)), listed = false,
        ),
    )

    fun of(question: String): AskEntry? = ALL.firstOrNull { it.question == question }
}
