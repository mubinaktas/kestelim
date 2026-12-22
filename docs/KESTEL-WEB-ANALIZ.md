# Kestel Belediyesi web sitesi analizi (mobil yeni yön)

> Tarih: 2026-12-21 · Kaynak: https://www.kestel.bel.tr (yalnızca herkese açık sayfalar, GET)
> Amaç: mobil uygulamanın bilgi mimarisini, görsel dilini ve içeriğini bu siteden türetmek (K-180).
> Yöntem: `robots.txt` (`User-agent: *` / `Allow: /`) izin veriyor; yine de saniyede en fazla 1 istek, tanımlayıcı User-Agent,
> her sayfa bir kez çekildi (~30 istek). Hiçbir forma veri gönderilmedi.
> Not: `ulakbel.kestel.bel.tr/WebBasvuru/istekoneri` sayfası tarayıcıda bir kez açıldı (yalnız okuma). Sayfa kendi yüklenişinde
> `/frontend_feedback` adresine kendiliğinden bir POST atıyor (sayfanın kendi davranışı, olasılıkla telemetri); bizim gönderdiğimiz
> bir form verisi değildir. Bu sayfa tekrar açılmadı.

## 1. Site haritası (üst/alt menü + alt bilgi)

| Grup | Sayfa | Adres | Tür | Mobil karşılığı |
|---|---|---|---|---|
| **Belediyemiz** | Kurumsal Yapı | `/sayfa/kurumsal-yapi` | statik | Kurumsal |
| | Başkan Yardımcıları | `/baskanyardimcilari` | liste | Kurumsal |
| | Meclis Üyeleri / Kararları | `/meclisuyeleri`, `/mecliskararlari` | liste | Kurumsal (sonraki adım) |
| | Encümenler, Eski Başkanlar | `/encumenler`, `/eskibaskanlar` | liste | sonraki adım |
| | **Müdürlükler** | `/mudurlukler` (+ `/mudurlukler/<müdür-adı>/<id>`) | liste → detay | **ilk dalga** |
| | Organizasyon Şeması | `/organizasyonsemasi` | statik (görsel) | uygulama içi tarayıcı |
| | **Muhtarlıklar** | `/muhtarliklar` (+ `/muhtarliklar/<mahalle>/<id>`) | liste (kart) → detay | **ilk dalga** |
| | Yönetmelikler | `/yonetmelikler` | liste (belge) | sonraki adım |
| | KVKK | `/sayfa/kvkk` | statik | Kurumsal |
| | Kamu Spotu | `/videolar/kamu-spotu/1` | video listesi | dış (YouTube) |
| **Kestel** | Kestel Hakkında | `/sayfa/kestel-hakkinda` | statik | Kestel |
| | Milletvekillerimiz, Kardeş Şehirler, Şehitlerimiz | `/milletvekillerimiz`, `/kardes-sehirlerimiz`, `/sehitlerimiz` | liste | sonraki adım |
| | Tarih ve Turizm Haritası | `/sayfa/kestel-tarih-ve-turizm-haritasi` | statik (görsel) | tarayıcı |
| | Kestel Rehberi | `/tarihi-merkezler/gezilecek-yerler/2`, `/tarihi-merkez/<ad>/<id>` | liste → detay | Kestel |
| | Galeri | `/sayfa/galeri` | statik | tarayıcı |
| **Güncel** | **Nöbetçi Eczaneler** | `/sayfa/nobetci-eczaneler` | **üçüncü taraf iframe** (bkz. §4) | tarayıcı |
| | **Haberler** | `/haberler?page=N` (+ `/haberler/<slug>`) | liste (kart, sayfalı) → detay | **ilk dalga** |
| | **Duyurular** | `/duyurular` (+ `/duyurular/<slug>`) | liste (kart) → detay | **ilk dalga** |
| | **İhaleler** | `/ihale-kategorileri` → `/ihaleler/<kategori>/<1-3>` | kategori → liste | ilk dalga (kategoriler) |
| | Etkinlikler | `https://kesteledeger.com/tr/etkinlikler/kultur-sanat` | **dış site** | dış bağlantı |
| | Nöbetçi Zabıta Listesi | `/sayfa/nobetci-zabita-listesi` | görsel/boş (bkz. §4) | tarayıcı |
| | AFAD Acil Toplanma Alanları | `/sayfa/afad` | statik tablo | **ilk dalga** |
| **Planlar-Raporlar** | Faaliyet Raporları, Performans Programı, Stratejik Planlar, İç Kontrol, Kalite | `/faaliyet-raporlari`, `/sayfa/...` | liste/statik (PDF) | sonraki adım |
| | **İmar Planları** | `/imarplanlari` (+ `/imarplani/<slug>/<id>`) | liste (kart) → detay | ilk dalga |
| **Hizmet Rehberi** | Başvuru Kılavuzu | `/sayfa/basvuru-klavuzlari` | statik | sonraki adım |
| | Salon Tahsis, Ulaşım Bizden Başarı Sizden | `ulakbel.kestel.bel.tr/WebBasvuru/...` | **dış (Ulakbel)** | dış bağlantı |
| **İletişim** | Bize Ulaşın | `/iletisim` | statik + iframe | iletişim ekranı |
| | Bilgi Edinme | `/bilgiedinme` | statik | tarayıcı |
| | **İstek ve Öneri** | `/istekveoneri` | **form (iframe → ulakbel)** (bkz. §3) | form ekranı |
| | **Telefon Rehberi** | `/sayfa/telefon-rehberi` | statik tablo (Kurum Adı / Telefon) | **ilk dalga** |
| | Yararlı Linkler | `/yararli-linkler` | liste | Kurumsal |
| | **Sıkça Sorulan Sorular** | `/sss` | akordeon (soru → cevap) | **ilk dalga** |

Üst bilgi: belediye telefonu `0224 372 10 01`, WhatsApp hattı aynı numara, e-posta `belediye@kestel.bel.tr`,
faks `0224 372 81 82`, adres "Kale Mah. Cuma Cad. No:1 Kestel \ BURSA" (alt bilgideki metin, olduğu gibi).
Sosyal: Facebook `kestelbelediye`, Instagram `kestelbelediyesi`, X `KestelBelediye`, YouTube `@kestelbelediyesi16`.

## 2. Sayfa türleri ve ayrıştırma ipuçları (adapter için)

Tüm iç sayfalar aynı iskeleti kullanır: `div.icerik-sayfa-content` içinde başlık `div.icsayfa-ic-baslik`, gövde `div.sayfaicerigi`.

| Tür | İşaret | Alanlar |
|---|---|---|
| **Haber listesi** | `div.haberkategori` kartları; `?page=N` sayfalama (en az 16 sayfa) | bağlantı (`/haberler/<slug>`), başlık (`h3.post-title`), görsel (`data-src`, kestel.bel.tr/storage/thumbnails…), tarih (`div.post-date`: "20 Aralık 2026") |
| **Duyuru / İmar planı listesi** | `a.mlink2` + `.duyurubaslik` | bağlantı, başlık, tarih (yalnız duyuruda; imar planlarında tarih başlığın içinde) |
| **Müdürlük listesi** | `a.mlink` (`/mudurlukler/<müdür-slug>/<id>`) | müdürlük adı. (Bağlantı adresi müdür adını içerir: ayrıştırıcı bunu **kullanıcıya göstermez**, yalnız sitedeki görünür metni gösterir.) |
| **Muhtarlık listesi** | `div.muhtarlik-buyuk-kutu` | muhtar adı (`p` kalın), "Mahalle:", "Telefon:", fotoğraf (`/upload/muhtarliklar/<slug>.webp`) |
| **Telefon rehberi** | `table#datatable` | satır = kurum adı + bir/çok telefon (aynı hücrede satır sonu ile) |
| **SSS** | `div.accordion-item` | soru (`accordion-button`), cevap (`accordion-body`, HTML) |
| **AFAD** | `entry-content` içinde tablo (S.NU, ADI, …) | toplanma alanı satırları |
| **Statik sayfa** | `div.entry-content` | zengin metin (HTML) |
| **Form** | `/istekveoneri` | iframe (bkz. §3) |

**Ayrıntı sayfaları (K-189):** haberde başlık `div.icsayfa-ic-baslik`, ana görsel `div.entry-image`, metin `div.entry-content`, galeri `a.galleryitem`; duyuruda başlık aynı, görsel `a.fancy` ve metin `div.post-detail` içinde (`iframe print_frame` öncesi). Sayfada yayın tarihi yok (yalnız listede).

Sayfalama yalnızca haberlerde görüldü (`?page=N`). Detay sayfaları ikinci dalgada incelenecek (her biri için tek istek, önbellekli).

## 3. İstek ve Öneri sayfası

`https://www.kestel.bel.tr/istekveoneri` sayfasında form sitenin kendisinde değil, `<iframe src="https://ulakbel.kestel.bel.tr/WebBasvuru/istekoneri">` içinde
(ulakBEL İletişim Yönetim Sistemi, JavaScript uygulaması). Sayfada görülen başlık: **"İstek - Öneri"**. Alanlar (etiket / tür / zorunlu):

| Etiket | Tür | Zorunlu |
|---|---|---|
| Kimlik No | telefon-tipi sayı alanı (`kimlik-no`) | evet |
| Doğum Tarihi | Gün seçimi (1–31), Ay seçimi (Ocak…Aralık), Yıl ("Yıl giriniz.") | evet (formda işaretli değil, kimlikle birlikte isteniyor) |
| Ad | metin (`ad`) | evet |
| Soyad | metin (`soyad`) | evet |
| Cep Telefonu | telefon (`cep-telefonu`) | evet |
| Email | e-posta (`email`) | hayır |
| Başvuru Metni | çok satırlı metin (`bavuru-metni`) | hayır (işaretli değil) |
| Kişi Bilgilerimi Gizle | onay kutusu (`kii-bilgilerimi-gizle`) | hayır |
| (güvenlik) | resim doğrulaması: "Resimdekileri yazın" (`/captcha/api`) | evet |
| **Başvuru Oluştur** | gönder düğmesi → `POST /frontend_feedback` (ulakbel) | |

**Önemli bulgular**
- Form **TC Kimlik No ve doğum tarihi** istiyor. CLAUDE.md §5.1/§10.1 (veri minimizasyonu) bunun KESTELİM'de toplanmasına karşı. Bu yüzden
  uygulama bu alanları kendi içinde toplamaz; varsayılan olarak sitenin kendi sayfasını uygulama içi tarayıcıda açar (K-182).
- Gönderim, resim doğrulaması (CAPTCHA) ile korunuyor: uygulamadan otomatik gönderim zaten mümkün olmamalı.
- Uç nokta (`/frontend_feedback`) belediyenin sistemidir; yazılı izin olmadan çağrılmaz (`TODO(İZİN)`).

## 4. Üçüncü taraf ve boş içerik uyarıları

- **Nöbetçi Eczaneler:** sayfa içeriği `eczaneler.gen.tr` adresinden bir iframe (`iframe.php?lokasyon=1960`) ve bağlantıdan ibaret. Veri **sitenin kendisinde yok**,
  üçüncü tarafta. Bu kaynağı ayrıştırmak "sitenin dışına çıkma" ve izin sorunu doğurur → uygulama bu sayfayı **uygulama içi tarayıcıda** gösterir; kendi veri ayrıştırıcısı yazılmaz.
  (Eski API tabanlı eczane ekranı ayrı kalır; yeni gruba alınmaz.)
- **Nöbetçi Zabıta Listesi:** sayfa gövdesi boş bir görsel alanı; liste görüntü olarak yükleniyor olabilir. Metin ayrıştırılamaz → tarayıcıda açılır.
- **Telefon rehberi:** satırlar iki hücre (kurum adı + bir/çok numara, `<br>` ile ayrık); bazı satırlarda numara hücresi `<th>`, bazılarında `<td>`: ayrıştırıcı ikisini de hücre sayar. İki hücreli olmayan ya da numarasız satırlar atlanır, tahmin edilmez.
  kısmi sayılır ve atlanır/işaretlenir, tahmin edilmez.
- Muhtarlık kartlarında telefon numarası siteden olduğu gibi (sitedeki yazımıyla, boşluksuz 11 hane) gösterilir; biçim düzeltmesi yalnız çevirme bağlantısı içindir.

## 5. Görsel dil (gerçek CSS'ten)

Kaynak: `assets/css/{style,custom,index}.css`, `assets/style.css` (sayıda sıklığa göre).

| Jeton | Değer | Kanıt |
|---|---|---|
| **Ana renk (`--maincolor`, `--yazirenkleri`)** | `#1a3f6a` | `:root` değişkeni (başlıklar, kartlarda şerit/etiket) |
| Alt bilgi şeridi (`--footerserit`) | `#0c437e` (CSS'te `#1a3f6a` da var) | `body{--footerserit}` |
| Koyu lacivert (düğme/başlık) | `#10304a` | 23 kullanım; `background-color`, `color` |
| Vurgu mavi | `#189dc0` | menü/üst bilgi bağlantı üzerine gelme |
| Koyu mavi (görev notu) | `#0f3b5f` | ana sayfada 7 kullanım (satır içi) |
| Bağlantı yeşili | `#1abc9c` | `a{color}` (genel bağlantı) |
| Kırmızı vurgu (`.btn-birincil`) | `#e41d2d` | birincil düğme, çevrimiçi işlemler kutusu |
| Yeşil | `#55b250` | durum |
| Yüzey/çizgi | `#fff`, `#eee`, `#f5f5f5`, `#ddd`; metin `#333`, `#555` | |

**Yazı tipleri (web):** gövde Lato; PT Sans, Raleway, Bebas Neue (başlık/afiş), Roboto; "hero-*" sınıflarında yerel `GilroyRegular` (ttf, sitede barındırılan).
Mobilde sistem fontu korunur (K-025); yazı tipi dosyası gömülmez (lisans).

**Bileşenler:** köşeleri 15 px yuvarlak, `shadow-sm`/`shadow` gölgeli kartlar; liste kartında sol metin + sağ görsel/tarih bloğu ("Devamını Oku" + tarih);
haber kartı = üstte 370×200 görsel, tarih rozeti, başlık; müdürlük/ihale kategorisi = ok simgeli (`↪`) tam genişlik kart, üzerine gelince yukarı kayma;
SSS = akordeon; iç sayfa başlığı büyük harf + sağda geri düğmesi; solda "HIZLI MENÜ" listesi (masaüstü); mobilde hamburger menü.

## 6. Dış bağlantılar (kopyalanmaz, uygulama içi tarayıcıyla açılır)

| Bağlantı | Ne |
|---|---|
| `https://sahiplen.kestel.bel.tr/tr` | Sahiplen (hayvan sahiplendirme) |
| `https://kesteledeger.com/tr` (+ `/etkinlikler/kultur-sanat`, `/projelerimiz`) | Kestel Değer / etkinlikler |
| `https://keos.kestel.bel.tr:444/imardurumu/` | e-İmar durumu |
| `https://ulakbel.kestel.bel.tr/WebBasvuru/...` | imar ruhsat/sondaj/zemin etüt başvurusu, salon tahsis, abonman |
| `https://istihdam.kestel.bel.tr` | İstihdam |
| `https://kutuphane.kestel.bel.tr` | Kütüphane |
| `https://canli.belediye.gov.tr/vpos/debt-inquiry/...` | Borç sorgulama / ödeme |
| `https://www.eczaneler.gen.tr/nobetci-bursa-kestel` | nöbetçi eczane (üçüncü taraf) |
| `https://www.turkiye.gov.tr/...`, `cimer.gov.tr`, `ilan.gov.tr`, `icisleri.gov.tr`, … | devlet siteleri |
| `tel:02243721001`, `mailto:belediye@kestel.bel.tr`, `wa.me/902243721001` | çağrı / e-posta / WhatsApp |

Kural: yalnızca bu bilinen alan adları (izin listesi) uygulama içi tarayıcıda açılır; başka adrese yönlendirme yapılmaz (açık yönlendirme/phishing koruması).

## 7. Önerilen mobil bilgi mimarisi (alt çubuk)

1. **Ana Sayfa** — hızlı erişim ızgarası (sitedeki "Hızlı Menü"), son haberler/duyurular, İletişim Merkezi şeridi
2. **Haberler & Duyurular** (sekmeli) — haberler, duyurular, ihaleler, imar planları
3. **Hizmetler** — İstek ve Öneri, Telefon Rehberi, Nöbetçi Eczane/Zabıta, AFAD alanları, SSS, dış hizmet bağlantıları
4. **Belediyemiz** — Müdürlükler, Muhtarlıklar, Kurumsal, Kestel Hakkında
5. **İletişim** — telefon, WhatsApp, e-posta, adres, sosyal medya, "Bağımsız hemşehri uygulaması" ibaresi

## 8. Telif ve marka notları

- Haber/duyuru metni ve fotoğrafları belediyeye aittir: **uygulamaya gömülmez**; liste ve detayda her zaman "Kaynak: kestel.bel.tr" + özgün bağlantı gösterilir, görseller çalışma zamanında URL'den yüklenir.
- Logo/amblem: izin yok → yalnız marka varlıkları paketinde yer tutucu (K-183).
- Kişi adı/telefon yalnız sitede yayımlanan haliyle gösterilir; kopyalanıp kalıcı veri tabanı olarak dağıtılmaz (yalnız cihaz önbelleği).

## 9. Açık noktalar (TODO)

- `TODO(İZİN)`: uygulamanın siteyi düzenli çekmesi ve içerik kullanımı için belediyeden yazılı onay; ulakBEL uç noktasının doğrudan kullanımı.
- `TODO(VERİ)`: detay sayfalarının yapısı (haber, müdürlük, muhtarlık, ihale), "Nöbetçi Zabıta" içeriğinin biçimi, Bize Ulaşın harita/iframe.
- Site araması: `GET https://www.kestel.bel.tr/arama?keyword=<metin>`; yanıt `<li><a href><div.search-list__photo><img src alt></div><div.search-list__right><h3.title/><div.text>Bölüm</div></div></a></li>` listesi (eşleşme yoksa boş gövde). Uygulama aramayı bu uç noktaya bağlar (K-188).

## 10. Mevcut paralel işler (2026-12-21, açık PR'lar)

| PR | Dal | Kapsam | Bizimle ilişkisi |
|---|---|---|---|
| #82 | `feat/kestel-site-parsers` | kestel.bel.tr ayrıştırıcıları, **API tarafı** (TypeScript) | Aynı siteyi okur ama sunucuda; bu belge/mobil katman cihazda okur (K-184). Mükerrer değil, tamamlayıcı: sunucu ayrıştırıcısı olgunlaşırsa mobil adapter aynı sayfa türlerini ona taşıyabilir. API durdurulduğundan mobil şimdilik doğrudan okur. |
| #76 | `claude/mobile-ui-polish-logo-63a50b` | Kestel amblemi (demo) + eski ekranlarda arayüz toparlama | **Çakışma:** amblem kullanımı K-183 ile ters (yazılı izin yok). Bu dal amblemi yalnız `BrandAssets` üzerinden kullanmalı; izin gelene kadar demo. Eski ekranlar (LEGACY) için geçerli, yeni ekran grubuna dokunmaz. |
| #77, #78 | `claude/mobile-ui-scan-…`, `claude/mobile-ui-konak-layout` | Eski ekranlarda tutarsızlık taraması, kare/duyuru kartı düzen desenleri | Eski ekran grubu; `web/` altına dokunmaz. Düzen desenleri (kareler, duyuru kartı) yeni gruba sonra taşınabilir. |
| #81, `feat/ios-unsigned-ipa` | iOS derleme düzeltmesi / imzasız IPA | Platform | Bağımsız; birleşince `integration` güncellenir. |

Kural: bu dallara itilmez, zorla gönderim yok; çakışma birleşme sırasında çözülür (K-180: yeni ekran grubu `web/` paketinde ayrı).
