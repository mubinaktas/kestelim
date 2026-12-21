# Veri Kaynakları

> CLAUDE.md §0.2: Production'a uydurma veri girmez. Her kaynak burada URL, izin durumu ve güncelleme
> sıklığıyla kayıtlıdır. Doğrulanmamış her şey `TODO(VERİ)` olarak işaretlidir.
>
> **Son kontrol:** 2026-12-07 (Faz 0 keşfi; sayfalar o gün okundu, ikinci tur: müdürlükler, acil numaralar, AFAD, kütüphane). "İzin" sütunu teknik erişimi
> (robots.txt) ve yazılı izni ayrı ayrı gösterir. robots.txt'nin izin vermesi **kullanım izni değildir**.

## Özet

| Alan | Birincil kaynak | Biçim | robots.txt | Yazılı izin | Durum |
|---|---|---|---|---|---|
| Nöbetçi eczane | Bursa Eczacı Odası, `beo.org.tr/nobetci-eczaneler` | HTML (yalnızca bugün) | Sayfaya izin var | ❌ Yok | 🟡 Kaynak bulundu, izin gerekli |
| Nöbetçi eczane (yedek) | e-Devlet / TİTCK "Nöbetçi Eczane Sorgulama" | Web formu | — | ❌ Yok | 🟡 Elle doğrulama için |
| Semt pazarı takvimi | Kestel Belediyesi | — | — | ❌ Yok | 🔴 `TODO(VERİ)`: sitede bulunamadı |
| Mahalle + muhtar | Kestel Belediyesi, `kestel.bel.tr/muhtarliklar` | HTML kart listesi (35 kayıt) | Tümüne izin | ❌ Yok | 🟢 Kaynak bulundu |
| Kurum telefonları | Kestel Belediyesi, `kestel.bel.tr/sayfa/telefon-rehberi` | HTML tablo | Tümüne izin | ❌ Yok | 🟢 Kaynak bulundu |
| Acil numaralar | AFAD Bursa (112), BUSKİ, UEDAŞ resmî siteleri | HTML | — | Gerekmez (kamu bilgisi) | 🟢 112 / 185 / 186 doğrulandı; doğalgaz `TODO(VERİ)` |
| Müdürlükler / hizmetler | Kestel Belediyesi, `kestel.bel.tr/mudurlukler` + başvuru kılavuzları | HTML | Tümüne izin | ❌ Yok | 🟡 Okundu (23 müdürlük, 3 kılavuz): docs/BIRIM-ENVANTERI.md; teyit bekliyor |
| AFAD toplanma alanları | Kestel Belediyesi, `kestel.bel.tr/sayfa/afad` | HTML tablo (18 kayıt, koordinatlı) | Tümüne izin | ❌ Yok | 🟡 Okundu, tarihsiz; AFAD ile teyit gerekli |
| Nöbetçi zabıta | Kestel Belediyesi, `kestel.bel.tr/sayfa/nobetci-zabita-listesi` | — | Tümüne izin | — | 🔴 Sayfa boş (2026-12-07) |
| Kütüphane (katalog/ödünç) | Koha 22.11, `webportal.kestel.bel.tr` | Koha OPAC + REST API (açılması gerekir) | — | ❌ Yok | 🟡 Sistem belirlendi, API erişimi belediyeden istenecek |
| Kütüphane (masa rezervasyonu) | `kutuphane.kestel.bel.tr/rezervasyon` | Web uygulaması | — | ❌ Yok | 🟡 Sistem bulundu, sağlayıcı/API bilinmiyor |
| Manzara fotoğrafları | — | — | — | — | 🔴 `TODO(VERİ)`: lisanslı fotoğraf yok |

---

## 1. Nöbetçi eczane

### 1.1 Bursa Eczacı Odası (birincil aday)
- **URL:** https://www.beo.org.tr/nobetci-eczaneler. Oda'nın resmî sitesi `beo.org.tr`; `bursaeczaciodasi.org.tr` alan adı çözümlenmiyor.
- **İçerik:** Yalnızca **bugünün** listesi, tüm ilçeler birlikte (2026-12-07'de ~34 kayıt, Kestel'den 1).
  Her kayıt: `<AD> ECZANESİ - <İLÇE>`, adres, telefon, Google Maps bağlantısı ve nöbet aralığı
  (ör. `07.12.2026 18:00 / 08.12.2026 08:30`). Bu aralık gece yarısını geçiyor; veri modeli buna göre
  tasarlandı (`pharmacy_duty_days.starts_at/ends_at`).
- **Biçim:** HTML blokları. Tablo, JSON ya da RSS değil. Sayfada tarih (`tarih1`, 2027-01-01'e kadar) ve ilçe (`ilce`, Kestel = `1285`)
  seçilen bir POST formu var; ileri tarihli liste bununla alınabilir görünüyor ama **denenmedi** (izin gelmeden istek sayısı artırılmıyor).
  Alt bölgeler `İLÇE - BÖLGE` biçiminde yazılıyor (ör. `MUDANYA - GÜZELYALI`); ayrıştırıcı `KESTEL - …` kayıtlarını da Kestel sayar.
- **Ayrıştırıcı denemesi (2026-12-08):** Sayfanın tek bir kopyasıyla 31 kaydın 31'i hatasız okundu, Kestel'den 1 kayıt (18:00 → ertesi gün 08:30).
  Depodaki test sayfası (`apps/api/src/pharmacy/testing/fixtures/`) yalnızca yapıyı taklit eder; içindeki bütün veriler `[ÖRNEK]`.
- **robots.txt (2026-12-07):** `User-agent: *` için `/yonetim`, `/eczaci`, `/dosyalar/...` yasak, `Allow: /`. `/nobetci-eczaneler` yasak değil.
- **Telif:** Altbilgi "© 2019 Bursa Eczacı Odası Tüm hakları saklıdır."
- **İzin durumu:** ❌ **Yazılı izin yok.** CLAUDE.md §6.5'e göre önce API/veri paylaşımı istenir. Yoksa
  (belediye adına) yazılı kullanım izni alınır. İzin gelene kadar scraper **yalnızca dev/staging**'de çalışır.
- **Planlanan erişim (izinle):** Günde 2–4 kez, tanımlayıcı User-Agent, önbellek, `source_hash` ile değişiklik
  tespiti, Zod şema doğrulaması. Şema bozulursa eski veri korunur ve alarm üretilir.
- **İletişim (izin talebi için):** eczaciodasi@beo.org.tr (sitedeki adres). İzin talebi yazısının taslağı:
  docs/izin/ECZACI-ODASI-IZIN-TALEBI.md (henüz gönderilmedi).
- `TODO(VERİ)`: Oda'dan yarınki/haftalık liste ya da makine-okur bir format (API/CSV) istenmeli. Şu an yalnızca "bugün" yayımlanıyor.

### 1.2 e-Devlet / TİTCK "Nöbetçi Eczane Sorgulama" (yedek, elle doğrulama)
- **URL:** https://www.turkiye.gov.tr/saglik-titck-nobetci-eczane-sorgulama
- İl/ilçe seçimi ve "bugün / yarın nöbetçi olanlar" seçeneği var. Sonuçların giriş gerektirip gerektirmediği doğrulanmadı.
- **Otomatik çekim yapılmaz** (kamu altyapısı, izin yok). Personelin manuel düzeltme yaparken kaynak olarak kullanması için not edildi.

### 1.3 Kestel Belediyesi sayfası
- https://www.kestel.bel.tr/sayfa/nobetci-eczaneler kendi verisini yayımlamıyor. Üçüncü taraf bir siteye
  (`eczaneler.gen.tr`) yönlendiren bir afiş var. **Resmî kaynak sayılmaz, kullanılmaz.**

### 1.4 Kullanılmayacak kaynaklar
Gazete siteleri ve toplayıcılar (habertürk, sabah, posta, türkgün vb. "nöbetçi eczaneler" sayfaları)
resmî değildir ve kaynağı belirsizdir. Bu sitelerden veri alınmaz.

---

## 2. Semt pazarı takvimi
- 🔴 `TODO(VERİ)`: kestel.bel.tr'nin okunan sayfalarında (ana sayfa menüleri, telefon rehberi, muhtarlıklar)
  pazar günü/yeri listesi **bulunamadı**. Site içi arama yapılmadı.
- Haberlerde geçen yerler: Esentepe TOKİ Kapalı Pazar Yeri, Yeni Mahalle Toplu Konutlar Kapalı Pazar Yeri,
  "Çarşamba pazarı" alanı. Bunlar takvim değildir; **uygulamaya girilmez**.
- **Plan (CLAUDE.md §6.6):** Takvim belediyeden (Zabıta / ilgili müdürlük) **yazılı** alınır. Paneldeki
  `CONTENT_EDITOR` takvimin tek sahibidir. Scraping'e bağımlı olunmaz.

## 3. Mahalleler ve muhtarlar
- **URL:** https://www.kestel.bel.tr/muhtarliklar. Mahalle başına bir kart (muhtar adı, mahalle, telefon) ve
  `/muhtarliklar/<slug>/<id>` detay sayfası. 2026-12-07'de **35 kayıt** vardı (ilçe 35 mahalle). Güncelleme tarihi yok.
- Aynı bilgiler https://www.kestel.bel.tr/sayfa/telefon-rehberi tablosunda da var.
- **Not:** Muhtar adı/telefonu kişisel veri sayılabilir; kamuya açık yayımlanmış olsa da uygulamaya
  aktarılırken kaynak + tarih (`neighborhoods.source`, `source_checked_at`) kaydedilir ve belediye ile teyit edilir.
- `TODO(VERİ)`: Faz 1'de belediye ile teyitli içe aktarma. Mahalle sınırları/merkez koordinatları için kaynak (belediye/BBB CBS) bulunmalı.

## 4. Kurum telefonları ve belediye iletişim
- https://www.kestel.bel.tr/sayfa/telefon-rehberi: "Kurum Adı | Telefon" tablosunda 11 kurum var (Valilik,
  Büyükşehir, Kaymakamlık, İl/İlçe Emniyet, İlçe MEM, Halk Eğitim, İlçe Sağlık, Müftülük, BUSKİ, BUSMEK) ve
  35 muhtar satırı. Tarih yok.
- Belediye iletişim bilgileri sitenin altbilgisinde yer alıyor (çağrı merkezi, adres, e-posta). Uygulamaya
  girilmeden önce `/iletisim` sayfasından ve belediyeyle teyit edilecek.

## 5. Acil ve önemli numaralar (son kontrol 2026-12-07)
- **112 (tek numara):** AFAD Bursa İl Müdürlüğü'nün 08.10.2026 tarihli sayfası
  (https://bursa.afad.gov.tr/acil-durumda-tek-numara-112-merkezicerik): sağlık, itfaiye, polis, jandarma, orman,
  AFAD ve sahil güvenliğe **112'den** ulaşılır. Konuşulamayan durumlar için "Web İhbar" ve "SMS 112";
  İngilizce/Almanca/Rusça/Arapça tercüman ve işaret dili desteği ("Engelsiz 112") var. Bursa Valiliği'nin
  sayfası da 155, 156, 110, 122, 177, 158'in 112'de birleştirildiğini yazıyor (bursa.gov.tr, arama sonucu üzerinden görüldü).
  → **Karar K-024:** Uygulama acil durum için yalnızca 112'yi gösterir; eski numaraları ayrı ayrı listelemez.
- **BUSKİ su/kanalizasyon arıza: Alo 185.** buski.gov.tr ana sayfasında (2026-12-07).
- **UEDAŞ elektrik: 186.** uedas.com.tr ana sayfasında "186" numarası ve "Talep veya Arıza Bildirimi" (2026-12-07).
- **Doğalgaz (Bursagaz):** 🔴 `TODO(VERİ)`: bursagaz.com 2026-12-07'de TLS sertifika hatası verdi, okunamadı.
- **Kestel Belediyesi iletişim merkezi ve WhatsApp hattı:** sitenin altbilgisinde aynı numara yayımlanıyor.
  Cenaze işlemleri sayfasında mesai içi ve mesai dışı için **iki ayrı** numara var. Uygulamaya girmeden önce belediyeyle teyit edilir.
- **Kurum telefonları** (Valilik, Kaymakamlık, Emniyet, İlçe Sağlık vb.): §4'teki telefon rehberi tablosu.
- **Hastane / ASM:** 🔴 `TODO(VERİ)`: İl Sağlık Müdürlüğü kaynağından alınacak.
- Numaralar uygulamada `emergency_contacts` tablosunda kaynak URL'si ve son kontrol tarihiyle tutulur (Faz 1).

## 6. Diğer
- **Belediye müdürlükleri ve başvuru kılavuzları:** okundu, envanter: docs/BIRIM-ENVANTERI.md (KARARLAR K-017).
- **Nöbetçi zabıta:** https://www.kestel.bel.tr/sayfa/nobetci-zabita-listesi. 2026-12-07'de sayfanın içerik alanı **boş**. `TODO(VERİ)`: belediyeden.
- **AFAD toplanma alanları:** §7.
- **Belediye KVKK belgeleri:** https://www.kestel.bel.tr/sayfa/kvkk. Kamera kaydı politikası, CCTV aydınlatma metni ve başvuru formu (.docx). Uygulama aydınlatma metni bunlardan bağımsız hazırlanacak.
- **Kullanım şartları:** kestel.bel.tr'de telif/kullanım şartları sayfası bulunamadı. Sitede robots.txt `Allow: /`. Yine de veri kullanımı için belediyenin yazılı onayı alınacak.
- **Kütüphane:** §6.1.
- **Fotoğraflar:** `TODO(VERİ)`: lisanslı manzara fotoğrafı yok. Uygulamada şimdilik görselsiz yer tutucu var.

### 6.1 Kütüphane (Kestel Millet Kütüphanesi; KARARLAR K-023)
- **Katalog ve ödünç: Koha 22.11** (açık kaynak kütüphane otomasyonu; sayfadaki `generator` etiketi "Koha 22.1103000").
  OPAC: https://webportal.kestel.bel.tr (aynı sistem `kutuphane.kestel.bel.tr/cgi-bin/koha/` altında da açılıyor).
  Ana sayfa duyurusu: ödünç/iade 11.07.2024'ten beri var, kitap ayırtma (hold) sistemden yapılıyor.
  Koha'nın belgelenmiş bir REST API'si var (`/api/v1`, OAuth2 istemci kimliği). **Belediyenin açması ve bize kimlik vermesi gerekir.** Kazıma yapılmaz.
- **Masa rezervasyonu:** https://kutuphane.kestel.bel.tr/rezervasyon. Koha'dan ayrı bir web uygulaması: "bugün/yarın" rezervasyon,
  üye ol/giriş, "toplam ziyaretçi" ve "anlık doluluk" göstergesi, birden çok kütüphane seçimi ("Kütüphanelerimiz").
  Sayfada `googlebot=noindex`. Sağlayıcı ve API: `TODO(VERİ)`, belediyeden sorulacak.
- **Kurallar** (Koha'daki "Kütüphane Kuralları" sayfası, `opac-page.pl?page_id=23`, 2026-12-07; §6.3.1 kural motorunun gerçek girdisi):
  - Her gün 08:00–00:00 açık. 08:00–09:00 temizlik (fiilen 09:00'da açılıyor; OPAC "Açılış 09:00" diyor).
  - İnternet rezervasyonu zorunlu. **Karekod rezervasyon saatinden 5 dk önce ile 15 dk sonrası arasında** geçerli.
  - **12 yaş ve üstü** hizmet alır; **12–14 yaş yalnızca alt okuma salonu** için randevu alabilir.
  - Masadan 15 dakikadan uzun ayrılan kullanıcının masası boşaltılıp başkasına verilebilir.
  - Kural ihlalleri sistemde **ceza puanı** olarak tanımlanıyor (puan tablosu sayfada yok, `TODO(VERİ)`).
  - Başkası adına randevu kullanmak yasak (günlük hak kişiye özel; günlük süre/hak sayısı sayfada yok, `TODO(VERİ)`).
  - Ödünç 15 gün, 15 gün uzatılabilir; iadeye 2 gün kala hatırlatma; gecikmede kademeli uyarı, sonunda 6 ay ödünç kısıtı.

## 7. AFAD acil toplanma alanları (anlık görüntü)
- **Kaynak:** https://www.kestel.bel.tr/sayfa/afad, "Bursa İli Kestel İlçesi Toplanma Alanları" tablosu, okuma 2026-12-07. Tabloda tarih yok.
- Sitede koordinatlar `40.193.357` biçiminde yazılmış; aşağıda ondalık dereceye çevrildi (`40.193357`). Altyapı sütunları: elektrik, yol, WC/kanalizasyon, su.
- **Kullanım:** Afet modu (CLAUDE.md §17) Faz 4. Yayından önce AFAD'ın e-Devlet "Toplanma Alanı Sorgulama" hizmeti ve belediyeyle
  karşılaştırılır. Liste yalnızca 7 mahalleyi kapsıyor (ilçede 35 mahalle var), bu yüzden eksik olabilir.

| # | Alan | Mahalle | Enlem | Boylam | Eksik altyapı |
|---|---|---|---|---|---|
| 1 | Şehitler Parkı | Ahmet Vefik Paşa | 40.193357 | 29.208584 | — |
| 2 | Aile Parkı | Ahmet Vefik Paşa | 40.197485 | 29.210327 | — |
| 3 | Kent Meydanı | Ahmet Vefik Paşa | 40.200433 | 29.212519 | — |
| 4 | Barakfakih Ek Hizmet Binası ve Meydanı | Barakfakih | 40.235477 | 29.275513 | — |
| 5 | Şehit Polis İsmail Özbek İ.Ö.O. | Esentepe | 40.201777 | 29.224540 | — |
| 6 | Kale Parkı | Kale | 40.201675 | 29.214940 | — |
| 7 | Bursaray Kestel İstasyonu (Kestel Terminali) | Kale | 40.202305 | 29.208218 | — |
| 8 | Erik Parkı (Barış Parkı) | Kale | 40.203375 | 29.212456 | WC/kanalizasyon yok |
| 9 | Uğur Mumcu Parkı | Kale | 40.202443 | 29.219091 | WC/kanalizasyon yok |
| 10 | Serme İ.Ö.O. | Serme | 40.224896 | 29.261178 | — |
| 11 | Mandıras Spor Tesisleri | Vani Mehmet | 40.198341 | 29.222010 | — |
| 12 | Huzur Parkı | Vani Mehmet | 40.191819 | 29.222084 | — |
| 13 | Tonga Parkı | Vani Mehmet | 40.197060 | 29.217423 | WC/kanalizasyon yok |
| 14 | Piri Reis Parkı | Yeni Mahalle | 40.187226 | 29.210767 | — |
| 15 | Pazar ve Otopark Alanı | Yeni Mahalle | 40.189879 | 29.212788 | — |
| 16 | Yeni Mahalle İlkokulu | Yeni Mahalle | 40.191669 | 29.210948 | — |
| 17 | Botanik Park | Yeni Mahalle | 40.188214 | 29.214469 | — |
| 18 | Yeni Mahalle Park Alanı | Yeni Mahalle | 40.191660 | 29.205293 | — |

## Kaynak ekleme şablonu
```
### <Alan>
- URL:
- Sahibi / iletişim:
- Biçim ve güncelleme sıklığı:
- robots.txt / kullanım şartları (tarih):
- Yazılı izin: kim, ne zaman, belge yeri
- Son doğrulama: YYYY-AA-GG, kim
```

## Faz 1 içe aktarma: müdürlükler ve mahalleler (2026-12-21)
- **Komut:** `npm run seed:kestel -w apps/api` (yinelenebilir; ada göre `upsert`). Veri `apps/api/data/` altında.
- **Müdürlükler (23):** https://www.kestel.bel.tr/mudurlukler. Yalnızca ad alınır; adres/telefon/çalışma saati sayfada olmadığı için boş
  bırakıldı (`TODO(VERİ)`: belediyeden).
- **Mahalleler + muhtar (35):** https://www.kestel.bel.tr/sayfa/telefon-rehberi tablosu (ad, cep telefonu). Belediye bu bilgiyi
  vatandaşlara yayımlıyor; kayıtlarda `source` ve `source_checked_at` dolu. Not: telefon rehberi tablosunda 35 muhtar var.
- **Belediye iletişim (altbilgi):** Çağrı merkezi ve WhatsApp 0224 372 10 01, e-posta belediye@kestel.bel.tr,
  Kale Mah. Cuma Cad. No:1 Kestel/Bursa, faks 0224 372 81 82.
- **Nöbetçi eczane:** belediye sayfası 3. taraf (`eczaneler.gen.tr`) bileşeni gömüyor, kendi verisi yok (§1.3 ile uyumlu).
- **robots.txt (2026-12-21):** `User-agent: * Allow: /`.

## Faz 1 içe aktarma: duyurular (2026-12-21)

- Komut: `npm run seed:announcements -w apps/api` (başlığa göre tekrar çalıştırılabilir; veri `apps/api/data/kestel-announcements.json`).
- Kaynak: kestel.bel.tr haberleri ve ana sayfa duyurusu. Metinler kısa ve kendi cümlelerimizle yazıldı; her duyurunun sonunda kaynak satırı var. Haber metni kopyalanmadı (telif).
  - Kış Spor Okulları (19 Ekim 2026 haberi), Dahi Çocuk Akademisi (21 Ekim 2026 haberi), Abonman desteği başvurusu 2026-2027 (ana sayfa duyurusu; koşullar ve son tarih belediye sitesinde yok → `TODO(VERİ)`).
- Instagram: giriş duvarı nedeniyle okunmadı; belediyeden izinli içerik akışı gelene kadar kullanılmaz.
- Geçmişte kalan etkinlikler (ör. 18–21 Kasım çocuk tatil şenliği) eklenmedi; etkinlik duyurusu için yayın bitiş tarihi panelden girilmeli.
