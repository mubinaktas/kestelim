# Veri Kaynakları

> CLAUDE.md §0.2: Production'a uydurma veri girmez. Her kaynak burada URL, izin durumu ve güncelleme
> sıklığıyla kayıtlıdır. Doğrulanmamış her şey `TODO(VERİ)` olarak işaretlidir.
>
> **Son kontrol:** 2026-12-07 (Faz 0 keşfi; sayfalar o gün okundu). "İzin" sütunu teknik erişimi
> (robots.txt) ve yazılı izni ayrı ayrı gösterir. robots.txt'nin izin vermesi **kullanım izni değildir**.

## Özet

| Alan | Birincil kaynak | Biçim | robots.txt | Yazılı izin | Durum |
|---|---|---|---|---|---|
| Nöbetçi eczane | Bursa Eczacı Odası, `beo.org.tr/nobetci-eczaneler` | HTML (yalnızca bugün) | Sayfaya izin var | ❌ Yok | 🟡 Kaynak bulundu, izin gerekli |
| Nöbetçi eczane (yedek) | e-Devlet / TİTCK "Nöbetçi Eczane Sorgulama" | Web formu | — | ❌ Yok | 🟡 Elle doğrulama için |
| Semt pazarı takvimi | Kestel Belediyesi | — | — | ❌ Yok | 🔴 `TODO(VERİ)`: sitede bulunamadı |
| Mahalle + muhtar | Kestel Belediyesi, `kestel.bel.tr/muhtarliklar` | HTML kart listesi (35 kayıt) | Tümüne izin | ❌ Yok | 🟢 Kaynak bulundu |
| Kurum telefonları | Kestel Belediyesi, `kestel.bel.tr/sayfa/telefon-rehberi` | HTML tablo | Tümüne izin | ❌ Yok | 🟢 Kaynak bulundu |
| Acil numaralar | — | — | — | — | 🔴 `TODO(VERİ)` |
| Müdürlükler / hizmetler | Kestel Belediyesi, `kestel.bel.tr/mudurlukler` | HTML | Tümüne izin | ❌ Yok | 🟡 Henüz okunmadı |
| AFAD toplanma alanları | Kestel Belediyesi, `kestel.bel.tr/sayfa/afad` | HTML | Tümüne izin | ❌ Yok | 🟡 Henüz okunmadı |
| Kütüphane randevu sistemi | — | — | — | — | 🔴 `TODO(VERİ)`: sağlayıcı bilinmiyor |
| Manzara fotoğrafları | — | — | — | — | 🔴 `TODO(VERİ)`: lisanslı fotoğraf yok |

---

## 1. Nöbetçi eczane

### 1.1 Bursa Eczacı Odası (birincil aday)
- **URL:** https://www.beo.org.tr/nobetci-eczaneler. Oda'nın resmî sitesi `beo.org.tr`; `bursaeczaciodasi.org.tr` alan adı çözümlenmiyor.
- **İçerik:** Yalnızca **bugünün** listesi, tüm ilçeler birlikte (2026-12-07'de ~34 kayıt, Kestel'den 1).
  Her kayıt: `<AD> ECZANESİ - <İLÇE>`, adres, telefon, Google Maps bağlantısı ve nöbet aralığı
  (ör. `07.12.2026 18:00 / 08.12.2026 08:30`). Bu aralık gece yarısını geçiyor; veri modeli buna göre
  tasarlandı (`pharmacy_duty_days.starts_at/ends_at`).
- **Biçim:** HTML blokları. Tablo, JSON ya da RSS değil. İlçe süzmenin URL parametresiyle mi yapıldığı doğrulanmadı.
- **robots.txt (2026-12-07):** `User-agent: *` için `/yonetim`, `/eczaci`, `/dosyalar/...` yasak, `Allow: /`. `/nobetci-eczaneler` yasak değil.
- **Telif:** Altbilgi "© 2019 Bursa Eczacı Odası Tüm hakları saklıdır."
- **İzin durumu:** ❌ **Yazılı izin yok.** CLAUDE.md §6.5'e göre önce API/veri paylaşımı istenir. Yoksa
  (belediye adına) yazılı kullanım izni alınır. İzin gelene kadar scraper **yalnızca dev/staging**'de çalışır.
- **Planlanan erişim (izinle):** Günde 2–4 kez, tanımlayıcı User-Agent, önbellek, `source_hash` ile değişiklik
  tespiti, Zod şema doğrulaması. Şema bozulursa eski veri korunur ve alarm üretilir.
- **İletişim (izin talebi için):** eczaciodasi@beo.org.tr (sitedeki adres).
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

## 5. Acil numaralar
- 🔴 `TODO(VERİ)`: Belediye telefon rehberinde 112/110/155/177 vb. yok. CLAUDE.md §6.7'deki liste
  (112, 110, 155, 177, 185 BUSKİ…) **Bursa için resmî kaynaktan tek tek doğrulanacak** (112 Acil Çağrı
  Merkezi'nin Bursa'daki numara birleştirme durumu dahil). Doğrulanana kadar uygulamada gösterilmez.

## 6. Diğer
- **Belediye müdürlükleri:** https://www.kestel.bel.tr/mudurlukler. Okunmadı, Faz 0 devamında envanter çıkarılacak (KARARLAR K-017).
- **Nöbetçi zabıta:** https://www.kestel.bel.tr/sayfa/nobetci-zabita-listesi (okunmadı).
- **AFAD toplanma alanları:** https://www.kestel.bel.tr/sayfa/afad (okunmadı; §17 afet modu için).
- **Belediye KVKK belgeleri:** https://www.kestel.bel.tr/sayfa/kvkk. Kamera kaydı politikası, CCTV aydınlatma metni ve başvuru formu (.docx). Uygulama aydınlatma metni bunlardan bağımsız hazırlanacak.
- **Kullanım şartları:** kestel.bel.tr'de telif/kullanım şartları sayfası bulunamadı. Sitede robots.txt `Allow: /`. Yine de veri kullanımı için belediyenin yazılı onayı alınacak.
- **Kütüphane:** `TODO(VERİ)`: mevcut randevu sisteminin sağlayıcısı, API'si ve hizmetleri bilinmiyor (CLAUDE.md §6.3.1).
- **Fotoğraflar:** `TODO(VERİ)`: lisanslı manzara fotoğrafı yok. Uygulamada şimdilik görselsiz yer tutucu var.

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
