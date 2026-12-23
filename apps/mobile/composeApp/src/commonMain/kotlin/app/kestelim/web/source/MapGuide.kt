package app.kestelim.web.source

/** What there is to know about a place and how to reach it. [formerly]: the name it had before. */
class PlaceGuide(val about: String, val way: String, val formerly: String? = null)

class SightGuide(val about: String, val way: String? = null)

/**
 * Short guides to the places of [TourismMap] and their sights (K-221), put together in our own words from the pages of the
 * municipality, the district governorship, the metropolitan municipality, the villages' associations and Kestel's local
 * papers (listed in docs/KARARLAR.md, K-221). What a source tells as a tale is told as one here; a sight without a source has no guide.
 */
object MapGuide {
    private const val TOWN_WAY = "İlçe merkezindedir. Bursa’dan Ankara yolu yönünde ilerleyin ya da BursaRay’ın Kestel hattıyla son durağa gelin."

    fun of(place: MapPlace): PlaceGuide? = PLACES[place.name] ?: HOODS[place.name]
    fun of(place: MapPlace, sight: Sight): SightGuide? = SIGHTS[place.name to sight.name]

    val PLACES: Map<String, PlaceGuide> = mapOf(
        "Kestel Merkez" to PlaceGuide(
            "Adı Latince “kalecik” demek olan “kastel”den gelir. Doğu Roma’nın sınır kalesiyken 1300’lerin başındaki Dimboz Muharebesi’nin ardından Osmanlı’ya geçti. Vani Mehmet Efendi cami, medrese, imaret, fırın, değirmen ve hamam yaptırınca kalenin çevresi yerleşim yeri oldu. 1990’da ilçe oldu.",
            "Bursa’dan Ankara yolu yönünde ilerleyin. BursaRay’ın Kestel hattıyla da gelinir; son durak Kestel istasyonudur.",
        ),
        "Aksu" to PlaceGuide(
            "Eski İpek Yolu üzerinde bir konak yeriydi; hanı, hamamı, camisi, çınarları ve avlulu evleriyle dokusunu korumuştur. Uludağ’dan inen Göksu Deresi’nin iki yakasına kuruludur. Atatürk 1922, 1924 ve 1925’te köye gelmiş, meydanda halkla sohbet etmiştir. Evlerin ara katlarında bir zamanlar ipek böceği yetiştirilirdi.",
            "Kestel’e yaklaşık 12, Bursa’ya 25 km. Ankara yolundan eski İnegöl yoluna girin; yol köyün içinden geçer.",
        ),
        "Alaçam" to PlaceGuide(
            "Uludağ’ın yamacında, çam ormanlarının içinde, ilçenin en yüksek köylerindendir. 1877-78 Osmanlı-Rus Savaşı’ndan sonra Gürcistan’dan gelen aileler kurdu. Uludağ’ın zirvesine ve buzul göllerine buradan yürünür. Köyde ahududu ve böğürtlen yetiştirilir.",
            "Kestel’e 17, Bursa’ya 34 km. Köy meydanından sonrası yürüyüş yoludur.", "Teşvikiye",
        ),
        "Babasultan" to PlaceGuide(
            "Adını, Orhan Gazi döneminde yaşamış derviş Geyikli Baba’dan alır. Cami, türbe ve hamam onun külliyesinin parçalarıdır; yanlarındaki ulu çınarı onun diktiği anlatılır. Köyde her yıl anma ve pilav günü yapılır.",
            "İlçenin güneydoğu ucunda, İnegöl tarafındadır. Ankara yolundan İnegöl yönüne ilerleyip köy yoluna dönün.",
        ),
        "Barakfakih" to PlaceGuide(
            "Adını, Osmanlı’nın kuruluş yıllarında yaşamış din bilgini Burak Fakih’ten alır; köy ona vakıf olarak verilmiştir. 1991’de belde, 2012’de mahalle oldu. Şeftalisi, armudu ve kasap köftesiyle bilinir. Mayısta Burak Fakih için anma ve pilav günü yapılır.",
            "Kestel’e 7, Bursa’ya 21 km. Bursa-İnegöl yolunun yaklaşık 4 km kuzeyindedir.",
        ),
        "Derekızık" to PlaceGuide(
            "Oğuzların Kızık boyunun kurduğu Kızık köylerinin en doğudakidir; 1330’larda Deliçay kıyısında kurulduğu yazılır. Çileğiyle tanınır.",
            "Ankara yolundan Çimento Fabrikası kavşağında dönün, Derekızık ve Saitabat tabelalarını izleyin.",
        ),
        "Dudaklı" to PlaceGuide(
            "1487 tarihli kayıtta adı geçer; Gülruh Hatun’un vakıf köyüydü. Bugünkü adının, burada yetişen tatlı duttan (“dudu tatlı”) geldiği söylenir. Köyün içinde ve üstündeki tepede anıt çınarlar vardır; eski hamamdan yalnız kahvenin önündeki kurna kalmıştır. Her yıl Çıngıraklı Dede şöleni yapılır.",
            "Kestel’e 13 km. Bursa-İnegöl yolunda, Gölbaşı mevkiindeki Turanköy rampasının başından köye dönülür; yol yaklaşık 3 km’dir ve Çınarlı Yol’dan geçer.", "Geçkinöz",
        ),
        "Erdoğan" to PlaceGuide(
            "Kestel’i Osmanlı’ya açan Dimboz Muharebesi adını bu köyden alır. İlçenin en eski köylerindendir; 1300’lerde kurulduğu düşünülür. 1877-78 savaşından sonra Bulgaristan’ın Razgrad yöresinden aileler de yerleşti.",
            "Bursa’yı Yenişehir’e bağlayan yolun üzerindedir. Ankara yolundan Turanköy’de Yenişehir yönüne ayrılın.", "Dimboz",
        ),
        "Kayacık" to PlaceGuide(
            "İlçenin kuzeyinde küçük bir köydür. Belediyenin haritasında tarihî konakları, hamamı ve çeşmesiyle yer alır; köydeki bir yapı 2024’te korunması gerekli kültür varlığı olarak tescillendi.",
            "Barakfakih ve Narlıdere üzerinden kuzeye çıkan köy yolundadır.",
        ),
        "Narlıdere" to PlaceGuide(
            "Adının, derenin kışın getirdiği nar tanelerinden geldiği anlatılır. Şelalesi ve kanyonuyla yürüyüşçülerin uğrağıdır.",
            "Kestel’e 10, Bursa’ya 22 km. Ankara yolundan Barakfakih yönüne dönün; köy Barakfakih’in biraz ilerisindedir.",
        ),
        "Osmaniye" to PlaceGuide(
            "1877-78 Osmanlı-Rus Savaşı’ndan sonra Artvin ve Batum yöresinden göçenlerin kurduğu dağ köylerindendir.",
            "Derekızık ve Saitabat tarafından Uludağ’a doğru çıkan köy yolundadır.",
        ),
        "Saitabat" to PlaceGuide(
            "Uludağ’dan inen suyun oluşturduğu şelalesiyle ilçenin en çok gezilen köyüdür. Dere boyunda kahvaltı ve dinlenme yerleri vardır.",
            "Bursa’ya 22-25 km. Ankara yolundan Çimento Fabrikası kavşağında dönün, Derekızık ve Saitabat tabelalarını izleyin. BursaRay’ın Kestel istasyonundan D19 otobüsü gider; saatleri yola çıkmadan öğrenin.",
        ),
        "Ağlaşan" to PlaceGuide(
            "İlçenin kuzey ucunda bir köydür. Camisi belediyece, özgün dokusu korunarak yenilendi.",
            "Barakfakih, Narlıdere ve Kayacık üzerinden kuzeye çıkan köy yolunun sonundadır.",
        ),
        "Kozluören" to PlaceGuide(
            "Eski bir Türkmen köyüdür. Yağlı güreşlerinin 525’incisi 2026’da yapıldı. Aynı şenlikte kadınlar günü de vardır: o gün köyü kadınlar yönetir, köye erkek alınmaz.",
            "Bursa’ya yaklaşık 40 km. Eskişehir yolunda, İnegöl’e varmadan köy yoluna dönün.",
        ),
        "Burhaniye" to PlaceGuide(
            "1877-78 savaşından sonra Batum, Posof ve Balkanlar’dan gelenler kurdu. Eski adını meydandaki pınarın söğütlerinden aldığı, bu pınarın yazın soğuk, kışın ılık aktığı söylenir. Bursa Ovası’na bakan bir yamaçtadır.",
            "Eski İnegöl yolundan güneye ayrılan köy yolundadır.", "Söğütlü",
        ),
        "Çataltepe" to PlaceGuide(
            "Bir Yörük köyüdür: 30 hanelik Karakeçeli obasının kurduğu anlatılır. Adı ise daha 17. yüzyıl kayıtlarında geçer. Vani Mehmet Efendi’nin vakıf köylerindendi; Bursa’yı Yenişehir’e bağlayan eski yol buradan geçerdi.",
            "Kestel’in hemen doğusunda, Bursa-İnegöl yolunun yakınındadır.",
        ),
        "Gölbaşı" to PlaceGuide(
            "Göletin doğu kıyısında, gençleri şehre göçünce iyice küçülmüş bir köydür. Yapımına 1933’te başlanan gölet 1938’de açıldı ve Bursa Ovası’nı sular. Kıyısında piknik alanı vardır. Kurak yıllarda su çok çekilir; 2025’te gölet kurumuştu.",
            "Ankara yolunda, Turanköy rampasına varmadan Gölbaşı mevkiindedir.",
        ),
        "Gölcük" to PlaceGuide(
            "Adını, 2-3 km ötedeki Kavaklar’da bulunan küçük gölden alır. 1350-1500 arasında kurulduğu sanılan bir Yörük-Türkmen köyüdür. Baharda Hu Dede ve Arap Dede için anma hayrı yapılır.",
            "Kestel’e 25 km ile ilçenin en uzak köylerindendir; kuzeydoğudadır.",
        ),
        "Gözede" to PlaceGuide(
            "İlçenin en eski köylerinden sayılır; “Göz Dede” adlı bir ermişin kurduğuna inanılır. Ahududu üretiminin önde gelen köyüdür, böğürtlen de yetiştirilir.",
            "Eski İnegöl yolundan, Aksu’ya varmadan güneye, Uludağ yamacına çıkan köy yolundadır.",
        ),
        "Lütfiye" to PlaceGuide(
            "1877-78 savaşında Bulgaristan’ın İslimye yöresinden göçenler kurdu. Tatlı sularıyla bilinir; ahududu, böğürtlen ve çilek yetiştirilir. Yüz yılı aşkın süredir her yıl Emir Dede pilav günü yapılır. İmece ve konuğa sırayla yemek verme geleneği sürer.",
            "Kestel’e 17, Bursa’ya 29 km. Eski İnegöl yolundan Aksu’nun içinden geçin; köy 5 km yukarıdadır.", "Maşatalan",
        ),
        "Nüzhetiye" to PlaceGuide(
            "1877-78 savaşından sonra Bulgaristan’ın Veliko Tırnova yöresinden göçenler kurdu.",
            "İlçenin kuzeyinde, Kayacık ile Gölcük arasındaki köy yolundadır.", "Barak",
        ),
        "Orhaniye" to PlaceGuide(
            "Alaçam’ın kuzeybatısındaki komşu köydür. Burhaniye ile arasından Deliçay geçer.",
            "Osmaniye’nin biraz ilerisinde, Uludağ’a çıkan köy yolundadır.", "Hatila",
        ),
        "Sayfiye" to PlaceGuide(
            "Artvin ve Batum yöresinden göçenlerin kurduğu bir dağ köyüdür. 1960’ların sonuna kadar araba yolu yoktu; köye Kozluören’den patikayla yürünürdü.",
            "Aksu’dan sonra Şevketiye üzerinden çıkılır.", "Baydın",
        ),
        "Seymen" to PlaceGuide(
            "Bulgaristan’dan göçenlerin kurduğu köylerdendir. Eski adı, çevresindeki kızılcık bahçelerinden gelir.",
            "Bursa-Yenişehir yolunda, Erdoğan’ın doğusundadır.", "Kızılcıklı",
        ),
        "Soğuksu" to PlaceGuide(
            "1877-78 savaşından sonra Bulgaristan’dan göçenlerin kurduğu köylerdendir.",
            "Bursa-Yenişehir yolundan, Seymen’den güneydoğuya ayrılan köy yolundadır.", "Ayazma",
        ),
        "Şevketiye" to PlaceGuide(
            "Balkanlar’ın Tırnova yöresinden 1877-78 savaşı sonrasında göçenler kurdu.",
            "Eski İnegöl yolundan Aksu’yu geçince güneye çıkan köy yolundadır; Lütfiye’nin doğusundadır.", "Kurfal",
        ),
        "Şükraniye" to PlaceGuide(
            "Boşnak göçmenlerin 1900’lerin başında kurduğu köydür; halk hâlâ eski adını kullanır. Belediyenin burada 239 bin metrekarelik Kazancı Mesire Alanı projesi vardır; gitmeden önce açık olup olmadığını belediyeye sorun.",
            "Eski İnegöl yolundan Aksu’yu geçip doğuya devam edin.", "Kazancı",
        ),
        "Turan" to PlaceGuide(
            "İlçenin iki Boşnak köyünden biridir. Daha eski kayıtlarda da adı geçer; Boşnaklar 1895-1910 arasında yerleşti. Boşnak böreği “pita” için baharda şenlik yapılır.",
            "Ankara yolunun üzerinde, Yenişehir ayrımının yanındadır.",
        ),
        "Ümitalan" to PlaceGuide(
            "1877-78 savaşından sonra Balkanlar’dan göçenlerin kurduğu, tepeye yaslanmış bir köydür.",
            "Turanköy’den Eskişehir yoluna devam edin; köy bu yolun batı yanındadır.",
        ),
        "Yağmurlu" to PlaceGuide(
            "1877-78 savaşından sonra Bulgaristan’dan göçenlerin kurduğu köylerdendir.",
            "Bursa-Yenişehir yolundan Seymen’de ayrılın; Soğuksu yolundan güneye dönülür.", "Ayniye",
        ),
    )

    /** The town's neighbourhoods and Serme (K-223). */
    private val HOODS: Map<String, PlaceGuide> = mapOf(
        "Ahmet Vefik Paşa" to PlaceGuide("Adını, Bursa valiliği de yapmış Osmanlı devlet adamı ve yazar Ahmet Vefik Paşa’dan alır. İlçe merkezinin mahallelerindendir.", TOWN_WAY),
        "Esentepe" to PlaceGuide("İlçe merkezinin mahallelerindendir. Kapalı pazar alanı buradadır; altındaki merkezde tel kırma, tezhip ve dikiş gibi kurslar açılır. Çilek Kafe Parkı da bu mahallededir.", TOWN_WAY),
        "Kale" to PlaceGuide("Kestel’in en eski mahallelerindendir; adı ilçenin simgesi olan kaleden gelir. Belediye binası da bu mahallededir.", TOWN_WAY),
        "Serme" to PlaceGuide("Ankara yolu üzerinde, armut bahçeleriyle bilinen bir kırsal mahalledir. Köy kahvesini belediye yeniledi; bugün mahallelinin buluşma yeridir.", "İlçe merkezine yaklaşık 5 km. Ankara yolundan gidilir."),
        "Vani Mehmet" to PlaceGuide("Adını, 17. yüzyılda Kestel’e cami, medrese ve hamam yaptıran Vani Mehmet Efendi’den alır. 2023’te açılan Şehit Eren Bülbül Parkı bu mahallededir.", TOWN_WAY),
        "Yeni Mahalle" to PlaceGuide("İlçe merkezinin mahallelerindendir.", TOWN_WAY),
    )

    val SIGHTS: Map<Pair<String, String>, SightGuide> = mapOf(
        ("Kestel Merkez" to "Kestel Kalesi") to SightGuide(
            "Doğu Roma’nın, doğudan gelecek akınlara karşı yaptığı sınır kalesidir; ilçe adını ondan alır. Belediye kaleyi yürüyüş yolları ve seyir terasları olan bir arkeoparka dönüştürüyor.",
            "İlçe merkezindedir. Çalışma sürdüğü için gezmeden önce açık olup olmadığını belediyeye sorun.",
        ),
        ("Kestel Merkez" to "Vani Mehmet Hamamı") to SightGuide("Vani Mehmet Efendi külliyesinin, camiyle birlikte ayakta kalan yapısıdır. Belediye restore ediyor.", "İlçe merkezinde, Vani Mehmet Camii’nin yanındadır."),
        ("Kestel Merkez" to "Vani Mehmet Camii") to SightGuide("17. yüzyılda Vani Mehmet Efendi’nin yaptırdığı külliyenin camisidir. Vani Mehmet Efendi’nin türbesi de buradadır.", "İlçe merkezindedir."),
        ("Aksu" to "Hamam") to SightGuide("15. yüzyılın ilk yarısından kaldığı düşünülür. 2011’de onarıldı ve Aksu Köy Müzesi oldu."),
        ("Aksu" to "Han Kapısı") to SightGuide("Tüccar Hoca Dursun’un 1498’de yaptırdığı Beylik Han’dan kalan kuzey kapısıdır; kitabesi üzerindedir.", "Köy meydanında, çınarın doğusundadır."),
        ("Aksu" to "Konak") to SightGuide("Muallimzade Ahmet Efendi adına kayıtlı, 1743 tarihli mektep ve tekke yapısıdır. Tekke bölümü yıkılmıştır.", "Çarşının önünden köy içine giderken yolun üzerindedir."),
        ("Aksu" to "İmam Evi") to SightGuide("Eski tekkenin devamı olan ev, 2010-2011’de cami ve hamamla birlikte yeniden yapıldı."),
        ("Aksu" to "Çeşmeler") to SightGuide("Meydandaki çeşmenin kemeri iki sütuna oturur; üzerinde padişah tuğrası ve on satırlık kitabe vardır."),
        ("Aksu" to "Cami") to SightGuide("Bursa Kadısı Muallimzade Ahmet Efendi 1572’de yaptırdı. Tek minareli, sade bir köy camisidir; 2011’de onarıldı."),
        ("Aksu" to "Çiçek Dede Türbesi") to SightGuide("Köyü 14. yüzyılda kurduğu anlatılan Horasan erenlerinden Çiçek Dede’nin adını taşır."),
        ("Aksu" to "Çınar") to SightGuide("Atatürk’ün gölgesinde dinlenip köylülerle konuştuğu çınardır. Yaşı 420 dolayında hesaplanmıştır; koruma altındadır.", "Köy meydanındadır."),
        ("Alaçam" to "Alaçam Şelalesi") to SightGuide("Uludağ’ın kar sularıyla beslenir ve yaklaşık 10 metreden dökülür. İlkbaharda ve yaz başında en gürdür. Kanyonu ve patikaları yürüyüşçülerin uğrağıdır.", "Köy meydanından başlayan orman patikasıyla yaklaşık 1,5 km yürünür. Kaymayan ayakkabı giyin."),
        ("Alaçam" to "Buzul Gölleri") to SightGuide("Uludağ’ın zirvesine yakın krater gölleridir. Aynalıgöl, Kilimligöl ve Buzlugöl’de su bulunur.", "Uzun ve yüksek bir dağ yürüyüşüdür. Hava çabuk değişir; bilen biriyle ve uygun donanımla çıkın."),
        ("Babasultan" to "Cami") to SightGuide("Geyikli Baba Camisi diye de anılır; Osmanlı’nın ilk döneminden kalan külliyenin parçasıdır."),
        ("Babasultan" to "Türbe") to SightGuide("Orhan Gazi döneminin dervişi Geyikli Baba’nın türbesidir.", "Caminin yanındadır."),
        ("Babasultan" to "Hamam") to SightGuide("Orhan Gazi dönemine tarihlenen erken Osmanlı hamamıdır."),
        ("Babasultan" to "Çınar") to SightGuide("Geyikli Baba’nın diktiği anlatılan ulu çınardır."),
        ("Barakfakih" to "Barakfakih Türbesi") to SightGuide("Köye adını veren Burak Fakih’in yatırıdır. Mayısta burada onun için anma yapılır."),
        ("Barakfakih" to "Cami") to SightGuide("Köye 1563’te Bâli Çelebi’nin yaptırdığı cami yıkılınca yerine bugünkü cami yapılmıştır."),
        ("Derekızık" to "Küreklidere Şelalesi") to SightGuide("Orman içinde, yürüyüşçülerin sevdiği bir şelaledir.", "Çoğunlukla kent ormanının içinden geçen patikayla gidilir; yolun son bölümü yürünür."),
        ("Dudaklı" to "Çınarlı Yol") to SightGuide("İki yanı yaşlı çınarlarla kaplı köy yoludur; sonbaharda fotoğrafçılarla dolar. Sonunda, göletin kıyısında piknik alanı vardır.", "Bursa-İnegöl yolundan Dudaklı’ya dönünce köye varmadan geçilir. Yol trafiğe açıktır; durup fotoğraf çekerken dikkat edin."),
        ("Dudaklı" to "Dudaklı Çınarı") to SightGuide("Köyün simgesi olan ulu çınardır. Gülruh Hatun’un gölgesinde dinlendiği söylenir."),
        ("Dudaklı" to "Selviler") to SightGuide("Gülruh Hatun Çiftliği diye anılan yerdeki iki yaşlı servidir.", "Köyün girişindedir."),
        ("Kayacık" to "Tarihî Konaklar") to SightGuide("Belediyenin haritasında köyün eski konakları olarak işaretlidir. İçlerinde oturulan evler olabilir; dışarıdan bakın."),
        ("Narlıdere" to "Narlıdere Kanyonu") to SightGuide("Dere yatağı boyunca ilerleyen, orta zorlukta bir kanyondur.", "Sarp yerleri vardır; 2026’da burada mahsur kalanlar halatla kurtarıldı. Tek başınıza girmeyin, bilen biriyle gidin."),
        ("Narlıdere" to "Şelale") to SightGuide("Köyün yakınındaki vadidedir. Gelirken yanınıza çöp torbası alın; piknik atıkları burada sorun oluyor.", "Vadinin yamaçları diktir; patikadan ayrılmayın."),
        ("Saitabat" to "Saitabat Şelalesi") to SightGuide("Uludağ’dan inen su yaklaşık 5 metreden dökülür. Çevresinde yürüyüş yolu, piknik yerleri ve kahvaltı mekânları vardır. Hafta sonları kalabalık olur.", "Derekızık’a 3 km’dir. Kestel istasyonundan kalkan D19 otobüsü yakınına kadar gider."),
    )
}
