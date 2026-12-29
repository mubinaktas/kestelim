package app.kestelim.web.source

/** What there is to know about a place and how to reach it. [alias]: another name people search it by; it is not shown. */
class PlaceGuide(val about: String, val way: String, val alias: String? = null)

/**
 * [made]: when it was built, in words where the year is not known; [year] gives its age; [alive]: a tree, whose age [made] is.
 * Only what a source says (K-294).
 */
class SightGuide(val about: String, val way: String? = null, val made: String? = null, val year: Int? = null, val alive: Boolean = false)

/**
 * Short guides to the places of [TourismMap] and their sights (K-221), put together in our own words from the pages of the
 * municipality, the district governorship, the metropolitan municipality, the villages' associations and Kestel's local
 * papers and, since K-228, from local historians and hikers (listed in docs/KARARLAR.md, K-221 and K-228). Only nature and
 * history: no works of the municipality. What a source tells as a tale is told as one here; a sight without a source has no
 * guide and is not listed.
 */
object MapGuide {
    private const val TOWN_WAY = "İlçe merkezindedir. Bursa’dan Ankara yolu yönünde ilerleyin ya da BursaRay’ın Kestel hattıyla son durağa gelin."

    fun of(place: MapPlace): PlaceGuide? = PLACES[place.name] ?: HOODS[place.name]
    fun of(place: MapPlace, sight: Sight): SightGuide? = SIGHTS[place.name to sight.name]

    /** What there is to see at [place], as far as there is something to tell about it. */
    fun sights(place: MapPlace): List<Sight> = place.sights.filter { of(place, it) != null }

    val PLACES: Map<String, PlaceGuide> = mapOf(
        "Kestel Merkez" to PlaceGuide(
            "Adı Latince “kalecik” demek olan “kastel”den gelir. Doğu Roma’nın sınır kalesiyken 1300’lerin başındaki Dimboz Muharebesi’nin ardından Osmanlı’ya geçti. Vani Mehmet Efendi cami, medrese, imaret, fırın, değirmen ve hamam yaptırınca kalenin çevresi yerleşim yeri oldu. 1990’da ilçe oldu.",
            "Bursa’dan Ankara yolu yönünde ilerleyin. BursaRay’ın Kestel hattıyla da gelinir; son durak Kestel istasyonudur.",
        ),
        "Aksu" to PlaceGuide(
            "Eski İpek Yolu üzerinde bir konak yeriydi; hanı, hamamı, camisi, çınarları ve avlulu evleriyle dokusunu korumuştur. Uludağ’dan inen Göksu Deresi’nin iki yakasına kuruludur. Atatürk 1922, 1924 ve 1925’te köye gelmiş, meydanda halkla sohbet etmiştir. Evlerin ara katlarında bir zamanlar ipek böceği yetiştirilirdi.",
            "Kestel’e yaklaşık 12, Bursa’ya 25 km. Ankara yolundan eski İnegöl yoluna girin; yol mahallenin içinden geçer.",
        ),
        "Alaçam" to PlaceGuide(
            "Uludağ’ın yamacında, çam ormanlarının içinde, ilçenin en yüksek mahallelerindendir. 1877-78 Osmanlı-Rus Savaşı’ndan sonra Gürcistan’dan gelen aileler kurdu. Uludağ’ın zirvesine ve buzul göllerine buradan yürünür. Mahallede ahududu ve böğürtlen yetiştirilir.",
            "Kestel’e 17, Bursa’ya 34 km. Mahalle meydanından sonrası yürüyüş yoludur.", "Teşvikiye",
        ),
        "Babasultan" to PlaceGuide(
            "Adını, Orhan Gazi döneminde yaşamış derviş Geyikli Baba’dan alır; köyün bulunduğu yer ona vakıf olarak verilmiştir. Cami, türbe ve hamam onun külliyesinin parçalarıdır. Uludağ’ın eteğinde, korulukların ve asırlık çınarların arasındadır. Her yıl anma ve pilav günü yapılır.",
            "İlçenin güneydoğu ucunda, İnegöl tarafındadır. Ankara yolundan İnegöl yönüne ilerleyip mahalle yoluna dönün.",
        ),
        "Barakfakih" to PlaceGuide(
            "Adını, Osmanlı’nın kuruluş yıllarında yaşamış din bilgini Burak Fakih’ten alır; köy ona vakıf olarak verilmiştir. Meydandaki eski konağı Büyükşehir 2014-2015’te yeniledi. Şeftalisi, armudu ve kasap köftesiyle bilinir. Mayısta Burak Fakih için anma ve pilav günü yapılır.",
            "Kestel’e 7, Bursa’ya 21 km. Bursa-İnegöl yolunun yaklaşık 4 km kuzeyindedir.",
        ),
        "Derekızık" to PlaceGuide(
            "Oğuzların Kızık boyunun kurduğu Kızık köylerinin en doğudakidir; 1330’larda Deliçay kıyısında kurulduğu yazılır, 1530 tarihli kayıtta adı geçer. Suyu bol, yeşil bir vadidedir; yanından eski Roma yolu geçer. Çileğiyle tanınır.",
            "Ankara yolundan Çimento Fabrikası kavşağında dönün, Derekızık ve Saitabat tabelalarını izleyin.",
        ),
        "Dudaklı" to PlaceGuide(
            "1487 tarihli kayıtta adı geçer; Gülruh Hatun’un vakıf köyüydü. Bugünkü adının, burada yetişen tatlı duttan (“dudu tatlı”) geldiği söylenir. Mahallenin içinde ve üstündeki tepede anıt çınarlar vardır; eski hamamdan yalnız kahvenin önündeki kurna kalmıştır. Her yıl Çıngıraklı Dede şöleni yapılır.",
            "Kestel’e 13 km. Bursa-İnegöl yolunda, Gölbaşı mevkiindeki Turanköy rampasının başından mahalleye dönülür; yol yaklaşık 3 km’dir ve Çınarlı Yol’dan geçer.", "Geçkinöz",
        ),
        "Erdoğan" to PlaceGuide(
            "Osmanlı’ya Bursa yolunu açan Dimboz Muharebesi (1302) burada, mahallenin yanındaki boğazda oldu. Köy yüzyıllarca bu geçidi koruyan derbent köyüydü. 1877-78 savaşından sonra Bulgaristan’ın Razgrad yöresinden aileler yerleşti.",
            "Bursa’yı Yenişehir’e bağlayan yolun üzerindedir. Ankara yolundan Turanköy’de Yenişehir yönüne ayrılın.", "Dimboz",
        ),
        "Kayacık" to PlaceGuide(
            "Narlıdere’nin kıyısında, yüksekçe bir kayalığın üzerinde kurulu küçük bir mahalledir. Adının bu kayalıktan ya da Dodurga Türkmenlerinin Kayacık kolundan geldiği düşünülür. Eski konaklarıyla bilinir.",
            "Barakfakih ve Narlıdere üzerinden kuzeye çıkan mahalle yolundadır.",
        ),
        "Narlıdere" to PlaceGuide(
            "Adının, derenin kışın getirdiği nar tanelerinden geldiği anlatılır. Şelalesi ve kanyonuyla tanınır.",
            "Kestel’e 10, Bursa’ya 22 km. Ankara yolundan Barakfakih yönüne dönün; mahalle Barakfakih’in biraz ilerisindedir.",
        ),
        "Osmaniye" to PlaceGuide(
            "Uludağ’ın kuzey yamacında, ormana yaslanmış bir dağ mahallesidir. 1880’lerde Artvin ve Batum yöresinden göçenler kurdu. Mahallenin camisi tescilli kültür varlığıdır; üst yanından Alaçam ile Saitabat arasındaki orman yürüyüşü geçer. Öğrenci kalmayınca kapanan okulu onarılıp Osmaniye Köy Kadınları Dayanışma Derneği’ne verildi.",
            "Kestel’e 13 km. Derekızık ve Saitabat tarafından Uludağ’a doğru çıkan mahalle yolundadır; Orhaniye ile yan yanadır.",
        ),
        "Saitabat" to PlaceGuide(
            "Uludağ’dan inen suyun oluşturduğu şelalesiyle ilçenin en çok gezilen mahallesidir. Dere boyunda kahvaltı ve dinlenme yerleri vardır. Mahallede okul yoktur; öğrenciler Kestel’e taşımalı gider.",
            "Bursa’ya 22-25 km. Ankara yolundan Çimento Fabrikası kavşağında dönün, Derekızık ve Saitabat tabelalarını izleyin. BursaRay’ın Kestel istasyonundan D19 otobüsü gider; saatleri yola çıkmadan öğrenin.",
        ),
        "Ağlaşan" to PlaceGuide(
            "İlçenin kuzey ucunda, tepelerin arasında bir mahalledir. Camisi ve mahallenin üstündeki göletiyle bilinir; çevresinden doğa yürüyüşleri geçer.",
            "Barakfakih, Narlıdere ve Kayacık üzerinden kuzeye çıkan mahalle yolunun sonundadır.",
        ),
        "Kozluören" to PlaceGuide(
            "Uludağ’ın doğu yamacında eski bir Yörük yerleşimidir; 1530 tarihli kayıtta ceviz ve kestane yetiştirildiği yazar. Adını, ceviz ağaçlarının arasındaki antik yerleşim kalıntısından aldığı söylenir. Beş yüzyılı aşan yağlı güreş geleneğiyle tanınır. Aynı şenlikte kadınlar günü de vardır: o gün mahalleyi kadınlar yönetir. Mahallede okul yoktur; öğrenciler Kestel’e taşımalı gider.",
            "Bursa’ya yaklaşık 40 km. Eskişehir yolunda, İnegöl’e varmadan mahalle yoluna dönün.",
        ),
        "Burhaniye" to PlaceGuide(
            "Bursa Ovası’na ve Kestel’e tepeden bakan bir yamaç mahallesidir. 1877-78 savaşından sonra Batum, Posof ve Balkanlar’dan gelenler kurdu. Meydanındaki pınarın yazın soğuk, kışın ılık aktığı söylenir.",
            "İlçe merkezinin güneyindeki tepelerdedir. Eski İnegöl yolundan güneye ayrılan mahalle yoluyla çıkılır.", "Söğütlü",
        ),
        "Çataltepe" to PlaceGuide(
            "Bir Yörük yerleşimidir: 30 hanelik Karakeçeli obasının kurduğu anlatılır. Adı ise daha 17. yüzyıl kayıtlarında geçer. Vani Mehmet Efendi’nin vakıf köylerindendi.",
            "Kestel’e 6, Bursa’ya 18 km. Bursa-İnegöl yolunun hemen güneyindedir.",
        ),
        "Gölbaşı" to PlaceGuide(
            "Ormanlık tepelerin çevrelediği Gölbaşı Göleti’nin kıyısında küçük bir Yörük yerleşimidir; Gölbaşı Yörükleri eski kayıtlarda sıkça geçer. Yamaçlardan göletle Uludağ birlikte görünür.",
            "Ankara yolunda, Turanköy rampasına varmadan Gölbaşı mevkiindedir.",
        ),
        "Gölcük" to PlaceGuide(
            "Adını, 2-3 km ötedeki Kavaklar’da bulunan küçük gölden alır; ilk köyün o gölün kıyısında olduğu anlatılır. Eski bir Türk yerleşimidir, 1860’larda Yörükler yerleşmiştir. Mahallede üç yatır vardır; baharda anma hayrı yapılır.",
            "Kestel’e 25 km ile ilçenin en uzak mahallelerindendir; kuzeydoğudadır.",
        ),
        "Gözede" to PlaceGuide(
            "Uludağ’ın karşısında, bahçelerin ve ormanın içinde eski bir Manav yerleşimidir; 14. yüzyılda kurulduğu düşünülür. Adını mahalle mezarlığında yatan Göz Dede’den aldığına inanılır. Bir zamanlar odun kömürüyle bilinirdi; bugün ahududu ve böğürtlen yetiştirilir.",
            "Eski İnegöl yolundan, Aksu’ya varmadan güneye, Uludağ yamacına çıkan mahalle yolundadır.",
        ),
        "Lütfiye" to PlaceGuide(
            "Uludağ yamacında, doğası ve tatlı sularıyla bilinen bir mahalledir. 1877-78 savaşında Bulgaristan’ın İslimye yöresinden göçenler kurdu. Bahçelerinde ahududu, böğürtlen ve çilek yetiştirilir. Yüz yılı aşkın süredir her yıl hasattan sonra Emir Dede pilav günü yapılır.",
            "Kestel’e 17, Bursa’ya 29 km. Eski İnegöl yolundan Aksu’nun içinden geçin; mahalle 5 km yukarıdadır.", "Maşatalan",
        ),
        "Nüzhetiye" to PlaceGuide(
            "Kuzeydeki tepelerin arasında küçük bir mahalledir. 1880’lerde Bulgaristan göçmenleri kurdu; ama toprağı çok daha eskidir: çevrede Yunanca yazıtlar ve tarih öncesinden bir yerleşim yeri bulunmuştur.",
            "Kestel’e 26 km. İlçenin kuzeyinde, Kayacık ile Gölcük arasındaki mahalle yolundadır.", "Barak",
        ),
        "Orhaniye" to PlaceGuide(
            "Uludağ’ın yamacında; ormanı, akan dereleri ve meyve bahçeleriyle bilinen bir mahalledir. 1877-78 savaşından sonra Artvin yöresinden gelen Gürcü aileler kurdu. Burhaniye ile arasından Deliçay geçer. Zirveden inen yürüyüşçüler mahalleden geçip Osmaniye ve Saitabat’a devam eder.",
            "Kestel’e 9, Bursa’ya 21 km. Osmaniye’nin biraz ilerisinde, Uludağ’a çıkan mahalle yolundadır.", "Hatila",
        ),
        "Sayfiye" to PlaceGuide(
            "Uludağ’ın doğu yamacında, yayla yollarının başladığı bir dağ mahallesidir. Artvin ve Batum yöresinden göçenler kurdu. 1960’ların sonuna kadar araba yolu yoktu; köye Kozluören’den patikayla yürünürdü. Eski okulu kullanılmıyor; öğrenciler Kestel’e taşımalı gider.",
            "Aksu’dan sonra Şevketiye üzerinden çıkılır.", "Baydın",
        ),
        "Seymen" to PlaceGuide(
            "Bursa ile Yenişehir arasındaki eski geçidin üzerindedir. Bir zamanlar çevresindeki kızılcık bahçeleriyle bilinirdi. 1877-78 savaşından sonra Bulgaristan’dan göçenler yerleşti.",
            "Bursa-Yenişehir yolunda, Erdoğan’ın doğusundadır.", "Kızılcıklı",
        ),
        "Soğuksu" to PlaceGuide(
            "Adını, eskiden kutsal sayılan soğuk bir pınardan alır. Osmanlı döneminde, Lala Sinan Paşa’nın cami ve imaretine gelir sağlayan vakıf köyüydü. 1877-78 savaşından sonra Bulgaristan’dan göçenler yerleşti.",
            "Kestel’e 22 km. Bursa-Yenişehir yolunun 3 km güneyindedir.", "Ayazma",
        ),
        "Şevketiye" to PlaceGuide(
            "Uludağ’ın eteğinde, yaklaşık 680 metre yükseklikte bir mahalledir. Yukarısındaki orman yolları Aceli Konağı ve Çelebi Yaylası’na çıkar. 1877-78 savaşından sonra Tırnova yöresinden göçenler kurdu. Mahallede okul yoktur; öğrenciler Ümitalan’a taşımalı gider.",
            "Eski İnegöl yolundan Aksu’yu geçince güneye çıkan mahalle yolundadır; Lütfiye’nin doğusundadır.", "Kurfal",
        ),
        "Kazancı" to PlaceGuide(
            "Kazancı Bayırı denen tarihî geçidin başındadır. Buradan Roma döneminden beri yol geçer; Kurtuluş Savaşı’nda Bursa’nın en çetin çarpışmalarından bazıları bu geçitte oldu. 1900’lerin başında Boşnak göçmenler yerleşti.",
            "Kestel’e 19 km. Eski İnegöl yolundan Aksu’yu geçip doğuya devam edin.", "Şükraniye",
        ),
        "Turanköy" to PlaceGuide(
            "İlçenin iki Boşnak mahallesinden biridir. Osmanlı’nın ilk döneminde Gazi Timurtaş Paşa’nın vakıf köyüydü; zamanla boşaldı, 1880’lerden sonra Bosna’nın Bihaç yöresinden gelenler yeniden kurdu. Mahallede, Çanakkale Savaşı’na giden 36 kişiden 34’ünün şehit düştüğü anlatılır. Baharda Boşnak böreği “pita” için şenlik yapılır.",
            "Ankara yolunun üzerinde, Yenişehir ayrımının yanındadır.",
        ),
        "Ümitalan" to PlaceGuide(
            "Ankara yoluna tepeden bakan, yamaca yaslanmış bir mahalledir. 1877-78 savaşından sonra Bulgaristan’dan gelen 30 kadar aile kurdu. Meyve bahçeleriyle, en çok da şeftalisiyle bilinir.",
            "Turanköy’den Eskişehir yoluna devam edin; mahalle bu yolun batı yanındadır.",
        ),
        "Yağmurlu" to PlaceGuide(
            "İlçenin doğusunda, Yenişehir tarafındaki mahallelerdendir. 1877-78 savaşından sonra Bulgaristan’dan göçenler kurdu.",
            "Bursa-Yenişehir yolundan Seymen’de ayrılın; Soğuksu yolundan güneye dönülür.", "Ayniye",
        ),
    )

    /** The town's neighbourhoods and Serme (K-223). */
    private val HOODS: Map<String, PlaceGuide> = mapOf(
        "Ahmet Vefik Paşa" to PlaceGuide("Adını, Bursa valiliği de yapmış Osmanlı devlet adamı ve yazar Ahmet Vefik Paşa’dan alır. İlçe merkezinin mahallelerindendir.", TOWN_WAY),
        "Esentepe" to PlaceGuide("İlçe merkezinin mahallelerindendir.", TOWN_WAY),
        "Kale" to PlaceGuide("Kestel’in en eski mahallelerindendir; adı ilçenin simgesi olan kaleden gelir. Yerleşim, kalenin çevresinde büyümüştür.", TOWN_WAY),
        "Serme" to PlaceGuide("Ankara yolu üzerinde, armut bahçeleriyle bilinen bir kırsal mahalledir. Yazlık bir çeşit olan, coğrafi işaretli Bursa Santa Maria armudunun yetiştiği yerlerdendir.", "İlçe merkezine yaklaşık 5 km. Ankara yolundan gidilir."),
        "Vani Mehmet" to PlaceGuide("Adını, 17. yüzyılda Kestel’e cami, medrese ve hamam yaptıran bilgin Vani Mehmet Efendi’den alır. Cami, avlusu ve türbesiyle mahallenin ortasındadır.", TOWN_WAY),
        "Yeni Mahalle" to PlaceGuide("İlçe merkezinin mahallelerindendir.", TOWN_WAY),
    )

    /** The road from Alaçam is about 17 km of dirt road; the other way up starts in Orhaniye (K-265). */
    private const val LAKES_WAY = "Alaçam’dan yaklaşık 17 km’lik bozuk orman yoluyla ya da Orhaniye tarafından çıkılır. En uygun zaman haziran-eylül arasıdır. Hava çabuk değişir; bilen biriyle ve uygun donanımla çıkın, suya girmeyin."

    private val CASTLE = SightGuide(
        "Doğu Roma’nın, doğudan gelecek akınlara karşı yaptığı sınır kalesidir; 1302’de Dimboz Muharebesi’nin ardından Osmanlı’ya geçti. İlçe adını ondan alır. Surları ve yuvarlak burcu ayaktadır; duvarları 2013’te onarıldı.",
        "İlçe merkezinde, yüksekçe bir tepededir. İçini gezmek için önce açık olup olmadığını sorun.",
        made = "13. yüzyılın ikinci yarısı (tahminî), yaklaşık 750 yıllık",
    )
    private val VANI_MOSQUE = SightGuide(
        "IV. Mehmed döneminin bilgini Vani Mehmet Efendi 1673-74’te yaptırdı; kitabesi girişin üstündedir. Ahşap direkli sundurması ve geniş saçağıyla alçak, zarif bir yapıdır. Vani Mehmet Efendi’nin türbesi de buradadır.",
        "İlçe merkezinde, ağaçlı bir avlunun içindedir.",
        made = "1673-74", year = 1674,
    )
    private val VANI_BATH = SightGuide("Vani Mehmet Efendi külliyesinin, camiyle birlikte günümüze ulaşan yapısıdır. Külliyede bir zamanlar medrese, imaret, fırın ve değirmen de vardı.", "İlçe merkezinde, Vani Mehmet Camii’nin yanındadır.", made = "17. yüzyılın ikinci yarısı, yaklaşık 350 yıllık")

    val SIGHTS: Map<Pair<String, String>, SightGuide> = mapOf(
        ("Aksu" to "Han Kapısı") to SightGuide("Tüccar Hoca Dursun’un 1498’de yaptırdığı Beylik Han’dan kalan kuzey kapısıdır; kitabesi üzerindedir.", "Mahalle meydanında, çınarın doğusundadır.", year = 1498),
        ("Aksu" to "Konak") to SightGuide("Muallimzade Ahmet Efendi adına kayıtlı, 1743 tarihli mektep ve tekke yapısıdır. Tekke bölümü yıkılmıştır.", "Çarşının önünden mahalle içine giderken yolun üzerindedir.", year = 1743),
        ("Aksu" to "Çeşmeler") to SightGuide("Meydandaki çeşmenin kemeri iki sütuna oturur; üzerinde padişah tuğrası ve on satırlık kitabe vardır. II. Abdülhamid’in emriyle Bursa Valisi Münir Paşa yaptırdı; bazı yerel kaynaklar yılını 1914 diye yazar.", made = "II. Abdülhamid dönemi (1876-1909)"),
        ("Aksu" to "Çiçek Dede Türbesi") to SightGuide("Köyü 14. yüzyılda kurduğu anlatılan Horasan erenlerinden Çiçek Dede’nin adını taşır."),
        ("Aksu" to "Çınar") to SightGuide("Atatürk’ün gölgesinde dinlenip köylülerle konuştuğu çınardır. Yaşı 420 dolayında hesaplanmıştır; koruma altındadır.", "Mahalle meydanındadır.", made = "yaklaşık 420", alive = true),
        ("Alaçam" to "Alaçam Şelalesi") to SightGuide("Uludağ’ın kar sularıyla beslenir ve yaklaşık 10 metreden dökülür. İlkbaharda ve yaz başında en gürdür. Kanyonu ve patikaları yürüyüşçülerin uğrağıdır.", "Mahalle meydanından başlayan orman patikasıyla yaklaşık 1,5 km yürünür. Kaymayan ayakkabı giyin."),
        ("Alaçam" to "Aynalı Göl") to SightGuide("Yaklaşık 2.310 metrede, buzulun oyduğu bir göldür. Kıyısına çayırlık bir burun girer; rüzgârsız havada arkasındaki kayalık yamaç suya yansır.", LAKES_WAY),
        ("Alaçam" to "Kara Göl") to SightGuide("Yaklaşık 2.270 metrede, neredeyse yuvarlak ve koyu mavi bir buzul gölüdür. Göllerin en büyüğüdür; zirvenin dik yamacı hemen üstünde yükselir.", LAKES_WAY),
        ("Alaçam" to "Kilimli Göl") to SightGuide("Yaklaşık 2.330 metrede, derinliği 4,5 metre dolayında bir buzul gölüdür. Dibindeki bitkiler yüzünden suyu yer yer yeşil görünür.", LAKES_WAY),
        ("Alaçam" to "Buzlu Göl") to SightGuide("Yaklaşık 2.390 metreyle dört gölün en yükseğidir; Kilimli Göl’ün az yukarısında, taşlık yamacın dibindedir. Kıyısındaki kar bazı yıllar ağustosta bile erimez.", LAKES_WAY),
        ("Barakfakih" to "Barakfakih Türbesi") to SightGuide("Mahalleye adını veren, Osmanlı’nın kuruluş yıllarında yaşamış din bilgini Burak Fakih’in yatırıdır; eski mezar taşı bahçesinde durur. Mayısta onun için anma yapılır."),
        ("Barakfakih" to "Cami") to SightGuide("Köye 1563’te Bâli Çelebi’nin yaptırdığı cami yıkılınca yerine bugünkü cami yapılmıştır.", made = "ilk cami 1563"),
        ("Dudaklı" to "Dudaklı Çınarı") to SightGuide("Mahallenin simgesi olan, içi mağara gibi oyulmuş ulu çınardır. Gülruh Hatun’un gölgesinde dinlendiği söylenir. Basında 1.200 yaşında olduğu yazılır; bunun bir ölçümü yoktur.", "Mahallenin yaklaşık 1 km üstündeki tepededir.", made = "ölçülmemiş; basında 1.200 yazılır", alive = true),
        ("Barakfakih" to "Barakfakih Çınarı") to SightGuide("Mahalle meydanının ortasındaki büyük çınardır.", "Mahalle meydanında, köy konağının önündedir."),
        ("Dudaklı" to "Selviler") to SightGuide("Gülruh Hatun Çiftliği diye anılan yerdeki iki yaşlı servidir.", "Mahallenin girişindedir."),
        ("Narlıdere" to "Narlıdere Kanyonu") to SightGuide("Dere yatağı boyunca ilerleyen, orta zorlukta bir kanyondur.", "Sarp yerleri vardır; 2026’da burada mahsur kalanlar halatla kurtarıldı. Tek başınıza girmeyin, bilen biriyle gidin."),
        ("Narlıdere" to "Narlıdere Şelalesi") to SightGuide("Kireçtaşı kayalardan dökülür; bu yüzden Kireçtaşı Şelalesi de denir. Üst yanında kayaların arasında doğal bir havuz vardır. Haziran 2026’da mahalleli, çöp ve tarlalara verilen zarar yüzünden yüzme, piknik, kamp ve gezi için girişin yasak olduğunu duyurdu. Gitmeden önce Narlıdere muhtarına sorun.", "Mahalleden yaklaşık 10-15 dakikalık yürüyüştür. Kayalar dik ve kaygandır."),
        ("Saitabat" to "Saitabat Şelalesi") to SightGuide("Uludağ’dan inen su yaklaşık 5 metreden dökülür. Çevresinde yürüyüş yolu, piknik yerleri ve kahvaltı mekânları vardır. Hafta sonları kalabalık olur.", "Derekızık’a 3 km’dir. Kestel istasyonundan kalkan D19 otobüsü yakınına kadar gider."),
        ("Kestel Merkez" to "Kestel Kalesi") to CASTLE,
        ("Kestel Merkez" to "Vani Mehmet Hamamı") to VANI_BATH,
        ("Kestel Merkez" to "Vani Mehmet Camii") to VANI_MOSQUE,
        ("Kale" to "Kestel Kalesi") to CASTLE,
        ("Vani Mehmet" to "Vani Mehmet Camii") to VANI_MOSQUE,
        ("Vani Mehmet" to "Vani Mehmet Hamamı") to VANI_BATH,
        ("Aksu" to "Hamam") to SightGuide("15. yüzyılın ilk yarısından kaldığı düşünülür. Bugün Aksu Köy Müzesi’dir; içinde eski köy yaşamından eşyalar ve fotoğraflar vardır.", made = "15. yüzyılın ilk yarısı, yaklaşık 600 yıllık"),
        ("Aksu" to "İmam Evi") to SightGuide("Eski tekkenin devamı olan evdir."),
        ("Aksu" to "Cami") to SightGuide("Bursa Kadısı Muallimzade Ahmet Efendi 1572’de yaptırdı. Tek minareli, sade bir camidir.", year = 1572),
        ("Babasultan" to "Cami") to SightGuide("Orhan Gazi’nin 1335’te yaptırdığı, Osmanlı’nın en eski köy camilerindendir. Geyikli Baba Camisi diye de anılır.", year = 1335),
        ("Babasultan" to "Türbe") to SightGuide("Orhan Gazi döneminin dervişi Geyikli Baba’nın türbesidir. Sandukaların üstünde, adını hatırlatan geyik boynuzları asılıdır.", "Caminin yanındadır.", made = "14. yüzyıl, Orhan Gazi dönemi"),
        ("Babasultan" to "Hamam") to SightGuide("Orhan Gazi dönemine tarihlenen erken Osmanlı hamamıdır; 1520’lerin kayıtlarında adı geçer. Bugün kullanılmıyor.", made = "14. yüzyıl, Orhan Gazi dönemi"),
        ("Babasultan" to "Çınar") to SightGuide("Gövdesi birkaç kola ayrılan dev bir çınardır. Yaşının yedi yüzü geçtiği ve onu Geyikli Baba’nın diktiği anlatılır.", "Türbenin yakınındadır.", made = "700’ün üzerinde (rivayete göre)", alive = true),
        ("Babasultan" to "Çeşme") to SightGuide("Üzerinde haç işareti bulunan eski çeşmedir. Taşındaki izlerin Geyikli Baba’nın eli ve ayağı olduğuna inanılır.", "Caminin yanındadır."),
        ("Barakfakih" to "Tarihî Konak") to SightGuide("Meydanda, iki katlı eski mahalle konağıdır. Büyükşehir 2014’te başladığı çalışmayla aslına uygun olarak yeniledi; 2015’ten beri kültür merkezi ve köy konağıdır.", "Mahalle meydanında, çınarın yanındadır."),
        ("Derekızık" to "Küreklidere Şelalesi") to SightGuide("Orman içinde, dört basamak hâlinde yaklaşık 82 metreden dökülür. Vadisinde elliden çok ağaç türü sayılmıştır; sonbaharda renkleri görülmeye değerdir.", "Saitabat yolundan arabayla ya da yaklaşık bir saatlik yürüyüşle gidilir; yolun son bölümü yürünür."),
        ("Derekızık" to "Roma Yolu") to SightGuide("Mahallenin hemen yanından eski bir Roma kaldırımı geçer.", made = "Roma dönemi"),
        ("Derekızık" to "Manastır Kalıntısı") to SightGuide("Mahallenin hemen üstünde eski bir manastırın kalıntısı vardır."),
        ("Derekızık" to "Kaynarca Çeşmesi") to SightGuide("Rumlardan kalma bir çeşmedir; yıpranmış durumdadır.", "Mahallenin çıkışındadır."),
        ("Dudaklı" to "Çınarlı Yol") to SightGuide("İki yanı yaşlı çınarlarla kaplı mahalle yoludur; sonbaharda fotoğrafçılarla dolar. Bir ucu Gölbaşı Göleti’ne yakındır.", "Bursa-İnegöl yolundan Dudaklı’ya dönünce mahalleye varmadan geçilir. Yol trafiğe açıktır; durup fotoğraf çekerken dikkat edin."),
        ("Erdoğan" to "Erdoğan Göleti") to SightGuide("Çevresi çayır ve ağaçlık olan bir gölettir; kampçılar da gelir. Göletlerde yüzmek tehlikelidir, suya girmeyin.", "Mahalleye varınca yerini sorun."),
        ("Erdoğan" to "Roma Yolu") to SightGuide("Bursa’yı Yenişehir ve İznik’e bağlayan eski yolun buradaki bölümüdür; Dimboz Boğazı’ndan geçer.", made = "Roma dönemi"),
        ("Erdoğan" to "Aydoğdu Türbesi Şehitliği") to SightGuide("Osman Gazi’nin yeğeni Aydoğdu Bey, 1302’deki Dimboz Muharebesi’nde burada şehit düştü. Mezarı yol üzerindedir.", "Mahalleden Koyunhisar yönüne giden yolun üzerindedir."),
        ("Kayacık" to "Tarihî Konaklar") to SightGuide("Mahallenin eski konaklarıdır. İçlerinde oturulan evler olabilir; dışarıdan bakın."),
        ("Narlıdere" to "Kaya Tırmanışı") to SightGuide("Narlıdere kayalıkları Bursa’nın spor tırmanışı yapılan yerlerindendir.", "Yalnız deneyimli tırmanıcılarla ve uygun donanımla çıkın."),
        ("Osmaniye" to "Cami") to SightGuide("Mahalle camisi, 2005’te korunması gerekli kültür varlığı olarak tescillenmiştir.", "Mahallenin içindedir."),
        ("Osmaniye" to "Alaçam-Saitabat Yürüyüşü") to SightGuide("Alaçam’dan başlayıp Deliçay vadisini geçen, Orhaniye ve Osmaniye’nin üstünden Saitabat ile Küreklidere’ye inen yaklaşık 18 kilometrelik orman yürüyüşüdür.", "Uzun bir yoldur ve her yerinde işaret yoktur. Yolu bilen biriyle ya da bir yürüyüş grubuyla gidin."),
        ("Orhaniye" to "Deliçay Vadisi") to SightGuide("Uludağ’ın kar sularını taşıyan Deliçay’ın ormanlık vadisidir. Yukarısında, Alaçam yönünde şelalesi ve doğal havuzları vardır.", "Orhaniye’nin yukarısından orman patikalarıyla inilir. Dere yatağı kaygandır; ilkbaharda su yükselir."),
        ("Orhaniye" to "Uludağ Yürüyüş Yolu") to SightGuide("Uludağ’ın zirvesinden inen yürüyüşçülerin mahalleye ulaştığı orman yoludur. Osmaniye ve Saitabat üzerinden Cumalıkızık’a kadar sürer.", "Tamamı uzun bir dağ yürüyüşüdür. Kısa bir gezinti için mahallenin üstündeki orman yolu yeter."),
        ("Kozluören" to "Ören Yeri") to SightGuide("Mahalleye adını verdiği söylenen antik yerleşim kalıntısıdır; çevresi ceviz ağaçlarıyla kaplıydı."),
        ("Kozluören" to "Er Meydanı") to SightGuide("Beş yüzyılı aşan Kozluören yağlı güreşlerinin yapıldığı alandır."),
        ("Burhaniye" to "Köy Pınarı") to SightGuide("Yazın soğuk, kışın ılık aktığı söylenen meydan pınarıdır. Bir zamanlar çevresi söğütlerle kaplıymış.", "Mahalle meydanındadır."),
        ("Burhaniye" to "Bursa Ovası Manzarası") to SightGuide("Mahallenin yamacından Kestel ve Bursa Ovası boydan boya görünür.", "Mahallenin ova tarafındaki sırtından bakın."),
        ("Çataltepe" to "Eski Yenişehir Yolu") to SightGuide("Kestel’den çıkıp buradan geçerek Dimboz Boğazı’na varan tarihî yoldur; Bursa’yı Yenişehir ve İznik’e bağlardı."),
        ("Gölbaşı" to "Gölbaşı Göleti") to SightGuide("Ormanların arasında, turkuaz renkli bir su gölüdür. 1938’de açıldı; Aksu Deresi’yle beslenir ve Bursa Ovası’nı sular. Kurak yıllarda suyu çok çekilir.", "Ankara yolunda, Turanköy rampasına varmadan Gölbaşı mevkiindedir. Suya girmeyin.", year = 1938),
        ("Gölbaşı" to "Gölbaşı Piknik Alanı") to SightGuide("Göletin kıyısındadır; masaları vardır. Kıyıda yürünür, balık tutulur."),
        ("Gölcük" to "Kavaklar Göleti") to SightGuide("Mahalleye adını veren küçük göldür. Buradan Nüzhetiye ve Kayacık’a uzanan yaklaşık 11 kilometrelik bir doğa yürüyüşü de vardır.", "Mahallenin 2-3 km dışındadır."),
        ("Gölcük" to "Köy Yatırları") to SightGuide("Arap Dede, Hu Dede ve Uzun Dede adıyla anılan üç yatırdır. Eskiden baharda, yağmur için Arap Dede’de tören yapılırmış."),
        ("Gözede" to "Göz Dede Mezarı") to SightGuide("Mahalleye adını verdiğine inanılan Göz Dede’nin mezarıdır.", "Mahalle mezarlığındadır."),
        ("Gözede" to "Osmanlı Mezar Taşları") to SightGuide("Mahalle mezarlığında Osmanlı Türkçesiyle yazılmış eski mezar taşları vardır.", "Mahalle mezarlığındadır."),
        ("Gözede" to "Uludağ Manzarası") to SightGuide("Mahallenin karşısında Uludağ bütün yüksekliğiyle durur; kışın karlı hâli özellikle güzeldir."),
        ("Nüzhetiye" to "Eski Yerleşim Yeri") to SightGuide("Araştırmacılar mahallenin çevresinde Yunanca yazıtlar ve tarih öncesinden bir yerleşim yeri belirlemiştir.", "İşaretli bir gezi yeri değildir; yerini mahalle sakinlerine sorun."),
        ("Nüzhetiye" to "Gölcük-Kayacık Yürüyüşü") to SightGuide("Gölcük Göleti’nden gelip Nüzhetiye’den geçerek Kayacık’a uzanan yaklaşık 11 kilometrelik doğa yürüyüşüdür.", "Yürüyüş genellikle Gölcük’ten başlar."),
        ("Ağlaşan" to "Ağlaşan Camii") to SightGuide("Özgün dokusunu koruyan mahalle camisidir.", "Mahallenin içindedir."),
        ("Ağlaşan" to "Ağlaşan Göleti") to SightGuide("Mahallenin yakınındaki gölettir; çevredeki doğa yürüyüşleri üstündeki sırttan geçer."),
        ("Sayfiye" to "Baydın Yaylası") to SightGuide("Hacı Ali Konağı denen düzlüğün de bulunduğu yayladır. Yolda küçük bir şelale vardır.", "Mahalleden yukarı yürünür; yol diktir. Bölgede ayı görüldüğü için yalnız gitmeyin."),
        ("Sayfiye" to "Aktaş Tepe") to SightGuide("Baydın Yaylası’nın üstündeki, geniş manzaralı sırttır.", "Yayladan sonra devam eden dik bir yürüyüşle çıkılır."),
        ("Şevketiye" to "Aceli Konağı") to SightGuide("Yaklaşık 1.740 metrede, yürüyüşçülerin kamp yaptığı orman düzlüğüdür.", "Mahalleden orman yoluyla çıkılır. Hava çabuk değişir; hazırlıklı gidin."),
        ("Şevketiye" to "Çelebi Yaylası") to SightGuide("Aceli Konağı ve Eğrikar’dan sonra varılan, yaklaşık 2.000 metredeki yayladır.", "Zorlu bir dağ yürüyüşüdür; yolu bilen biriyle gidin."),
        ("Soğuksu" to "Soğuk Pınar") to SightGuide("Mahalleye adını veren pınardır. Eskiden kutsal sayılan bu tür pınarların çevresi mesire yeriydi."),
        ("Kazancı" to "Kazancı Geçidi") to SightGuide("Roma döneminden beri kullanılan geçittir; bölgeden eski Roma kaldırımı geçer. Kurtuluş Savaşı’nda Bursa savunmasının önemli hatlarından biriydi.", "Mahallenin yakınındaki Kazancı Bayırı’dır.", made = "Roma döneminden beri kullanılıyor"),
        ("Ümitalan" to "Meyve Bahçeleri") to SightGuide("Mahallenin çevresi meyve bahçeleriyle kaplıdır; en çok şeftali yetişir. Bahçeler ilkbaharda çiçek açar.", "Mahallenin çevresindedir. Bahçeler mahallelinindir; sahibine sormadan girmeyin."),
        ("Seymen" to "Kızılcıklı Boğazı") to SightGuide("Bursa’dan Yenişehir’e geçilen eski boğazdır; adını bir zamanlar çevresini kaplayan kızılcık ağaçlarından alır.", "Bursa-Yenişehir yolunda, mahallenin yanındadır."),
        ("Turanköy" to "Göl ve Ova Manzarası") to SightGuide("Mahallenin yakınındaki çamlık sırttan Gölbaşı Göleti, ova ve arkasındaki dağlar birlikte görünür."),
    )
}
