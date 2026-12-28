package app.kestelim.web.ui

import androidx.compose.ui.graphics.vector.ImageVector
import app.kestelim.web.source.SpotKind

/** Where a line of the guide or of an answer leads: a screen of the app ("w/…"), a number ("tel:…") or an official page. */
internal data class GuideLink(val label: String, val to: String)

internal class GuideStep(val title: String, val text: String, val link: GuideLink? = null)

/**
 * Something that happens in life and what is to be done for it here (K-271), after Singapore's LifeSG, which sorts by the moment
 * and not by the office. [papers]: what to bring along. [strong] and [weak]: what a question about it holds, see [AskWords].
 */
internal class LifeTopic(
    val key: String, val title: String, val about: String, val icon: ImageVector,
    val steps: List<GuideStep>, val papers: List<String> = emptyList(), val links: List<GuideLink> = emptyList(),
    val strong: String, val weak: String = "",
) {
    val route: String get() = "w/life/$key"
}

/**
 * Only what an official page says: the municipality's pages on weddings, funerals and soldiers' families and its news on support
 * (read on 28.12.2026), nvi.gov.tr on addresses and births, law 1319 (article 23) on the property tax notice, and since K-272 the sources named at [AskBook]. Where the municipality
 * publishes no list of papers, the guide says to ask and names none.
 */
internal object LifeGuide {
    private fun call(label: String, number: String) = GuideLink("$label: $number", "tel:$number")
    private val centre = call("Çağrı merkezi", KestelContact.PHONE)

    val ALL = listOf(
        LifeTopic(
            "evlilik", "Evleniyorum", "Nikâh başvurusu, gereken belgeler ve salon.", Art.Rings,
            listOf(
                GuideStep("Sağlık raporunu alın", "Rapor aile hekiminden alınır. Başvururken kimliğinizi ve 2 vesikalık fotoğrafı yanınızda bulundurun."),
                GuideStep("Belediyeye başvurun", "Belgelerle Evlendirme Memurluğu’na gidin. Nikâhlar hafta içi 08.00–12.00 ve 13.00–17.00 arasında kıyılır.", centre),
                GuideStep("Nikâh yerini seçin", "Nikâh memuru düğün salonuna gelirse, gün fark etmeksizin yol ücreti alınır. Belediyenin salonlarının boş günlerine buradan bakabilirsiniz.", GuideLink("Salon takvimi", Routes.HALLS)),
            ),
            listOf("Sağlık raporu (aile hekiminden)", "4 vesikalık fotoğraf", "Kimlik fotokopisi", "Kimliğin aslı (ehliyet ve pasaport geçmez)"),
            listOf(GuideLink("Belediyenin evlilik sayfası", ExternalSites.MARRIAGE)),
            strong = "nikah evlen evlilik|nikah|evlen", weak = "dugun",
        ),
        LifeTopic(
            "bebek", "Bebeğimiz oldu", "Doğum bildirimi ve belediyenin hoş geldin çantası.", Art.Baby,
            listOf(
                GuideStep("Doğumu 30 gün içinde bildirin", "Anne veya baba, hastanenin verdiği doğum raporu ve kimliğiyle herhangi bir nüfus müdürlüğüne gider. Gitmeden önce randevu gerekip gerekmediğine bakın."),
                GuideStep("Hoş geldin çantasını isteyin", "Kestel’de oturan yeni anne ve babalara bez, ıslak mendil, biberon ve emzik bulunan bir çanta verilir. Başvuru Sosyal İşler Birimi’ne yapılır.", centre),
            ),
            listOf("Doğum raporu (nüfus için)", "Anne veya babanın kimliği (nüfus için)", "Bebeğin kimlik fotokopisi (çanta için)", "İkametgâh belgesi (çanta için)"),
            listOf(GuideLink("Belediyenin destekleri", Routes.SUPPORT)),
            strong = "bebek dogum hamile yenidogan dogdu",
        ),
        LifeTopic(
            "vefat", "Bir yakınımı kaybettim", "Ölüm belgesi, cenaze aracı ve defin.", WebIcons.Document,
            listOf(
                GuideStep("Çağrı merkezini arayın", "08.00–17.00 arasında 0224 373 10 30, 17.00–08.00 arasında 0224 372 10 01. İşlemler bu aramayla başlar.", call("Gündüz", HEALTH_PHONE)),
                GuideStep("Vefat evde olduysa", "Belediyenin sağlık ekibi eve gelir ve ölüm belgesini düzenler. Belge düzenlenmeden cenaze bulunduğu yerden taşınmaz. İlaç reçeteleri ve hastalık raporu varsa hazır bulundurun.", call("Gece", KestelContact.PHONE)),
                GuideStep("Vefat hastanede olduysa", "Önce hastanenin verdiği ölüm belgesini alın, sonra aynı numaraları arayın."),
                GuideStep("Cenaze aracı ve ikramlık", "İkisi de aynı numaralardan istenir."),
            ),
            listOf("Vefat edenin kimliği (yabancı uyrukluysa pasaportu)", "Varsa ilaç reçetesi ve hastalık raporu"),
            listOf(GuideLink("Belediyenin cenaze sayfası", ExternalSites.FUNERAL), GuideLink("Mezar yeri sorgulama", ExternalSites.GRAVE)),
            strong = "vefat cenaze defin olum mezar taziye|cenaze|defin|babam oldu|annem oldu|esim oldu|dedem oldu|ninem oldu|yakinim oldu|kardesim oldu|komsum oldu|amcam oldu", weak = "kaybet",
        ),
        LifeTopic(
            "ev", "Ev veya arsa aldım", "Emlak vergisi bildirimi ve sonrası.", WebIcons.Home,
            listOf(
                GuideStep("Belediyeye bildirin", "Ocak–Eylül arasında aldıysanız aynı yılın sonuna kadar, Ekim–Aralık arasında aldıysanız alış gününden itibaren üç ay içinde emlak vergisi bildirimi verilir.", centre),
                GuideStep("Vergi ertesi yıl başlar", "Emlak vergisi iki taksitle ödenir: ilki Mart–Mayıs arasında, ikincisi Kasım’da.", GuideLink("Önemli günler", Routes.DAYS)),
                GuideStep("İmar durumuna bakın", "Arsanın imar durumunu belediyenin kendi sayfasında ada ve parsel numarasıyla görürsünüz.", GuideLink("İmar durumu", ExternalSites.ZONING_STATUS)),
            ),
            links = listOf(GuideLink("Kestel Belediyesi e-Devlet’te", "https://www.turkiye.gov.tr/kestel-belediyesi")),
            strong = "tapu tasinmaz|ev aldi|ev alin|evi aldi|arsa aldi|arsa alin|daire aldi|emlak bildir|emlak beyan|ev satin|arsa satin", weak = "satin emlak arsa",
        ),
        LifeTopic(
            "tasinma", "Taşındım", "Adres bildirimi, abonelikler ve yeni mahalleniz.", WebIcons.Signpost,
            listOf(
                GuideStep("Adresinizi 20 iş günü içinde bildirin", "Bildirim e-Devlet’ten veya nüfus müdürlüğünde yapılır. Evde başkası kayıtlıysa önce onun onayı gerekir.", GuideLink("e-Devlet’te adres bildirimi", "https://www.turkiye.gov.tr/adres-degisikligi-bildirimi")),
                GuideStep("Suyu üzerinize alın", "Su aboneliğine BUSKİ bakar. Başvuru ve fesih e-Devlet’ten de yapılabilir.", GuideLink("BUSKİ, e-Devlet’te", "https://www.turkiye.gov.tr/bursa-su-ve-kanalizasyon-idaresi-genel-mudurlugu")),
                GuideStep("Yeni mahallenizi seçin", "Uygulama size mahallenizin muhtarını, duyurularını ve ulaşımını gösterir.", GuideLink("Mahallemi seç", Routes.MY_PLACE)),
            ),
            links = listOf(GuideLink("Muhtarlıklar", Routes.MUKHTARS)),
            strong = "tasin ikamet nakil|adres degis|adresimi degis|adres bildir|adres kayd|su abone", weak = "abonelik adres",
        ),
        LifeTopic(
            "insaat", "İnşaat veya tadilat yapacağım", "İmar durumundan iş bitirmeye kadar sırasıyla.", WebIcons.Construction,
            listOf(
                GuideStep("İmar durumunu öğrenin", "Arsada ne yapılabileceğini belediyenin sayfasında ada ve parselle görürsünüz.", GuideLink("İmar durumu", ExternalSites.ZONING_STATUS)),
                GuideStep("Zemin etüdü başvurusu", "Yapı ruhsatından önceki adımdır.", GuideLink("Zemin etüdü başvurusu", ExternalSites.SOIL_REPORT)),
                GuideStep("Yapı ruhsatı", "Ruhsat alınmadan işe başlamayın. Dosya tamsa ruhsat en geç 30 gün içinde verilir. Boya, badana, sıva, döşeme ve çatı onarımı ruhsat istemez; öteki tadilatları önce belediyeye sorun.", GuideLink("Yapı ruhsatı başvurusu", ExternalSites.BUILDING_PERMIT)),
                GuideStep("İş bitince", "İş bitirme randevusu alın. Binada oturmak için yapı kullanma izni (iskân) gerekir; başvuru en geç 30 gün içinde sonuçlanır.", GuideLink("İş bitirme randevusu", ExternalSites.COMPLETION_VISIT)),
                GuideStep("Kapı numarası", "Numarataj başvurusu çevrim içi yapılır.", GuideLink("Numarataj başvurusu", ExternalSites.HOUSE_NUMBER)),
            ),
            links = listOf(centre),
            strong = "insaat tadilat sondaj numarataj imar|yapi ruhsat|zemin etu|kapi numara|ev yap", weak = "ruhsat bina",
        ),
        LifeTopic(
            "isyeri", "İş yeri açacağım", "Ruhsat, tabela ve denetim.", WebIcons.Work,
            listOf(
                GuideStep("Önce yeri sorun", "Kiralamadan veya satın almadan önce, yapmak istediğiniz işe o adreste ruhsat verilip verilmeyeceğini belediyeye sorun. Yer tapuda konut görünüyorsa dükkân açmak için bütün kat maliklerinin oy birliği gerekir.", centre),
                GuideStep("Ruhsata başvurun", "İş yeri, ruhsat alınmadan açılamaz. Yeri hazırladıktan sonra başvuru formunu doldurursunuz. Belgeleriniz tamam ve yer uygunsa sıradan bir dükkânın ruhsatı aynı gün verilir; kahvehane gibi yerlerde bir ayı bulabilir.", GuideLink("İş yeri ruhsatı başvurusu", ExternalSites.BUSINESS_LICENCE)),
                GuideStep("Kapı numarası yoksa", "Numarataj başvurusu yapın.", GuideLink("Numarataj başvurusu", ExternalSites.HOUSE_NUMBER)),
                GuideStep("Tabela ve kaldırım", "Yarım metrekareyi geçen veya ışıklı tabela için reklam vergisi ödenir. Kaldırıma masa ve ürün koymak ayrı bir yazılı izin ister."),
                GuideStep("Denetime hazır olun", "Belediye en geç bir ay içinde gelip bakar. Eksik varsa bir kez 15 gün süre verilir; giderilmezse ruhsat iptal edilir. Ruhsatı görünen bir yere asın."),
            ),
            links = listOf(GuideLink("Eleman arıyorum", Routes.JOBS)),
            strong = "isyeri dukkan esnaf magaza|is yeri|kafe ac|market ac|dukkan ac", weak = "ruhsat",
        ),
        LifeTopic(
            "bakim", "Hasta veya yaşlı yakınım var", "Hasta nakil ambulansı ve evde sağlık.", WebIcons.Emergency,
            listOf(
                GuideStep("Acil durumda 112", "Belediyenin aracı acil ambulans değildir. Hayati durumda beklemeden 112’yi arayın.", call("Acil", "112")),
                GuideStep("Hastaneye gidiş dönüş", "Belediye ekibi hastayı evinden alır, randevusuna götürür ve geri getirir. Ücretsizdir.", call("Sağlık birimi", HEALTH_PHONE)),
                GuideStep("Evde sağlık", "Muayene, pansuman, serum, iğne, tansiyon, kan alma ve psikolojik danışmanlık evde de verilir.", GuideLink("Bütün destekler", Routes.SUPPORT)),
            ),
            strong = "yasli engelli pansuman serum tansiyon yatalak bakici psikolog|hasta nakil|evde bakim|evde saglik|nakil ambulans|hasta yakin", weak = "hasta ambulans",
        ),
        LifeTopic(
            "destek", "Maddi desteğe ihtiyacım var", "Alışveriş kartı, ekmek ve sosyal yardım.", WebIcons.Handshake,
            listOf(
                GuideStep("Belediyeye başvurun", "Dilekçeyle, postayla veya telefonla başvurulur; görevli evinize gelir, kararı kurul verir. Alışveriş kartı, ücretsiz ekmek ve çölyak hastalarına glütensiz destek gibi yardımların güncel koşullarını sorun. Kime verileceğine belediye karar verir.", centre),
                GuideStep("Devletin sosyal yardımı", "Başvuru ve takip e-Devlet’ten yapılır.", GuideLink("Sosyal yardım başvurusu", ExternalSites.SOCIAL_SUPPORT)),
                GuideStep("Askerde yakınınız varsa", "Asker ailesi yardımı için ayrı bir başvuru var.", GuideLink("Asker ailesi yardımı", "w/life/asker")),
            ),
            listOf("Dilekçe", "Fakirlik belgesi", "Gelir veya SGK kaydı", "Tapu ve araç kaydı", "Sosyal Yardımlaşma Vakfı yazısı"),
            listOf(GuideLink("Bütün destekler", Routes.SUPPORT)),
            strong = "yoksul fakir erzak colyak glutensiz gecinemiyorum|sosyal yardim|maddi|alisveris kart|ucretsiz ekmek|yardim basvuru|ihtiyac sahib|gida yardim", weak = "yardim destek ihtiyac ekmek",
        ),
        LifeTopic(
            "asker", "Yakınım askerde", "Asker ailesi yardımı.", WebIcons.Shield,
            listOf(
                GuideStep("Kimler alabilir?", "Askerin eşi veya annesi; annesi yoksa babası. Ailenin geliri düşük olmalı ve SGK kaydı bulunmamalı."),
                GuideStep("Nereye başvurulur?", "Belgelerle belediyenin Yazı İşleri Müdürlüğü’ne.", centre),
            ),
            listOf("Başvuru dilekçesi", "Başvuranın kimliği", "Başvuranın 1 fotoğrafı", "Vukuatlı nüfus kaydı (e-Devlet’ten)", "Yerleşim yeri belgesi (e-Devlet’ten)", "Ev kiraysa kira kontratı"),
            listOf(GuideLink("Belediyenin asker aylığı sayfası", ExternalSites.SOLDIER_AID)),
            strong = "asker",
        ),
        LifeTopic(
            "is", "İş arıyorum", "İş ve staj başvurusu, ücretsiz kurslar.", WebIcons.Work,
            listOf(
                GuideStep("İstihdam Merkezi’ne başvurun", "İş ve staj başvurusu belediyenin kendi sayfasında yapılır. Uygulama önce sizden neler isteneceğini gösterir.", GuideLink("İstihdam Merkezi", Routes.JOBS)),
                GuideStep("Meslek öğrenin", "Belediyenin ve halk eğitimin ücretsiz kurslarına bakın.", GuideLink("Kurslar", Routes.COURSES)),
            ),
            strong = "istihdam staj issiz kariyer ozgecmis|is ari|is bul|is ilan|is basvuru|ise gir|is var|personel al", weak = "eleman calismak",
        ),
        LifeTopic(
            "hayvan", "Bir hayvana yardım etmek istiyorum", "Yaralı hayvan bildirimi ve sahiplenme.", WebIcons.Pets,
            listOf(
                GuideStep("Yaralı veya hasta hayvan", "Çağrı merkezini arayıp yeri tarif edin. Hayvan belediyenin merkezinde tedavi edilir.", centre),
                GuideStep("Sahiplenin", "Yuva bekleyen kedi ve köpekler uygulamada fotoğraflarıyla durur.", GuideLink("Yuva arayanlar", Routes.ANIMALS)),
            ),
            strong = "kopek kedi hayvan barinak veteriner sahiplen",
        ),
        LifeTopic(
            "sorun", "Mahallemde bir sorun var", "Yol, çöp, aydınlatma, park: fotoğrafıyla bildirin.", WebIcons.RequestIcon,
            listOf(
                GuideStep("Fotoğrafını çekin", "Konuyu seçin, yerini haritada işaretleyin, fotoğraf veya video ekleyin; e-posta hazır gelir, siz gönderirsiniz.", GuideLink("Sorun bildir", Routes.REQUEST)),
                GuideStep("Acelesi varsa arayın", "Yolu kapatan veya tehlike yaratan bir durumda çağrı merkezi daha hızlıdır.", centre),
            ),
            links = listOf(GuideLink("Gönderdiklerim", Routes.SENT)),
            strong = "sikayet cop asfalt cukur kaldirim ilaclama gurultu lamba aydinlatma ihbar sinek ruhsatsiz|sikayet|sorun bildir|yol bozuk|istek ve|yol kapal|yol kapali|yollar kapal|yollar kapali|agac devril|tuz atil|su birik", weak = "sorun oneri talep istek bozuk kirli",
        ),
        LifeTopic(
            "kesinti", "Su, elektrik veya gaz yok", "Hangi arızaya kim bakar?", WebIcons.Bolt,
            listOf(
                GuideStep("Su", "Kesinti ve kanal arızasına BUSKİ bakar.", call("Su arıza", "185")),
                GuideStep("Elektrik", "Kesinti ve arızaya UEDAŞ bakar.", call("Elektrik arıza", "186")),
                GuideStep("Gaz kokusu", "Ateş yakmayın, elektrik düğmelerine dokunmayın, pencereyi açın ve dışarıdan arayın.", call("Doğal gaz acil", "187")),
            ),
            links = listOf(GuideLink("Bütün acil hatlar", Routes.EMERGENCY)),
            strong = "kesinti kesildi ariza kesik|su yok|sular yok|sular kes|elektrik yok|elektrikler|gaz yok|gaz koku|su kac|su patla|su gelmiyor|su akmiyor", weak = "elektrik musluk",
        ),
        LifeTopic(
            "afet", "Deprem ve afet", "Toplanma alanları ve ilk yapılacaklar.", WebIcons.Assembly,
            listOf(
                GuideStep("Toplanma alanınızı öğrenin", "Size en yakın alanı şimdiden haritada görün ve ailenizle konuşun.", GuideLink("Toplanma alanları", Routes.cityMap(MapLink.kind(SpotKind.ASSEMBLY)))),
                GuideStep("Sarsıntıdan sonra", "Yaralı veya yangın varsa 112’yi arayın. Hatlar açık kalsın diye yakınlarınıza mesaj yazın.", call("Acil", "112")),
                GuideStep("Son depremler", "Çevredeki sarsıntıların yeri ve büyüklüğü.", GuideLink("Son depremler", Routes.QUAKES)),
            ),
            links = listOf(GuideLink("AFAD listesi", Routes.AFAD)),
            strong = "deprem toplanma afet afad heyelan|sel bas",
        ),
    )

    fun of(key: String): LifeTopic? = ALL.firstOrNull { it.key == key }
}
