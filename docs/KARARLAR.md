# Kararlar Günlüğü

> CLAUDE.md §0.4: Emin olunmayan iş kararlarında varsayım yapılır, buraya yazılır ve ilerlenir.
> **Durum:** ✅ Kesin · 🟡 Varsayım (teyit bekliyor) · 🔴 Açık (karar verilmedi)

| ID | Tarih | Konu | Durum |
|---|---|---|---|
| K-001 | 2026-12-07 | Monorepo: npm workspaces | ✅ |
| K-002 | 2026-12-07 | Backend sürümleri: NestJS 11, Prisma 7, TypeScript 5.9 | ✅ |
| K-003 | 2026-12-07 | CI dosyaları `.github/workflows/` altında | ✅ |
| K-004 | 2026-12-07 | Coğrafi veri: şimdilik lat/lng, PostGIS ilk mekânsal sorguyla | ✅ |
| K-005 | 2026-12-07 | OTP saklama: HMAC-SHA256 + gizli pepper | ✅ |
| K-006 | 2026-12-07 | OTP hız limiti: geçici olarak veritabanı sayımı | 🟡 |
| K-007 | 2026-12-07 | Yenileme jetonu: opak, döndürmeli, aile bazlı iptal | ✅ |
| K-008 | 2026-12-07 | Giriş yalnızca Türkiye cep numarası (+905…) | 🟡 |
| K-009 | 2026-12-07 | Hosting sağlayıcısı | 🔴 |
| K-010 | 2026-12-07 | Token saklama: Android Keystore AES-GCM, iOS Keychain | ✅ |
| K-011 | 2026-12-07 | Mobil: applicationId/bundle id, Gradle wrapper, sürüm sabitleri | 🟡 |
| K-012 | 2026-12-07 | Renk paleti: doğa paleti, belediye logosu yok | 🟡 |
| K-013 | 2026-12-07 | SMS sağlayıcısı ve maliyet | 🔴 |
| K-014 | 2026-12-07 | 18 yaş altı kullanıcılar | 🟡 |
| K-015 | 2026-12-07 | Sağlık uçları `/api/v1` öneki dışında | ✅ |
| K-016 | 2026-12-07 | Test katmanları: in-memory e2e şimdi, Testcontainers Faz 1 | ✅ |
| K-017 | 2026-12-07 | Randevu verilecek birimler (envanter taslağı) | 🟡 |
| K-018 | 2026-12-07 | Nöbetçi eczane kaynağı ve izin yolu | 🟡 |
| K-019 | 2026-12-07 | Nesne depolama (MinIO) | 🟡 |
| K-020 | 2026-12-07 | Personel girişi vatandaş OTP'sinden ayrı | ✅ |
| K-021 | 2026-12-07 | iOS kapsamda: Kotlin Multiplatform + Compose Multiplatform, iOS CI'da derlenir | ✅ |
| K-022 | 2026-12-07 | App Store yayın hesabı ve iOS'u cihazda deneme (Mac) | 🔴 |
| K-023 | 2026-12-07 | Kütüphane: Koha'ya API ile bağlan, masa rezervasyonu için sağlayıcıyı sor | 🟡 |
| K-024 | 2026-12-07 | Acil durumda yalnızca 112 gösterilir | ✅ |
| K-025 | 2026-12-07 | Tasarım sistemi: sistem fontu, sabit palet, durum tonları, kontrast testi | 🟡 |
| K-026 | 2026-12-07 | Yetkilendirme: rota bazlı `CitizenAuth`/`StaffAuth`, rol DB'den her istekte, birim kapsamı `staff_members` | ✅ |
| K-027 | 2026-12-07 | Gerçek PostgreSQL testleri: suite başına geçici veritabanı (`TEST_DATABASE_URL`), Testcontainers yerine | ✅ |
| K-028 | 2026-12-07 | Hesap silme: numara hemen serbest, 30 gün sonra anonimleştirme; saklama işi uygulama içi + DB kilidi | 🟡 |
| K-029 | 2026-12-07 | Bildirim tercihleri: bilgilendirme konuları varsayılan KAPALI, hizmet bildirimleri AÇIK, acil her zaman | 🟡 |
| K-030 | 2026-12-07 | Panel girişi: argon2id, zorunlu TOTP (RFC 6238, şifreli sır), 10 kurtarma kodu, 5 hatada 15 dk kilit | ✅ |
| K-031 | 2026-12-07 | Randevu: korumalı tek UPDATE ile kapasite, kullanıcı başına advisory lock, Idempotency-Key zorunlu; varsayılan kurallar | 🟡 |
| K-032 | 2026-12-07 | Push: `PushSender` soyutlaması (şimdilik log), FCM Firebase projesi açılınca; telefonla randevuda minimal hesap | 🟡 |
| K-033 | 2026-12-07 | Kütüphane: kaynak başına zaman aralığı rezervasyonu, PostgreSQL exclusion constraint, kurallar tabloda | 🟡 |
| K-050 | 2026-12-08 | Eczane verisinde elle düzeltme: kaynak verisi kaynağındır, personel nöbeti devralır | ✅ |
| K-051 | 2026-12-08 | Yerel bilgi uçları: pazar takvimi kuralları, duyuru sırası ve mahalle süzmesi | 🟡 |
| K-052 | 2026-12-08 | Ana sayfa özeti tek istekte; bölüm bozulursa diğerleri gelir; en yakın eczane telefonda sıralanır | ✅ |
| K-053 | 2026-12-08 | Yerel bilgi depoları gerçek PostgreSQL'de test edilir; duyuru hedefi boş dizi varsayılanlı | ✅ |
| K-060 | 2026-12-08 | Mobil çevrimdışı önbellek: herkese açık listeler için JSON (Room Faz 2-3'te) | 🟡 |
| K-061 | 2026-12-08 | Mobil saat dilimi: kotlinx-datetime + Android desugaring | ✅ |
| K-062 | 2026-12-08 | Hata ekranında "Telefonla ulaşın" → doğrulanmış numaralar listesi | 🟡 |
| K-063 | 2026-12-08 | Mobil oturum: tek seferde yenileme, "Tüm cihazlardan çıkış" için API ucu eksik | 🟡 |
| K-064 | 2026-12-08 | Şikayet offline kuyruğu: güvenli depoda, aynı Idempotency-Key ile yeniden gönderim | 🟡 |
| K-070 | 2026-12-08 | Panel oturumu: jetonlar yalnızca panel sunucusunda (httpOnly çerez + `/bff/*`), CSRF, tek seferde yenileme | ✅ |
| K-071 | 2026-12-08 | Panel iskeleti: rol bazlı menü API rol listeleriyle aynı, `/bff/api` yalnızca `/admin/*` (oturum uçları hariç) | ✅ |
| K-072 | 2026-12-08 | Panel personel/rol yönetimi ve denetim kaydı ekranı: API rol tavanını formda uygula, gizli bilgiyi bir kez göster | ✅ |
| K-073 | 2026-12-08 | Panel nöbetçi eczane düzeltme ekranı: gün bazlı nöbet listesi, saatler Türkiye saatiyle, kaynak kayıtları salt okunur | ✅ |
| K-074 | 2026-12-08 | Panel randevu masası: günlük liste, okuyucuyla/kodla check-in, gelmedi, birim iptali, telefonla randevu (Idempotency-Key) | ✅ |
| K-075 | 2026-12-11 | Panel randevu ayarları: birim (yönetici), hizmet + kurallar, haftalık plan editörü, saatleri aç, onaylı kapanış | ✅ |
| K-076 | 2026-12-11 | Panel şikayet gelen kutusu ve kayıt ekranı: süzgeç adreste, SLA metinle, durum/yanıt/iç not/atama, müdüre moderasyon/öncelik/birleştirme | ✅ |
| K-077 | 2026-12-17 | Panel şikayet araçları: vatandaş adına kayıt (Idempotency-Key), personel fotoğrafı, rapor + CSV, yanıt şablonu yönetimi | ✅ |
| K-078 | 2026-12-17 | Panel kütüphane görevlisi: günün listesi + kapıda karekod/kod girişi, toplu masa ekleme, pasife alma, kurallar + sınav dönemleri | ✅ |

---

### K-001 — Monorepo: npm workspaces ✅
pnpm/turbo yerine Node ile gelen npm workspaces seçildi. Ek araç kurulumu yok, tek `package-lock.json`.
Mobil uygulama (`apps/mobile`) Gradle ile ayrı derlenir. Derleme süreleri sorun olursa Turborepo eklenebilir.

### K-002 — Backend sürümleri ✅
- **NestJS 11** (12.x yayımlanmış durumda). 11 bilinen ve kararlı API'ye sahip. 12'ye geçiş Faz 1 sonunda, değişiklik notları incelenerek yapılacak.
- **Prisma 7** + `@prisma/adapter-pg` (sürücü adaptörü). `url`, `prisma.config.ts`'te. İstemci `src/generated/prisma`'ya üretilir ve repoya girmez.
- **TypeScript 5.9** sabit. TS 7 (yerel derleyici) NestJS'in `emitDecoratorMetadata` ihtiyacıyla doğrulanana kadar beklenir.
- **Node 24 LTS** (CI), yerelde 24+.
- Dependabot NestJS 12 ve TypeScript 7 ana sürümlerini önermez (`.github/dependabot.yml` ignore). Geçiş bilinçli yapılır. Mobil Gradle güncellemeleri tek grup PR'da gelir (K-021).
- Çalışma zamanı Node 24 (`.nvmrc`, `engines`). `@types/node` ana sürümü çalışma zamanıyla aynı tutulur; Dependabot daha yeni ana sürümü önermez (PR #30 kapatıldı).
  Node 26'ya geçiş ayrı bir karar olur (hosting sağlayıcısının desteğiyle birlikte, K-009).
- npm 11, paketlerin kurulum betiklerini onaysız çalıştırmıyor (`prisma`, `@prisma/engines`, `@parcel/watcher`, `@scarf/scarf`). Derleme ve testler bunlarsız çalışıyor. Bilinçli olarak onaylanmadı.

### K-003 — CI konumu ✅
GitHub Actions yalnızca `.github/workflows/` okur. Brief'teki `infra/ci/` yardımcı betikler ve açıklama için kullanılır.

### K-004 — Coğrafi veri ✅
Faz 1 tabloları `lat/lng` (double) tutar. PostGIS ilk mekânsal sorguyla gelir: Faz 3'te yinelenen şikayet
tespiti (yakınlık). Kurulumda eklenti ayrı bir şemaya (`extensions`) alınır. PostGIS'in `public` şemasına
koyduğu `spatial_ref_sys` tablosu Prisma'nın sapma (drift) kontrolünü bozuyor. Bu yüzden dev/CI şimdilik düz `postgres:16` kullanır.

### K-005 — OTP saklama ✅
6 haneli kodun yalnızca 10⁶ olasılığı var. Düz SHA-256 veritabanı sızarsa saniyeler içinde kırılır.
Bu yüzden `HMAC-SHA256(OTP_PEPPER, telefon:kod)` kullanılır. Pepper yalnızca ortam değişkeninde/secret manager'dadır.
Deneme sayacı karşılaştırmadan **önce** tek bir koşullu `UPDATE` ile artırılır. Böylece paralel tahminler 5 sınırını aşamaz (test edildi).

### K-006 — OTP hız limiti 🟡
Numara başına 5/saat ve IP başına 20/saat sınırı şimdilik `otp_requests` tablosundan sayılıyor. Yoğun eşzamanlılıkta
birkaç istek fazla geçebilir. **Faz 1:** Redis'te atomik sayaç (kayan pencere) + Play Integrity risk skoru.
IP başına 20 değeri CGNAT (mobil operatörler aynı IP'yi paylaşır) nedeniyle sahada ayarlanacak.

### K-007 — Yenileme jetonu ✅
256-bit opak jeton, SHA-256 özetiyle saklanır, her kullanımda döndürülür. Döndürülmüş bir jeton tekrar gelirse
çalınma kabul edilir ve tüm aile iptal edilir. **İstemci kuralı:** yenileme aynı anda tek istekle yapılır (docs/API.md).
Erişim jetonu HS256 JWT, 15 dk. Panel ve vatandaş için ayrı anahtar/issuer Faz 1'de değerlendirilecek.

### K-008 — Yalnızca TR cep numarası 🟡
SMS maliyeti ve kötüye kullanım riski nedeniyle v1'de yalnızca `+905XXXXXXXXX` kabul edilir. Yabancı numaralı
sakinler için (ör. yabancı uyruklu yurttaşlar) ihtiyaç belediyeyle teyit edilecek.

### K-009 — Hosting 🔴
Gereksinim: **Türkiye'de veri merkezi** (KVKK, kamu algısı), yönetilen PostgreSQL veya yedekli VM,
S3 uyumlu depolama, Türkiye'de CDN noktası. Adaylar teklif/SLA karşılaştırmasıyla belirlenecek
(ör. Türk Telekom ve Turkcell bulut hizmetleri, yerli veri merkezleri). Bütçe kullanıcıdan/belediyeden bekleniyor.
Bu karar verilene kadar mobil uygulamanın `staging/release` adresleri (Android derleme türleri, iOS `ContentView.swift`) `*.invalid` yer tutucusudur.

### K-010 — Token saklama ✅
Ortak kod yalnızca `KeyValueStore` arayüzünü görür (`SecureTokenStore`, `commonMain`).
- **Android:** `EncryptedSharedPreferences` (androidx.security-crypto) kullanımdan kaldırıldı. Yerine Android Keystore'da
  dışa aktarılamayan AES-256-GCM anahtarı + SharedPreferences kullanılır. Anahtar geçersizleşirse jeton okunamaz ve
  kullanıcı yeniden giriş yapar. `allowBackup=false` ve yedekleme kuralları her şeyi dışlar.
- **iOS:** Keychain, `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` (iCloud Anahtar Zinciri'ne ve başka cihaza geçmez).
  Keychain öğeleri uygulama silinince kalır. Bu yüzden kurulumdan sonraki ilk açılışta (NSUserDefaults'ta kurulum kimliği yoksa) eski jetonlar silinir. Test edildi.

### K-011 — Mobil yapı kararları 🟡
- `applicationId` ve iOS bundle id `app.kestelim` geçici. Mağazalara ilk yüklemeden önce alan adı/marka kararına göre kesinleşmeli (sonradan değiştirilemez).
- Gradle wrapper repoda: `apps/mobile/gradlew` (8.14.3 ile başladı, 2026-12-08'de 9.9.3). Yerelde JDK 17 olmadığı için CI'da üretildi.
  `gradle-wrapper.jar`'ın SHA-256'sı Gradle'ın yayımladığı değerle eşleşiyor. Dağıtım `distributionSha256Sum` ile sabit.
  CI her koşuda wrapper'ı doğrular (`validate-wrappers`). Xcode derleme betiği de wrapper'ı kullanır.
- Sürümler K-021'de. Güncellemeler Dependabot PR'ları ile, Android ve iOS CI'ı yeşilse alınır.
- **Bu ortamda mobil uygulama derlenmez.** Doğrulama CI'da (Android: Linux, iOS: macOS) ya da Android Studio/Xcode'da yapılır.
- Room, arka plan işleri, Coil, Firebase ve harita kütüphaneleri onları kullanan özelliklerle birlikte eklenecek.

### K-012 — Görsel kimlik 🟡
Kurumsal renk/logo kullanım izni olmadığı için doğa paleti kullanılıyor: orman yeşili `#2E6B3F`, toprak
`#9A4F1C`, gökyüzü `#2F6A8F`. Uygulama simgesi jenerik bir dağ+güneş işaretidir. Belediye arması
**kullanılmaz**. Uygulama ve panel "bağımsız hemşehri uygulaması" notunu gösterir (CLAUDE.md §12).

### K-013 — SMS sağlayıcısı ve maliyet 🔴
`SmsProvider` arayüzü ve `FailoverSmsProvider` (birincil → yedek) hazır. Şu an yalnızca `ConsoleSmsProvider` var
ve production'da açılışta reddedilir. Netgsm / İleti Merkezi / Verimor'dan teklif alınacak.
- **Maliyet formülü:** `aylık OTP SMS ≈ aylık giriş × (1 + yeniden gönderim oranı)`. `aylık maliyet = aylık OTP SMS × birim fiyat`.
  Yenileme jetonu 30 gün geçerli olduğundan kullanıcı başına ayda ~1 giriş varsayılır. 25.000 aylık aktif kullanıcı
  ve %20 yeniden gönderim ≈ 30.000 SMS/ay. Birim fiyat `TODO`: tekliflerle doldurulacak.
- `TODO`: SMS başlığı (gönderici adı) kaydı, OTP'nin İYS kapsamı dışında "bilgilendirme" mesajı olduğunun sağlayıcıyla teyidi.

### K-014 — 18 yaş altı 🟡
**Varsayım:** v1'de hesap açma 18+ içindir (aydınlatma metninde beyan). Kütüphane gibi çocukların kullandığı
hizmetler için ebeveyn hesabı üzerinden işlem ya da yüz yüze yol açık kalır. Kesin politika belediye ve
KVKK danışmanıyla Faz 2 öncesi belirlenecek.

### K-015 — Sağlık uçları ✅
`GET /health` (canlılık) ve `GET /health/ready` (DB) yük dengeleyici/izleme için önek dışındadır.
API sürümlemesi `/api/v1` ile yapılır.

### K-016 — Test katmanları ✅
- Birim testleri: servisler, Prisma'dan bağımsız depo arayüzleri üzerinden in-memory sahtelerle çalışır.
- `app.e2e.spec.ts`: gerçek `AppModule` (yönlendirme, doğrulama, hata biçimi, tam OTP akışı), kalıcılık in-memory.
- Migration SQL'i gerçek PostgreSQL motorunda doğrulandı (PGlite: tablolar, deneme sayacı SQL'i, audit tetikleyicisi). CI'da her push'ta `migrate deploy` + sapma kontrolü var.
- **Faz 1:** Testcontainers ile gerçek PostgreSQL entegrasyon testleri (Prisma depoları, yarış senaryoları).

### K-017 — Randevu birimleri (envanter taslağı) 🟡
Belediyeyle teyit edilecek varsayım listesi (CLAUDE.md §13 Faz 0): Zabıta, İmar ve Şehircilik, Fen İşleri,
Mali Hizmetler (tahakkuk/tahsilat), Evlendirme (nikâh), Sosyal Yardım İşleri, Kültür ve Sosyal İşler,
Veteriner İşleri, Temizlik İşleri, Kütüphane. Gerçek liste `kestel.bel.tr/mudurlukler` sayfasından çıkarılıp belediyeyle doğrulanacak.
Hiçbir birim, süre ya da belge listesi teyitsiz production'a girmez.
- **2026-12-07 güncelleme:** Sitedeki 23 müdürlük ve 3 başvuru kılavuzu okundu: docs/BIRIM-ENVANTERI.md. Sitede ayrı bir
  "Veteriner İşleri" ve "Kültür ve Sosyal İşler" var. "Sosyal Yardım" ve "Evlendirme" ayrı müdürlük olarak listelenmiyor
  (asker aile yardımı Yazı İşleri'ne yapılıyor). Pilot sırası önerisi: Kütüphane → Evlendirme → Gelirler → İmar ve Şehircilik.
- Cenaze/defin randevu modülüne alınmaz; telefonla yürür, uygulama yalnızca arama ve kısa rehber gösterir.

### K-018 — Nöbetçi eczane kaynağı 🟡
Birincil kaynak Bursa Eczacı Odası'nın resmî sayfası (docs/VERI-KAYNAKLARI.md §1.1). robots.txt bu sayfayı
yasaklamıyor ancak **yazılı izin yok**. Yol: (1) Oda'dan API/CSV veya izin talebi (belediye adına yazı),
(2) izin gelene kadar scraper yalnızca dev/staging'de çalışır, (3) her zaman panelden manuel giriş yolu açık kalır.
İzin talebi yazısının taslağı hazır: docs/izin/ECZACI-ODASI-IZIN-TALEBI.md (gönderen tercihen belediye; gönderilmedi).
- **Faz 1 uygulaması (2026-12-08, `apps/api/src/pharmacy`):** `PharmacySource` adapter'ı + `BeoPharmacySource`. Ayrıştırıcı her
  kaydı Zod ile doğrular. Bir çalıştırma ya doğrulanmış anlık görüntüyü tek işlemde kaydeder ya da hiçbir şeyi değiştirmez.
  Sayfa beklenenden az kayıt verirse (< 5, düzen değişmiş olabilir) ya da Kestel'e ait olabilecek bir kayıt okunamazsa
  çalıştırma `FAILED` olur, eski veri kalır, alarm üretilir (`AlertNotifier`; şimdilik log, e-posta/Telegram adapter'ı sonra).
  Yalnızca başka ilçelerde okunamayan kayıt varsa Kestel verisi kaydedilir, çalıştırma `PARTIAL` olur.
- Personelin elle girdiği (`MANUAL`) nöbet kaydını scraper asla ezmez. Kaynağın artık listelemediği aynı günlerdeki `SCRAPER` kayıtları silinir.
- `GET /api/v1/pharmacies/duty` (şu an nöbetçi olanlar) ve `?date=YYYY-MM-DD` (o gün başlayan nöbetler). Yanıtta kaynak adı,
  `dataUpdatedAt` (son başarılı okuma ya da elle giriş) ve `stale` (24 saatten eski) var. `Cache-Control: max-age=300` + ETag.
- Ortam değişkenleri: `PHARMACY_SCRAPER_ENABLED` (varsayılan `false`), `PHARMACY_SOURCE_PERMISSION_REF` (production'da scraper
  açıksa zorunlu; izin yazısının sayı/tarihi), `PHARMACY_SOURCE_USER_AGENT` (iletişim adresi içermeli), `PHARMACY_DISTRICT`
  (varsayılan `KESTEL`), `PHARMACY_STALE_AFTER_HOURS` (varsayılan 24). Tek çalıştırma: `npm run pharmacy:ingest -w apps/api`
  (zamanlayıcı/BullMQ işi bunu günde 2–4 kez çağıracak; Redis'li zamanlayıcı ayrı iş).
- Eczanelerde birden çok telefon ve yol tarifi notu olabildiği için `pharmacies.phone` → `phones TEXT[]` + `address_note` (migration 20261208000000).

### K-019 — Nesne depolama 🟡
Dev ortamında MinIO. **Not:** MinIO'nun topluluk sürümü için hazır imaj/ikili dağıtımını 2025'te sınırladığı
bildirildi. Faz 1'de doğrulanıp gerekirse S3 uyumlu bir alternatif (ör. Garage, SeaweedFS) ya da hosting
sağlayıcısının nesne depolaması seçilecek. Kod yalnızca S3 API'sine bağlı kalır.

### K-020 — Personel girişi ✅
Vatandaş: telefon + OTP. Personel (panel): e-posta + güçlü parola + **zorunlu TOTP 2FA** (CLAUDE.md §8.2), Faz 1.
Aynı `users` tablosu, farklı kimlik doğrulama yolu. Panel uçları `/api/v1/admin/*` altında, ayrı rate-limit ile.

### K-021 — iOS: Kotlin Multiplatform + Compose Multiplatform ✅
**Kullanıcı kararı (2026-12-07):** iOS de kapsamda; yaklaşım Kotlin Multiplatform; Mac yok, iOS CI'da derlenir.
- **Yapı:** `apps/android` → `apps/mobile`, üç parça:
  - `composeApp`: ortak KMP kütüphanesi. Arayüz, ViewModel'ler, giriş akışı, ağ katmanı ve testler `commonMain`/`commonTest`'te. iOS için `ComposeApp` framework'ünü üretir.
  - `androidApp`: Android giriş noktası (Application, Activity, manifest, simge), Keystore saklama, derleme türleri ve `BuildConfig`.
  - `iosApp`: yalnızca SwiftUI kabuğu.
  Platforma özgü kod: giriş noktası, güvenli saklama (K-010), HTTP motoru.
  AGP 9'dan beri KMP modülü Android uygulaması olamıyor (`com.android.application` + KMP eklentisi birlikte çalışmıyor). Bu yüzden 2026-12-08'de
  `androidApp` ayrıldı ve `composeApp` `com.android.kotlin.multiplatform.library` eklentisine geçti (PR #32). Bu eklentide tek varyant vardır, `BuildConfig` yoktur.
  Ortama göre değişen değerler (API adresi) `androidApp`'te kalır ve `AppContainer`'a parametre olarak verilir.
- **Neden KMP:** mevcut Kotlin/Compose kodu korunur, iş kuralları (nöbet saati, randevu, SLA) tek yerde yazılıp iki platformda test edilir.
  Flutter/React Native gibi baştan yazım gerekmez. Bedel: iOS'ta da Material 3 görünümü olur (iOS'a özgü görünüm değil).
  Yaşlı kullanıcının iki platformda aynı ekranı görmesi ve tek kullanım rehberi avantaj sayıldı.
- **Değişen kütüphaneler:** Hilt → elle bağımlılık (`AppContainer`), Retrofit → Ktor (Android OkHttp, iOS Darwin motoru),
  DataStore → `KeyValueStore`, `res/values/strings.xml` → `composeResources/values/strings.xml` (iki platform tek Türkçe metin dosyası).
  Ktor'a günlük (logging) eklentisi bilinçli olarak eklenmedi: istek gövdelerinde telefon, OTP ve jeton var.
- **Sürümler (2026-12-08, PR #32):** Kotlin 2.5.0, Compose Multiplatform 1.13.0, JetBrains lifecycle 2.11.0 / navigation-compose 2.10.0,
  material-icons-core 1.7.3, Ktor 3.6.2, kotlinx-serialization 1.13.0, coroutines 1.11.0, multiplatform-settings 1.3.0 (yalnızca iOS Keychain),
  AGP 9.5.3, Gradle 9.9.3. compileSdk 37.1 (Compose 1.13 bunu istiyor), targetSdk 36, minSdk 24.
  Kotlin/Native kütüphaneleri derleyicimizden yeni bir Kotlin ile derlenmişse kullanılamaz, bu yüzden set birlikte yükseltilir
  (Dependabot mobil güncellemeleri tek grup PR'da getirir; Android ve iOS CI yeşilse alınır).
  Compose kütüphaneleri Gradle eklentisinin `compose.*` kısayollarıyla değil, version catalog'daki doğrudan koordinatlarla eklenir
  (kısayollar CMP 1.10'dan beri kullanımdan kalkıyor). Material3'ün sürümü CMP'den ayrıdır (`composeMaterial3`).
- **iOS en düşük sürüm: iOS 15** (yaşlı kullanıcıların eski iPhone'ları). Yalnızca iPhone hedeflenir. iPad'de uyumluluk modunda çalışır.
  ⚠️ Teyit bekliyor: İlk CI derlemesinde bağlayıcı uyarısı çıktı. Compose'un gömülü ICU veri nesnesi (`libicu.icudtl_dat.o`) iOS 17.2 hedefiyle derlenmiş.
  Uygulamanın iOS 15/16'da gerçekten açıldığı bir iOS 15 simülatöründe ya da cihazda denenmeden en düşük sürüm kesin sayılmaz (K-022).
  Sorun çıkarsa en düşük sürüm yükseltilir.
- **Mac yok → iOS yalnızca CI'da:** `.github/workflows/ios.yml` (`macos-15`, Xcode 16 seçilir): ortak testler iOS simülatöründe koşar,
  uygulama imzasız simülatör derlemesiyle bağlanır. `.xcodeproj` repoya girmez; `iosApp/project.yml`'den XcodeGen ile üretilir.
- **Maliyet:** Özel depolarda macOS runner dakikaları Linux'tan kat kat pahalı sayılır (güncel çarpan GitHub faturalama sayfasında).
  Bu yüzden `ios.yml` yalnızca mobil uygulamayı değiştiren PR'larda ve böyle bir birleştirmeden sonra main'de çalışır (2026-12-08'den beri;
  önceden her dalda push'ta çalışıyordu ve main'i alan API/npm dallarında da boşuna tetikleniyordu). Yalnızca `androidApp` değişirse çalışmaz.
  Kota yine sorun olursa: self-hosted Mac.
- **Geliştirme ortamı:** `debug`'da iOS simülatörü API'ye `http://localhost:3000/` ile erişir. ATS yalnızca yerel ağ için düz HTTP'ye izin verir (`NSAllowsLocalNetworking`).
- **Sınır:** Ekranların iOS'ta gerçekten nasıl göründüğü, VoiceOver ve Dynamic Type henüz hiç denenmedi. Mac/cihaz erişimi (K-022) gerekir.

### K-022 — App Store yayın hesabı ve iOS'u cihazda deneme 🔴
- App Store'a yayın ve TestFlight için **Apple Developer Program** üyeliği gerekir (yıllık ücret). Kimin adına açılacağı (kişisel / şirket / belediye)
  Play Store hesabı kararıyla birlikte verilmeli. Kurum adına üyelik D-U-N-S numarası ister.
- iOS'u cihazda denemek, ekran görüntüsü almak ve mağazaya göndermek için Mac (veya bulut Mac) gerekir. CI imzasız simülatör derlemesi yapar.
  TestFlight'a CI'dan yükleme, imzalama sertifikaları GitHub Secrets'a konduktan sonra eklenebilir (sertifikalar repoya girmez, CLAUDE.md §0.3).

### K-023 — Kütüphane: mevcut sistemler ve entegrasyon yolu 🟡
Faz 0 keşfi (docs/VERI-KAYNAKLARI.md §6.1): Kestel Millet Kütüphanesi'nde **iki ayrı sistem** çalışıyor.
1. **Koha 22.11** (açık kaynak; katalog, ödünç/iade, kitap ayırtma). Koha'nın belgelenmiş REST API'si var.
   → CLAUDE.md §6.3.1 seçenek **(a)**: kitap arama/ayırtma/ödünç durumu için `LibraryIntegration` adapter'ı Koha API'sine bağlanır,
   tek doğruluk kaynağı Koha kalır. Belediyeden API'yi açması ve salt-okur + ayırtma yetkili bir OAuth2 istemcisi istenir.
2. **Masa rezervasyon uygulaması** (`kutuphane.kestel.bel.tr/rezervasyon`; üyelik, bugün/yarın rezervasyonu, karekodla giriş, anlık doluluk).
   Sağlayıcısı ve API'si bilinmiyor. → Belediyeden sağlayıcı, sözleşme ve dışa aktarma/API bilgisi istenir. API varsa (a), yoksa (b):
   işlevler KESTELİM'e taşınır, geçiş döneminde kapasite bölüştürülür, üye verisi panelden içe aktarılır.
- **İzinsiz kazıma ya da otomatik giriş yapılmaz.** Mevcut sistemlerin hesaplarına bağlanmak için belediyenin yazılı onayı gerekir.
- **Kural motoru varsayılanları** mevcut kurallardan alınır (yayımlanmış kural sayfası): karekod penceresi −5/+15 dk, açık saatler 09:00–00:00,
  12 yaş alt sınırı, 12–14 yaş için yalnızca alt okuma salonu, masadan 15 dk uzaklaşmada masanın boşaltılması, ceza puanı sistemi.
  Ceza puanı tablosu ve kişi başı günlük süre/hak sitede yok: `TODO(VERİ)`. `library_rules` bu değerleri ayar olarak tutar, kodda sabit olmaz.
- **K-014 ile ilişki:** Kütüphane 12+ yaşa hizmet veriyor, KESTELİM hesabı ise v1'de 18+. 12–17 yaş için ebeveyn hesabı üzerinden
  rezervasyon mu, yoksa mevcut sistemin kullanılmaya devam etmesi mi? Belediye + KVKK danışmanıyla Faz 2 öncesi karar verilecek.

### K-024 — Acil durumda yalnızca 112 gösterilir ✅
Bursa'da polis (155), jandarma (156), itfaiye (110), AFAD (122), orman yangını (177) ve sahil güvenlik (158) 112'de birleşti
(AFAD Bursa, 08.10.2026; docs/VERI-KAYNAKLARI.md §5). Uygulama acil durum ekranında ve şikayet formundaki kırmızı uyarıda yalnızca
**112**'yi gösterir; eski numaraları ayrı ayrı listelemez (yaşlı kullanıcıda kafa karışıklığı ve yanlış numara riski).
Konuşamayan kullanıcılar için "SMS 112" ve "Web İhbar", işitme engelliler için "Engelsiz 112" bilgisi eklenir.
CLAUDE.md §6.4'teki "112/110/155" metni bu karara göre "112" olarak uygulanır.

### K-025 — Tasarım sistemi 🟡
Ayrıntı: docs/TASARIM-SISTEMI.md.
- **Font:** sistem fontu (Roboto / San Francisco). Gömülü font yok: indirme boyutu küçük kalır, Türkçe karakter ve Dynamic Type sorunsuz.
- **Renk:** K-012 doğa paleti. Material 3'ün tüm yüzey rolleri elle tanımlı (varsayılan mor tonlar sızmıyor). Bilgi/başarı/uyarı/hata/nötr
  durum tonları eklendi. Her metin/zemin çifti WCAG AA (4,5:1); `ThemeContrastTest` iki platformda koşar ve yeni çiftler eklendikçe büyür.
- **Bileşenler:** 56dp ana düğme, ikon+metinli durum rozeti, uyarı bandı, 112 kutusu, çıkmaz sokaksız hata ekranı.
- **Prototip:** Figma yerine tıklanabilir HTML prototip (8 ekran, `[ÖRNEK]` veri). Belediye sunumu için yeterli; kurumsal kimlik izni
  gelirse renkler yeniden üretilip kontrast testi tekrar koşulur. Varsayım: kullanıcı/belediye geri bildirimiyle değişebilir.

### K-026 — Yetkilendirme (RBAC + birim kapsamı) ✅
- **Rota bazlı, açıkça işaretli:** vatandaş uçları `@CitizenAuth()`, panel uçları `@StaffAuth(roller, { unitParam })`. Global "her şey kapalı" guard'ı yerine bu seçildi; çünkü aynı anda birden çok ajan herkese açık bilgi uçları (eczane, pazar, duyuru) yazıyor ve global guard onları sessizce kırardı. Kural: `/admin/*` altındaki **her** uç `@StaffAuth` taşır (kod incelemesinde kontrol edilir).
- **İki ayrı oturum türü:** erişim jetonunda `typ` = `citizen` (SMS OTP) ya da `staff` (parola + TOTP). Vatandaş jetonu panelde, personel jetonu mobil uçlarda geçmez (401).
- **Rol ve durum her istekte veritabanından** okunur (PK sorgusu); jetondaki rol iddiasına güvenilmez. Rolü düşürülen, askıya alınan ya da silinen hesap 15 dakikalık jeton süresini beklemeden erişimi kaybeder.
- **Birim kapsamı:** `users.role` *ne* yapabileceğini, `staff_members` *nerede* yapabileceğini söyler. STAFF / UNIT_MANAGER / LIBRARY_STAFF yalnızca üye oldukları birimler; ADMIN / SUPER_ADMIN tüm birimler; CONTENT_EDITOR birim verisine (randevu, şikayet) erişemez.
- **IDOR:** başkasına ait (ya da başka birimin) kayıt **404** döner, 403 değil — kimlikler yoklanamasın. Servislerde `assertOwner` / `assertUnitAccess`, listelerde `unitFilter`.
- **Denetim kaydı:** panel yazma uçları `@Audit({ action, entity })` taşır; gövde gizli alanlardan arındırılıp (parola, kod, jeton → `[REDACTED]`) telefonlar maskelenerek `audit_logs`'a yazılır. Tablo veritabanı tetikleyicisiyle salt-eklemelidir.
- **Log maskeleme:** uygulama logger'ı (`RedactingLogger`) tüm mesajlardaki telefon numaralarını son iki hane hariç maskeler (§10.2).

### K-027 — Gerçek PostgreSQL entegrasyon testleri ✅
K-016'daki Testcontainers planı yerine: `TEST_DATABASE_URL` verilen sunucuda her test dosyası kendi geçici veritabanını açar, `prisma migrate deploy` ile tüm migration'ları uygular, sonunda siler (`*.int.spec.ts`). Gerekçe: CI zaten PostgreSQL servisi çalıştırıyor; Docker-in-Docker gerektirmez, migration'ları da her seferinde sınar. CI'da `REQUIRE_DB_TESTS=1` → değişken yoksa testler atlanmaz, **hata verir**. Yerelde `TEST_DATABASE_URL` yoksa bu dosyalar atlanır (README'de komut).

### K-028 — Hesap silme ve saklama işi 🟡
- `DELETE /me` tek işlemde: hesap `DELETED`, **tüm yenileme jetonları iptal**, cihazlar (push jetonları) silinir; erişim jetonu da guard'ın DB kontrolü sayesinde anında geçersizleşir.
- **Telefon numarası hemen serbest kalır** (`phone_e164` → `deleted_phone_e164`); aynı numarayla giriş yeni, boş bir hesap açar. 30 günlük süre yalnızca kötüye kullanım/şikayet incelemesi içindir; geri yükleme akışı yoktur.
- **30 gün sonra** (`ACCOUNT_ANONYMIZE_AFTER_DAYS`) ad, numara, mahalle, KVKK onayı, bildirim tercihleri kalıcı olarak silinir; satır (kimliği) kalır ki şikayet/randevu kayıtları ve `audit_logs` bütünlüğü bozulmasın. Şikayet içeriklerinin saklama süresi belediye mevzuatına göre netleşecek (§10.1, Açık Sorular).
- OTP kayıtları 24 saat sonra silinir.
- **Zamanlayıcı:** BullMQ henüz kurulu değil; saklama işi API içinde saatlik çalışır ve PostgreSQL `pg_try_advisory_xact_lock` ile birden çok kopyada yalnızca bir kez koşar (`JOBS_ENABLED`). İş idempotent; BullMQ geldiğinde yalnızca tetikleyici taşınır.
- Hesap silmede ileri tarihli randevular (`CANCELLED_BY_USER`, `ACCOUNT_DELETED`) ve kütüphane rezervasyonları aynı işlemde iptal edilir, koltuklar boşalır; anonimleştirmede randevu notları silinir. `/me/export` randevuları ve kütüphane rezervasyonlarını içerir. Faz 3: şikayet modülü de aynı iki noktaya eklenmeli.

### K-029 — Bildirim tercihleri 🟡
KVKK §10.1 (bildirim isteğe bağlı rıza): duyuru, kesinti, etkinlik, pazar günü ve sabah eczane bildirimleri **varsayılan kapalı**; kullanıcının başlattığı hizmetin bildirimleri (randevu hatırlatma, şikayet durumu) **varsayılan açık**; acil durum/afet uyarıları kapatılamaz. İşletim sistemi bildirim izni ayrıca istenir. Belediye ile teyit edilecek.

### K-030 — Panel girişi ayrıntıları ✅
- **Akış:** `POST /admin/auth/login` (e-posta + parola) → 5 dk'lık *challenge* jetonu → ilk girişte TOTP kurulumu (`totp/setup` → `totp/activate`, 10 kurtarma kodu **bir kez** gösterilir), sonraki girişlerde `totp/verify` (6 haneli kod ya da tek kullanımlık kurtarma kodu). Personel oturumu yalnızca bu yoldan açılır; TOTP atlanamaz.
- **Parola:** argon2id (OWASP taban: 19 MiB, t=2, p=1). Politika (NIST 800-63B): en az 12, en çok 128 karakter; 16'dan kısaysa en az 3 karakter sınıfı; yaygın parolalar (Türkçe dahil kısa liste) ve e-posta/ad içeren parolalar reddedilir; zorunlu periyodik değişim yok. Parola değişince tüm panel oturumları ve açık challenge'lar düşer.
- **TOTP:** RFC 6238 (SHA-1, 6 hane, 30 sn, ±1 adım sapma), bağımlılıksız uygulama + RFC test vektörleri. Sır AES-256-GCM ile şifreli (`TOTP_ENCRYPTION_KEY`, secret manager'da); her kod adımı **bir kez** kabul edilir (atomik `totp_last_step`). Kurtarma kodları HMAC ile hash'li.
- **Kaba kuvvet:** hesap başına 5 hatalı deneme (parola ya da kod) → 15 dk kilit (tek SQL ifadesiyle atomik sayaç); IP başına 15 dk'da 30 giriş isteği (şimdilik süreç içi sayaç, Redis gelince ortak sınırlayıcıya taşınır — K-006). Bilinmeyen e-posta ile yanlış parola aynı yanıtı ve aynı süreyi alır.
- **Oturum:** personel erişim jetonu 10 dk, yenileme jetonu 12 saat (`STAFF_*_TTL`); yenileme jetonu tablosunda `audience` sütunu var, vatandaş ve personel jetonları birbirinin uçlarında dönmez. Panel (Next.js) yenileme jetonunu yalnızca sunucu tarafında, httpOnly çerezde tutmalı.
- **İlk yönetici:** `npm run staff:create -w apps/api` (parola ortam değişkeninden). Diğer hesaplar panelden (`/admin/staff`): yönetici geçici parola alır (bir kez gösterilir, `must_change_password` → panel değiştirmeye zorlar), kişi ilk girişte kendi TOTP'sini kurar. Rol tavanı: ADMIN yalnızca STAFF/UNIT_MANAGER/CONTENT_EDITOR/LIBRARY_STAFF atar ve yöneticilere dokunamaz; ADMIN/SUPER_ADMIN yalnızca SUPER_ADMIN'den. Kimse kendi rolünü/durumunu değiştiremez. Rol/durum değişikliği, parola ve 2FA sıfırlama tüm panel oturumlarını kapatır. Bilinen risk: TOTP kurulmadan önce geçici parolayı bilen yönetici hesabı ele geçirebilir — denetim kaydında görünür; kişi hesabı hemen açmalı.

### K-031 — Randevu çekirdeği 🟡
- **Çift rezervasyon yok:** koltuk yalnızca `UPDATE appointment_slots SET booked_count = booked_count + 1 WHERE … AND booked_count < capacity` ile alınır (okuma-değiştirme-yazma yok) + `CHECK (booked_count <= capacity)`. Gerçek PostgreSQL'de 10 kişilik slota **1000 eşzamanlı** deneme → tam 10 randevu (test).
- **Kullanıcı kuralları ve çift dokunuş:** her rezervasyon işlemi kullanıcı kimliğine bağlı `pg_advisory_xact_lock` alır; aynı kullanıcının paralel istekleri sıraya girer. `Idempotency-Key` başlığı **zorunlu** (`UNIQUE(user_id, idempotency_key)`); aynı anahtar → aynı randevu (200 + `Idempotent-Replayed`), aynı anahtar farklı slot → 422.
- **Yeniden planlama** tek işlemde: önce yeni koltuk alınır, sonra eskisi iptal edilip boşaltılır; yeni slot doluysa eski randevu aynen kalır.
- **Varsayılan kurallar** (hizmet başına `services.booking_rules` ile değiştirilebilir; belediyeyle teyit edilecek): hizmet başına 1 aktif randevu, toplam 3 aktif, aynı gün en çok 2, iptal/değişiklik başlangıçtan en geç 120 dk önce, 30 gün ileriye kadar, en az 15 dk sonrası; 90 günde 2 "gelmedi" → son gelmeyişten itibaren 30 gün yeni randevu yok (telefonla belediye yolu açık, §9).
- **Saat dilimi:** Türkiye 2016'dan beri sabit UTC+3; yerel tarih hesapları bu ofsetle yapılır (`local-time.ts`), değişirse tek dosya değişir.
- **Slot üretimi:** haftalık şablon (`slot_templates`) → hizmetin rezervasyon ufkuna kadar saatlik iş (advisory lock); mevcut slotlara dokunmaz, `slot_exceptions` içine slot üretmez. Halihazırda açılmış slotların istisnayla kapatılması ve etkilenen randevuların iptali + bildirimi panel diliminde.
- **Hatırlatmalar:** 5 dakikada bir; randevuya 2–24 saat kala "yarın" hatırlatması, 0–2 saat kala "yaklaşıyor" hatırlatması. Her hatırlatma gönderilmeden önce tek `UPDATE … RETURNING` ile sahiplenilir (birden çok kopya ya da tekrar → tek gönderim). Hatırlatmayı kapatan kullanıcıya gitmez (K-029); mobil uygulama yerel bildirimle de hatırlatır.
- **QR içeriği:** `KESTELIM:APPT:1:<randevuId>:<kod>` — kişisel veri içermez; kod okunması kolay 6 karakter (0/O, 1/I gibi karışanlar yok).

### K-032 — Bildirim gönderimi ve telefonla randevu 🟡
- **Push:** `PushSender` arayüzü; varsayılan `LogPushSender` yalnızca loglar. FCM adapter'ı Firebase projesi ve servis hesabı (secret manager'da) hazır olunca eklenir — `TODO(VERİ)`: Firebase projesi kimin hesabında açılacak (geliştirici mi, belediye mi). Geçersiz jetonlar sağlayıcı bildirince silinir.
- `UserNotifier`: kullanıcının tercihlerine uyar (K-029); kullanıcının kendi işiyle ilgili zorunlu bildirimler (birim randevusunu iptal etti, kapanış) tercihten bağımsız gider. Push hatası iş işlemini geri almaz.
- **Telefonla / gişede randevu (§9):** personel numarayı girer; numara kayıtlıysa o hesap, değilse ad + numaradan oluşan **minimal hesap** açılır (OTP yok, KVKK onayı yok). Kişi uygulamaya hiç girmeyebilir; birim aydınlatmayı sözlü/basılı yapar (belediye ile netleşecek). Kişi sonra aynı numarayla girerse randevularını görür ve KVKK onayı istenir. Aynı kurallar ve atomiklik geçerli; `channel = PHONE`, `created_by_id` personel.
- **Kapanış (slot_exceptions):** kayıt + çakışan slotların kapatılması + randevuların `CANCELLED_BY_UNIT` yapılması tek işlemde; ardından her etkilenen vatandaşa push. Yeniden planlama önerisi: bildirim uygulamada randevu ekranına götürür (ayrı "öneri" uç noktası şimdilik yok).

### K-033 — Kütüphane rezervasyonu (§6.3.1) 🟡
- **Model:** masa/oda/etkinlik `library_resources`; rezervasyon `library_reservations` (kaynak + `[starts_at, ends_at)`). §4'teki "`appointment_slots.resource_id`" önerisi yerine ayrı tablo seçildi: masa rezervasyonu önceden üretilmiş slot değil, serbest seçilen (yarım saatlik dilimlere hizalı) zaman aralığıdır; ayrıca check-in/serbest bırakma yaşam döngüsü randevudan farklıdır. `appointment_checkins` yerine check-in alanları rezervasyonun üzerinde.
- **Çakışma yok, veritabanı garantisi:** `EXCLUDE USING gist (resource_id WITH =, tstzrange(starts_at, ends_at) WITH &&) WHERE status IN (BOOKED, CHECKED_IN)` (btree_gist). Ekleme `ON CONFLICT DO NOTHING` ile yapılır; "bana en uygun masa" yarışı kaybedince sıradaki boş masayı dener. Test: aynı masaya 200 eşzamanlı deneme → 1; 9 boş masaya 30 kişi → 9 farklı masa.
- **Kurallar** (`library_rules`, panelden): açılış 09:00–24:00 ve QR penceresi −5/+15 dk yayımlanmış kurallardan (K-023); yarım saatlik dilim, tek seferde en çok 180 dk, günde en çok 360 dk, bugün + yarın, 30 günde 3 "gelmedi" → 7 gün kısıt **varsayım** (`TODO(VERİ)`: kütüphaneden teyit). Sınav dönemi (`exam_periods`) günlük/blok sınırlarını daraltabilir.
- **Otomatik serbest bırakma:** her dakika; başlangıçtan 15 dk sonra hâlâ check-in yoksa `RELEASED_NO_SHOW` (masa boşalır, ceza sayacına girer). Erken çıkış: vatandaş "bırak" der, kalan süre serbest kalır.
- **Check-in:** kapıdaki tablet / görevli paneli QR'ı okur (`LIBRARY_STAFF`, birim kapsamı). Masadan 15 dk uzaklaşma kuralı fiziksel denetimdir, uygulamada yok.
- **Henüz yok:** mevcut rezervasyon sisteminden üye/rezervasyon içe aktarma (sağlayıcı/API bilinmiyor, K-023), Koha kitap ayırtma adapter'ı (API erişimi bekleniyor), etkinlik kontenjanlı kayıt, 12–17 yaş politikası (K-014: hesaplar 18+).

### K-050 — Eczane verisinde elle düzeltme ✅
Panel uçları `/api/v1/admin/pharmacies` ve `/api/v1/admin/pharmacy-shifts`; `@StaffAuth(['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'])`
(eczane verisi içeriktir, birime bağlı değildir; K-026). Kural: **kaynaktan gelen veri kaynağındır**; personel kaynağı ezmez,
gerektiğinde nöbeti devralır. (Bu dosyadaki K-040…K-049 aralığı başka bir çalışma oturumuna ayrıldı.)
- Kaynakta olmayan eczane elle eklenebilir ve düzenlenebilir. Kaynaktan gelen eczanenin adı/adresi/telefonu panelden
  değiştirilemez (bir sonraki okumada geri yazılırdı; hata Eczacı Odası'na bildirilir). Ama **gizlenebilir** (`active=false`);
  kaynak okuması bu alana dokunmaz.
- Elle nöbet: kaynak çöktüğünde ya da yanlış olduğunda girilir. Aynı eczane + aynı başlangıçta kaynaktan gelmiş bir nöbet varsa
  elle giriş onu **devralır** (kaynak MANUAL olur, kaynağın söylediği saat denetim kaydında kalır) ve kaynak okuması artık ona
  dokunmaz. Aynı yerde zaten elle girilmiş nöbet varsa üzerine yazılmaz (`SHIFT_CONFLICT`); düzenlenir.
- Yalnızca elle girilmiş nöbetler düzenlenir/silinir. Saatler açık saat dilimiyle gelir (`2026-12-08T18:30:00+03:00`);
  nöbet en çok 48 saat, başlangıç bugünden en çok 31 gün önce / 366 gün sonra (yanlış yıl gibi yazım hatalarını yakalar).
  Koordinatlar Türkiye sınırları dışındaysa reddedilir (enlem/boylam yer değiştirmesini yakalar).
- **Denetim kaydı:** diğer panel uçları `@Audit` ile işlem bittikten sonra kayıt yazar. Burada değişiklik ve `audit_logs`
  satırı **aynı veritabanı işleminde** yazılır: kayıtsız düzeltme olmaz ve kayıtta önceki/sonraki değer ile devralınan kaynak
  nöbeti bulunur (istek gövdesi bunu söylemez). Telefon numaraları `AuditService` ile aynı kuralla maskelenir.
- Elle değişiklik herkese açık listedeki "veri tarihi"ni günceller; uygulama en geç 5 dk (önbellek) sonra görür.
### K-040 — Uygulama yapılandırması (`app_config`) ✅
- Numara aralığı: bu ajanın kararları K-040'tan başlar (paralel PR'larda K-026…K-039 çakışmasın diye).
- `app_config` anahtarları (JSON değer): `min_version_android`, `min_version_ios`, `latest_version_android`, `latest_version_ios`
  (`"MAJOR.MINOR.PATCH"`), `maintenance` (`{ "enabled": true, "message": "…" }`). Özellik bayrakları `feature_flags` tablosundan
  `{ anahtar: açık/kapalı }` olarak döner; `payload` istemciye gitmez.
- **Bozuk değer istemciyi kilitlemez:** biçimi yanlış bir anahtar yok sayılır ve log'a uyarı düşer. Gerekçe: tek bir yazım hatası
  bütün kullanıcılara "güncelleme zorunlu" ya da boş ekran göstermemeli (§9 "çıkmaz sokak yok").
- **Zorunlu güncelleme yalnızca güvenlik içindir** (§11): `min_version_*` yalnızca güvenlik açığında yükseltilir; normal yeni sürüm
  `latest_version_*` ile kapatılabilir bir "yeni sürüm var" ipucu gösterir.
- Bakım modunda mesaj boşsa i18n'deki varsayılan Türkçe metin (112 hatırlatmalı) döner.
- Önbellek 60 sn: bakım modu açıldığında en geç ~1 dakikada tüm istemcilere ulaşır; tepe yükte bu uç tek satırlık iki sorgudur.

### K-041 — Şikayet/talep çekirdeği (Faz 3) 🟡
- **Numara aralığı:** bu ajanın kararları K-040'tan başlar (paralel PR'larla çakışmasın diye).
- **Takip no:** `KST-YYYY-NNNNNN`; yıl Europe/Istanbul'a göre (31 Aralık 23:30 → o yıl, 00:30 → yeni yıl). Her yıl için tek satırlık
  `complaint_sequences` sayacı `INSERT … ON CONFLICT DO UPDATE … RETURNING` ile atomik artar; eşzamanlı 50 gönderim gerçek
  PostgreSQL'de boşluksuz, tekrarsız numara aldı. Yılda 999.999 sınırı ilçe ölçeğinde (~70 bin nüfus) yeterli.
  Aynı Idempotency-Key ile yarışan bir tekrar, kaybettiği durumda bir numarayı "yakabilir"; numaralarda nadir boşluk kabul edilir.
- **Idempotency-Key zorunlu** (`POST /complaints`): 8-128 URL-güvenli karakter; (kullanıcı, anahtar) benzersiz. Tekrar → aynı şikayet, 200.
- **Kullanıcı kısıtı:** 24 saatte en çok 10 bildirim (`COMPLAINT_RATE_LIMITED`); fazlası için belediye telefonu önerilir.
- **SLA:** kategori `sla_hours` (varsayılan 72) **takvim saati** olarak; mesai saati takvimi belediyeyle netleşince değişebilir.
  Vatandaşa açık bildirimlerde `expectedBy` olarak gösterilir (şeffaflık).
- **Vatandaş eylemleri:** ek bilgi (kapanana/reddedilene kadar); puan 1-5 yalnızca `RESOLVED` iken ve bildirimi `CLOSED` yapar;
  yeniden açma yalnızca `RESOLVED` iken, çözümden sonraki **14 gün** içinde ve en çok **3 kez** (sonrası telefonla). Yeniden açılan
  bildirim yeni SLA alır, yükseltme seviyesi sıfırlanır.
- **Durum akışı (personel):** `RECEIVED→TRIAGED→ASSIGNED→IN_PROGRESS→RESOLVED→CLOSED`, her açık durumdan `REJECTED`;
  `RESOLVED→IN_PROGRESS` (yanlışlıkla çözüldü işaretlendiyse). `REOPENED` yalnızca vatandaştan gelir. `CLOSED` ve `REJECTED` son durumdur.
- **Eşzamanlılık:** durum değişiklikleri "beklenen durumdaysa uygula" (compare-and-set) ile yapılır; personel ve vatandaş aynı anda
  işlem yaparsa biri `COMPLAINT_STATE_INVALID` (409) alır, kimsenin değişikliği sessizce ezilmez.
- **Gizlilik:** vatandaş yanıtında atanan personel, iç not, moderasyon gerekçesi, idempotency anahtarı yok; zaman çizelgesi
  beyaz listeli alanlarla (yazan: VATANDAŞ/BELEDİYE/SİSTEM — personel adı asla). Başkasının bildirimi 404 (IDOR, §10.2).
- **Hesap silinince** şikayet kaydı kalır, `user_id` boşalır (`ON DELETE SET NULL`, §10.1); "Ben de yaşıyorum" kayıtları silinir.
- **Başka kuruma yönlendirme:** kategori `accepts_submissions=false` ise form yerine `redirect_agency/phone/note` gösterilir, gönderim
  422 `COMPLAINT_CATEGORY_REDIRECTED`. Kategori listesi ve kurum numaraları belediyeyle netleşecek: `TODO(VERİ)`.

### K-042 — Şikayet metni ön denetimi (moderasyon) 🟡
- Başlık, açıklama, adres ve vatandaş yorumları gönderimde otomatik denetlenir: **kırıcı ifade** (kısa, yalnızca ağır küfür listesi;
  Türkçe harf katlama + "l33t" + tekrar harf normalizasyonu; kısa kökler yalnızca tam kelime olarak — "sik" ⊄ "şikayet") ve
  **kişisel veri** (cep telefonu, e-posta, IBAN, kontrol hanesi geçerli TC kimlik no).
- Denetim **reddetmez**, işaretler: şikayet `FLAGGED` olur, birime düşmeden önce moderatör kuyruğuna girer; vatandaşa nazik bir not
  gösterilir (gerekçe kodu gösterilmez). Gerekçe: yanlış pozitif bir yaşlı vatandaşın bildirimini kaybettirmemeli, yalnızca geciktirmeli.
- Hafif hakaretler ("salak", "aptal") listede **yok**: yolu/hizmeti eleştiren meşru şikayetleri gereksiz bekletmemek için.
  Liste belediyeyle birlikte gözden geçirilecek (`TODO(VERİ)`); yapay olarak üretilmez, insan tarafından tutulur.
- `POST /complaints/precheck`: uygulama göndermeden önce uyarı gösterebilir (hiçbir şey kaydedilmez).
- Sabit hat numaraları (0224 …) işaretlenmez: işyeri/kurum numarası olarak meşru kullanılır.

### K-043 — Benzer bildirim ve "Ben de yaşıyorum" 🟡
- Öneri ölçütü: aynı kategori, açık durumda, birleştirilmemiş, gizlenmemiş, son **14 gün**, iğneye **150 m** içinde; en yakın 10.
  Mesafe haversine ile; PostGIS gelene kadar sınırlayıcı kutu + uygulamada kesin mesafe (K-004).
- **Gizlilik:** listede başlık, açıklama, takip no ve sahip **yok**; yalnızca kategori, durum, 10 m'ye yuvarlanmış mesafe, tarih,
  destek sayısı. Başka vatandaşın yazdığı metin, o kişi herkese açık paylaşmayı seçmedikçe (Faz 4) gösterilmez.
- Destek: vatandaş başına bir kez (veritabanı tekil kısıtı, eşzamanlı isteklerde de); kendi bildirimine ve kapanmış bildirime verilemez.
  **5 destekte** NORMAL/LOW öncelik otomatik HIGH olur (bir kez; iç olay olarak kaydedilir). Eşik belediyeyle ayarlanabilir.
- Panelde birleştirme (`duplicate_of`) panel dilimiyle gelir.

### K-044 — Şikayet paneli yetkileri ve iş akışı 🟡
- **Kimler:** `STAFF`, `UNIT_MANAGER` yalnızca kendi birimlerinin şikayetlerini görür/işler; `ADMIN`, `SUPER_ADMIN` hepsini ve birimi
  olmayan (varsayılan birimi tanımsız kategori) şikayetleri görür ve birime yönlendirir. `CONTENT_EDITOR` ve `LIBRARY_STAFF` şikayet
  görmez (403). Kapsam dışı kayıt her işlemde **404** (kimlik numarası yoklanamasın).
- **Müdür ve üstü** (`UNIT_MANAGER`, `ADMIN`, `SUPER_ADMIN`): başka birime taşıma, öncelik, moderasyon kuyruğu, birleştirme.
  `STAFF`: kendi birimi içinde atama (birim personeline), durum, yanıt, iç not.
- **Moderasyon:** `FLAGGED` şikayet birim personeline görünmez ve işlenemez; müdür onaylarsa (`APPROVED`) normal akışa girer,
  gizlerse (`HIDDEN`) vatandaşa nazik bir açıklamayla `REJECTED` olur. Moderasyon kuyruğu: `GET /admin/complaints?moderation=FLAGGED`.
- **Çözüldü / reddedildi** derken vatandaşa açıklama yazmak zorunlu (şeffaflık). Yanıtlar vatandaşa "Belediye" imzasıyla gider;
  personel adı/kimliği vatandaşa hiç gitmez. İç notlar yalnızca panelde.
- **Birleştirme:** yinelenen bildirim `CLOSED` + `duplicate_of`; sahibine kalan bildirimin takip no'su ile açıklama gider ve kalan
  bildirime "Ben de yaşıyorum" desteği olarak sayılır (sinyal kaybolmaz).
- **Vatandaş iletişim bilgisi** (ad, telefon) yalnızca o birimin yetkili personeline ayrıntı ekranında gösterilir; her açılış
  `COMPLAINT_VIEWED` olarak denetim kaydına yazılır. Tüm panel yazma işlemleri `@Audit` ile kayıtlıdır.
- **Bildirimler:** durum değişikliği, yanıt ve birleştirmede vatandaşa bildirim `ComplaintNotifier` üzerinden gider; push modülü
  gelene kadar yalnızca log (metin/kişisel veri içermez).

### K-045 — SLA yükseltme, otomatik kapanış ve yanıt şablonları 🟡
- **Yükseltme:** SLA dolunca (`sla_due_at` geçti, bildirim açık, gizli değil) seviye 1 → birim müdürü(leri)ne bildirim; SLA'dan
  **48 saat** sonra hâlâ açıksa seviye 2 → yönetime (ADMIN) bildirim. Seviye geçişi veritabanında compare-and-set ile yapılır:
  aynı anda iki tarama çalışsa da her seviye bir kez. Yükseltme iç olaydır; vatandaşa gösterilmez.
- **Yeniden açılan** bildirimde seviye 0'a döner ve yeni SLA başlar.
- **Otomatik kapanış:** `RESOLVED` olup **14 gün** içinde puanlanmayan / yeniden açılmayan bildirim sistem tarafından `CLOSED`
  olur (vatandaşın zaman çizelgesinde "SİSTEM" olarak görünür). 14 gün yeniden açma penceresiyle aynıdır (K-041).
- **Çalıştırma:** `npm run complaints:sweep -w apps/api` tek tur çalışır; zamanlayıcı (BullMQ/cron) her **5 dakikada** bir
  çağıracak (zamanlayıcı altyapısı eczane işiyle ortak kurulacak). Tur başına en çok 200 kayıt/adım; birikmişse sonraki tur devam eder.
- **Bildirim kanalı:** `ComplaintNotifier.notifyEscalation` — push/e-posta modülü gelene kadar log. Hangi müdürün/yöneticinin
  alacağı (e-posta mı, panel bildirimi mi) belediyeyle netleşecek: `TODO(VERİ)`.
- **Yanıt şablonları:** birim müdürü kendi biriminin, ADMIN ortak (birimsiz) şablonları yönetir; personel kendi birimi + ortakları
  okur. Silme yok, arşivleme (`active=false`); şablon yalnızca metin önerisidir, gönderilen yanıt yine `replies` ucundan geçer.

### K-046 — Şikayet fotoğrafları: doğrulama, EXIF/GPS temizliği, depolama 🟡
- **Kabul edilen:** JPEG, PNG, WebP; tür dosyanın **baytlarından** anlaşılır (istemcinin bildirdiği tür/dosya adı yok sayılır).
  HEIC, GIF, SVG, PDF reddedilir (415); uygulamalar göndermeden önce JPEG'e çevirir ve sıkıştırır.
- **Sınırlar:** dosya başına 8 MB (aşılırsa 413), istek başına ve bildirim başına en çok 5 vatandaş fotoğrafı; personelin çözüm
  öncesi/sonrası fotoğrafları ayrıca 5'er.
- **Metadata temizliği** (§10.2): yerel bir ayrıştırıcıyla (yerel ikili kütüphane yok) JPEG'de EXIF (GPS dahil), XMP, IPTC ve
  yorumlar; PNG'de metin/eXIf/zaman blokları; WebP'de EXIF/XMP silinir. Piksel verisine dokunulmaz. Konum yalnızca formdaki iğneden
  gelir. **EXIF yönü de silinir:** uygulamalar fotoğrafı dik (döndürülmüş piksellerle) yüklemeli.
- **Depolama:** S3 API (K-019), nesneler **özel**; okumak için 10 dakikalık imzalı bağlantı. Anahtar `complaints/{şikayet-id}/{uuid}.uzantı`
  — dosya adı ya da kişisel bilgi içermez. `STORAGE_DRIVER=disabled` iken yükleme 503 döner, şikayet fotoğrafsız gönderilebilir.
- **Sıra:** fotoğraflar önce doğrulanır (kötü dosya şikayet kaydı oluşturmaz); şikayet kaydedildikten sonra depolama hata verirse
  şikayet geçerli kalır, yanıtta `photoUploadFailed: true` döner ve uygulama `POST /complaints/{id}/photos` ile yeniden dener
  (çevrimdışı kuyruk, §9). Aynı Idempotency-Key ile tekrar, fotoğrafları yeniden yüklemez.
- **Virüs taraması (ClamAV):** her kayıt `scan_status=PENDING` başlar; tarama işi altyapı (kuyruk + ClamAV konteyneri) kurulunca
  eklenecek. O zamana kadar panel taranmamış fotoğrafı `scanStatus` ile gösterir; `INFECTED` olanlar hiç sunulmaz.
  Küçük önizleme (thumbnail) üretimi de aynı işe bırakıldı.
- Bağımlılık: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` (Apache-2.0).

### K-047 — Şikayet raporları ve dışa aktarma 🟡
- `GET /admin/complaint-reports/summary?from&to` (İstanbul günleri, dahil; varsayılan son 30 gün, en çok 366 gün): durum, konu,
  birim, mahalle dağılımı; çözülen sayısı; çözüm süresi (ortalama + medyan saat, gönderimden `resolved_at`'e); **SLA uyum oranı**
  (çözülenlerden SLA bitmeden çözülenlerin payı); şu an SLA'sı geçmiş açık bildirim; memnuniyet (adet, ortalama, 1-5 dağılımı).
  Belediye başkanına sunulacak haftalık/aylık özetin (§16) veri kaynağıdır.
- **Kapsam** gelen kutusuyla aynı (birim personeli kendi birimi, ADMIN hepsi); gizlenen (`HIDDEN`) bildirimler sayılmaz.
- **CSV dışa aktarma** (`export.csv`): Excel'in Türkçe ayarlarında doğrudan açılsın diye UTF-8 BOM + `;` ayırıcı; formül enjeksiyonuna
  karşı `= + - @` ile başlayan hücreler `'` ile etkisizleştirilir. **Şikayet metni, başlık, ad, telefon, konum içermez** (KVKK veri
  minimizasyonu); yalnızca takip no, tarih, konu, birim, mahalle, durum, öncelik, çözüm/SLA tarihi, puan, destek sayısı.
  Her dışa aktarma denetim kaydına yazılır. Satır sınırı 50.000.
- XLSX ve PDF rapor (§8.1) bu verinin üstüne panel tarafında üretilecek.

### K-048 — Vatandaş adına şikayet girişi (telefon / yüz yüze) 🟡
- §9 gereği uygulamayı kullanamayanlar için: personel `POST /admin/complaints` ile `channel=PHONE|WALK_IN` şikayet girer.
  Aynı kurallar geçerli (kategori, kurum yönlendirme, metin ön denetimi, SLA); Idempotency-Key personel başına tekildir.
- **Hesap açılmaz** (açık rıza uygulamada verilir): arayanın cep numarası etkin bir uygulama hesabına aitse şikayet o hesaba
  bağlanır ve vatandaş uygulamada takip eder; değilse ad ve telefon (sabit hat dahil) yalnızca geri arama için şikayette saklanır,
  vatandaş görünümünde ve dışa aktarmada **yer almaz**. Kimin girdiği (`entered_by_id`) ve kanal kaydedilir; giriş denetim kaydına yazılır.
- Çağrı merkezi/ön büro personeli hangi birime düşerse düşsün her konuda giriş yapabilir; şikayet kategorinin birimine gider.
- Saklama: hesapsız girişlerdeki ad/telefon, şikayet kayıtlarının saklama süresine tabidir (belediyeyle netleşecek, §10.1): `TODO(VERİ)`.
- Durum değişikliklerinde hesapsız vatandaşa SMS ile bilgi verilmesi SMS maliyeti nedeniyle şimdilik yok; belediye isterse eklenir.
### K-060 — Mobil çevrimdışı önbellek: önce anahtar-değer deposunda JSON 🟡
Nöbetçi eczane, pazar takvimi, acil numaralar ve muhtar rehberi gibi herkese açık, küçük listelerin son başarılı yanıtı
telefonda JSON olarak saklanır (`JsonCache`: Android SharedPreferences / iOS NSUserDefaults, kayıt zamanıyla birlikte).
İnternet yokken bu kopya "kaydedilme zamanı" ile gösterilir; eczane listesinde "şu an nöbetçi" ve "24 saatten eski" kontrolleri
telefonda **o anki saate göre yeniden hesaplanır** (kayıtlı liste gece yarısından sonra da doğru kalır).
- Gerekçe: veriler kişisel değil ve birkaç KB; Room (KMP) eklemek KSP + şema göçü getirir, Faz 1 için gereksiz.
- Kişisel veri (randevu, şikayet taslağı, offline kuyruk) bu depoya **konmaz**; Faz 2-3'te Room'a geçilir ve bu karar güncellenir.
- Şema değişince bozulan kayıt sessizce silinir, uygulama çökmez.

### K-061 — Mobil saat dilimi: kotlinx-datetime + Android desugaring ✅
Zamanlar UTC gelir, `Europe/Istanbul` ile gösterilir (CLAUDE.md §4). Türkiye 2016'dan beri sabit UTC+3 olsa da dilim sabit
yazılmaz, platformun tz verisinden okunur (kural değişirse işletim sistemi güncellemesiyle düzelir). kotlinx-datetime Android'de
`java.time` kullandığı ve minSdk 24 olduğu için `androidApp`'te core library desugaring açıldı (`desugar_jdk_libs`).

### K-062 — Hata ekranında "Telefonla ulaşın" → doğrulanmış numaralar listesi 🟡
CLAUDE.md §9 her hata ekranında telefon alternatifi ister. Belediye çağrı merkezi numarası henüz belediyeyle teyit edilmedi
(docs/VERI-KAYNAKLARI.md §4, `TODO(VERİ)`), bu yüzden uygulamaya sabit yazılmaz. "Telefonla ulaşın" düğmesi **Acil ve Önemli
Numaralar** ekranını açar: en üstte uygulamaya gömülü 112 kutusu (K-024, internet olmadan da görünür), altında API'den gelen
ve kaynağı/son kontrol tarihi kayıtlı numaralar (çevrimdışı kopyayla). Çağrı merkezi numarası doğrulanınca bu listeye panelden eklenir;
uygulama değişikliği gerekmez.

### K-063 — Mobil oturum ve "Tüm cihazlardan çıkış" 🟡
- Oturum gerektiren çağrılar `AuthorizedClient`'tan geçer: erişim jetonu eklenir, 401'de yenileme **tek bir `Mutex` arkasında
  bir kez** yapılır (docs/API.md); bekleyen istekler yeni jetonla tekrar dener. Yenileme reddedilirse (geçersiz/yeniden kullanılmış
  jeton, silinmiş hesap) cihazdaki oturum kapanır ve Profil giriş ekranına döner. Ağ hatasında oturum silinmez.
- **Eksik:** CLAUDE.md §5.3 "Tüm cihazlardan çıkış" için API'de uç yok (yalnızca `DELETE /me` tüm oturumları kapatıyor).
  Çalışmayan düğme gösterilmez; API'ye `POST /api/v1/auth/logout-all` (kullanıcının tüm yenileme jetonlarını iptal eder → 204)
  eklendiğinde Profil > Hesap bölümüne düğme konur. Backend tarafına iş olarak bırakıldı.
- "Verilerimi indir" (`GET /me/export`): dosyayı kaydetme/paylaşma platforma özgü (Android SAF / iOS paylaşım sayfası); ayrı dilimde.
### K-051 — Yerel bilgi uçları 🟡
Faz 1, CLAUDE.md §6.2, §6.6, §6.7. Kod: `apps/api/src/markets`, `apps/api/src/local-info`.
- **Semt pazarı:** Haftalık kural (`market_schedule`, 0 = Pazartesi) + gün istisnası (`market_schedule_exceptions`). Aynı güne birden çok
  mevsimlik kural düşerse **en son başlayan** geçerlidir. İstisna yalnızca var olan bir pazar gününü değiştirir (iptal / taşındı / saat
  değişti); takvimde olmayan bir günü pazar günü yapmaz. İptal edilen pazar listeden çıkmaz, `note` ile öne çıkan uyarı olarak gösterilir.
  Saat aralığı yarı açık: açılış dakikasında açık, kapanış dakikasında kapalı. Geçersiz saatli istisna yok sayılır, olağan saat kalır.
- **"Henüz eklenmedi" ile "bugün yok" ayrı:** Takvim panelden girilene kadar `configured: false` döner. Uygulama "Bugün pazar yok"
  demez, "Pazar takvimi henüz eklenmedi" der (CLAUDE.md §0.2). Takvimin kaynağı belediyedir (VERI-KAYNAKLARI §2, `TODO(VERİ)`).
- **Duyuru sırası:** ACİL → KESİNTİ → DUYURU → ETKİNLİK; tür içinde yeni olan önce. Bir etkinlik afişi kesinti uyarısını aşağı itmez.
- **Mahalle süzmesi:** `neighborhoodId` verilirse tüm ilçeye yönelik + o mahalleye yönelik duyurular gelir. Verilmezse (misafir ya da
  mahalle seçmemiş kullanıcı) **hepsi** gelir ve her duyuru hangi mahalleler için olduğunu söyler: mahallesini seçmemiş biri bir kesintiyi kaçırmasın.
  Bitmiş duyuru kimliğiyle açılabilir (eski bildirim bağlantıları), `active: false` işaretlidir.
- **Galeri:** `MEDIA_PUBLIC_BASE_URL` (env, http/https) ayarlanana kadar fotoğraflar `url: null` döner. Fotoğrafçı ve lisans her zaman yanıtta.
- Varsayım: belediyenin geri bildirimiyle (özellikle duyuru sırası ve mahalle süzmesi) değişebilir.

### K-052 — Ana sayfa özeti ✅
`GET /api/v1/home` bugünün pazarını, nöbetçi eczaneleri, en çok 3 duyuruyu ve galeriyi **tek istekte** verir (zayıf ağda tek gidiş-dönüş).
- Gündüz henüz nöbet başlamamışsa "şu an nöbetçi" listesi boştur; özet o zaman **bugün başlayan** nöbetleri verir (`mode: "date"`).
- Bir bölümün kaynağı hata verirse o bölüm `null` olur ve `unavailable` içinde adı geçer; diğer bölümler yine gelir (CLAUDE.md §9, çıkmaz sokak yok).
- Telefonda saklanan mahalle kimliği artık yoksa duyurular tüm ilçe için gelir, istek hata vermez.
- **Konum sunucuya gitmez:** "en yakın eczane" sıralamasını uygulama kendi konumuyla yapar (CLAUDE.md §10.1 veri minimizasyonu).
- Önbellek: `Cache-Control: public, max-age=60, stale-while-revalidate=300` + ETag. Diğer yerel bilgi uçları `max-age=300`.

### K-053 — Yerel bilgi depoları gerçek PostgreSQL'de ✅
Pazar ve yerel bilgi Prisma depoları `*.int.spec.ts` dosyalarında gerçek PostgreSQL'e karşı test edilir. Yöntem K-027'dir
(PR #40, `apps/api/src/testing/db.ts`): her test dosyası kendi geçici veritabanını açar, `prisma migrate deploy` uygular, sonunda siler.
Aynı dosyadaki testler arasında tablolar `testing/truncate.ts` ile boşaltılır.
- Bu makinede Docker yok: boş bir PGlite (`@electric-sql/pglite-socket`, 127.0.0.1) ile denendi. PGlite tek veritabanı sunar;
  "suite başına veritabanı" yerelde aynı veritabanına düşer, CI'daki PostgreSQL'de gerçekten ayrıdır. Yarış testleri yalnızca CI'da anlamlıdır.
- İlk bulgu: `announcements.target_neighborhood_ids` varsayılansızdı; boş bırakılınca NULL oluyor ve tüm ilçe duyuruları mahalle
  süzmesinde kayboluyordu. `@default([])` + eski satırları düzelten migration (20261208200000) eklendi.

### K-064 — Şikayet gönderimi için offline kuyruk (giden kutusu) 🟡
CLAUDE.md §9 ("hiçbir veri sessizce kaybolmasın") ve Faz 3 kabulü ("zayıf ağda gönderim kaybolmaz"):
- Gönderim **ağ hatasıyla** başarısız olursa bildirim telefonda "Gönderilmeyi bekliyor" olarak saklanır ve kullanıcıya açıkça
  gösterilir. Şikayet sekmesi her açıldığında ve "Şimdi gönder" ile yeniden denenir. Her bekleyen bildirim **ilk denemedeki
  `Idempotency-Key` ile** gönderilir: cevabı kaybolan bir gönderim sunucuda ikinci kayıt oluşturmaz.
- Sunucu reddederse (ör. konu başka kurumun, günlük sınır) bildirim kuyrukta "gönderilemedi" olarak kalır; kullanıcı silebilir.
  Sessizce silinmez.
- Saklama yeri: **güvenli depo** (Android Keystore ile şifreli / iOS Keychain), çünkü metin kişisel veri içerebilir (K-060:
  kişisel veri düz depoya konmaz). En çok 10 bekleyen bildirim. Çıkış yapınca kuyruk silinir (başka kullanıcının hesabına gitmesin).
- Arka planda (uygulama kapalıyken) gönderim Android WorkManager / iOS BGTaskScheduler ile ayrı dilimde; fotoğraflar da öyle.

### K-070 — Panel oturumu ve personel girişi arayüzü ✅
(K-070…K-079 panel arayüzü oturumuna ayrıldı.)
- **Jetonlar tarayıcı JavaScript'ine hiç girmez.** Panel (Next.js) API'ye kendi sunucusundan konuşur: tarayıcı yalnızca
  panelin `/bff/*` yollarını çağırır. Erişim, yenileme ve giriş adımı (challenge) jetonları `httpOnly`, `SameSite=Strict`
  çerezlerde; HTTPS'te `Secure` + `__Host-` ön eki (alt alan adı çerezi ezemez). XSS olsa bile jeton çalınamaz.
  Çerez ömürleri API'nin yanıtından: erişim çerezi jetondan 30 sn önce düşer, yenileme çerezi jetonla birlikte (12 saat, K-030).
- **CSRF:** her durum değiştiren `/bff/*` isteğinde (POST/PATCH/PUT/DELETE) `Origin` panelin kendi kökeni olmalı ve
  `x-csrf-token` başlığı `kt_csrf` çerezine eşit olmalı (double-submit; bu çerez okunabilir ama başka site okuyamaz).
  `SameSite=Strict` ek katmandır. Ters vekil arkasında köken `ADMIN_PUBLIC_ORIGIN` ile verilir.
- **Kapı ve sessiz yenileme `src/proxy.ts`'te** (Next 16'da `middleware` → `proxy`): giriş adımları dışındaki her sayfa ve
  `/bff/*` oturum ister; sayfalar `/login?next=…`'e yönlenir (`next` yalnızca aynı site yolu, açık yönlendirme yok).
  Erişim çerezi düşmüşse yenileme çerezi ile **jeton başına tek** yenileme yapılır; aynı anda gelen istekler aynı cevabı
  bekler ve 30 sn boyunca yeniden kullanır. Sebep: yenileme jetonu döner, eski jetonun ikinci kullanımı tüm oturum ailesini
  iptal eder (K-030). Bu kilit süreç içidir: panel birden çok kopyayla çalışırsa yük dengeleyicide oturum yapışkanlığı
  (sticky) gerekir ya da kilit Redis'e taşınır.
- **Giriş akışı:** e-posta + parola → ilk girişte karekod (SVG panel sunucusunda `qrcode` kütüphanesiyle üretilir; sır
  üçüncü taraf bir karekod servisine gitmez) + elle giriş anahtarı → ilk kod → 10 kurtarma kodu **bir kez** (kopyala /
  .txt indir / "kaydettim" onayı olmadan devam yok) → panel. Sonraki girişlerde 6 haneli kod ya da kurtarma kodu; kurtarma
  koduyla girilince kalan kod sayısı gösterilir. `mustChangePassword` olan hesap panelin hiçbir sayfasını göremez,
  parola değişimine yönlenir; değişince API tüm oturumları kapatır, panel çerezleri siler ve yeniden giriş ister.
- **Hata metinleri** API `code`'una göre panelde Türkçe (`src/lib/api/errors.ts`); bilinmeyen kodda API'nin `message`'ı.
- **Testler:** birim (çerez, CSRF, tek seferde yenileme, güvenli `next`, hata metinleri) + Playwright uçtan uca
  (`npm run test:e2e -w apps/admin`): üretim derlemesi + sahte API ile ilk giriş/TOTP kurulumu/kurtarma kodları/zorunlu
  parola değişimi/yenileme/CSRF/çıkış/kurtarma koduyla giriş. Sahte API `packages/api-contract/openapi.json`'daki
  şekillere göre yazıldı; gerçek API'ye karşı koşum Faz 5 yük/güvenlik testlerinde. Playwright projeye bağımlılık olarak
  eklenmedi (ortamdaki Chromium'la sürüm uyumu); CI'da e2e için ayrı iş gerekir.
- **API için not (API ajanına iletilecek, panel kodu değil):** panel API'yi kendi sunucusundan çağırdığı için API, bütün
  personel girişlerini panel sunucusunun IP'sinden görür; K-030'daki IP başına giriş sınırı (15 dk'da 30) o zaman tüm
  personeli birlikte sayar ve denetim kaydına yanlış IP yazılır. Panel gelen `x-forwarded-for` ve `user-agent`
  başlıklarını API'ye aynen iletir. Üretimde API'nin `TRUST_PROXY` ayarı (şu an tek atlama, `trust proxy = 1`) yük
  dengeleyici + panel zincirine göre ayarlanmalı ya da API panelden gelen istemci IP'sini ayrı, imzalı bir başlıkla almalı.
  `TODO`: dağıtım şeması (K-009) netleşince karar.

### K-071 — Panel iskeleti: rol bazlı menü ve `/bff/api` ✅
- **Menü = API'nin izin verdiği.** `src/lib/nav/menu.ts`'teki her girdinin rol listesi, o ekranın çağırdığı uçların
  `@StaffAuth` listesiyle aynı: randevu ve şikayet STAFF/UNIT_MANAGER/ADMIN/SUPER_ADMIN; kütüphane LIBRARY_STAFF + yöneticiler;
  eczane düzeltme CONTENT_EDITOR + yöneticiler; personel ve denetim kaydı yalnızca ADMIN/SUPER_ADMIN; Ana sayfa ve Hesabım herkese.
  Gizlemek güvenlik değil düzendir; yetki her istekte API'de denetlenir. Bilinmeyen rol (ör. vatandaş jetonu) menü görmez.
  Ekranı henüz yazılmamış girdi (`ready: false`) gösterilmez; boş sayfa yok.
- **Birim kapsamı:** birime bağlı roller (STAFF, UNIT_MANAGER, LIBRARY_STAFF, CONTENT_EDITOR) kenar çubuğunda kendi birimlerini
  görür (`GET /admin/units` kapsamlı döner); ADMIN/SUPER_ADMIN "Tüm birimler". Birim adı alınamazsa sayfa bozulmaz, not düşülür.
  CONTENT_EDITOR `GET /admin/units`'e yetkili değil (DESK listesi), birim adları onda gösterilmez.
- **`/bff/api/*` genel köprüsü:** tarayıcıdan gelen istek yalnızca `/api/v1/admin/<...>`'e iletilir; `admin/auth/*` ve
  vatandaş uçları 404 (oturum uçları yalnızca kendi `/bff/auth/*` yollarından, jetonu çerezde tutarak). `..`, boş ya da `/`
  içeren parça reddedilir. Gövde (JSON, multipart) ve yanıt (JSON, CSV, `content-disposition`) olduğu gibi geçer;
  `Idempotency-Key` iletilir. Oturumsuz istek yönlendirme değil 401 JSON alır.
- **Durumlar ve erişilebilirlik:** her panel sayfasında Türkçe yükleniyor iskeleti (`loading.tsx`), hata ekranı (tekrar dene +
  ana sayfa + destek numarası), bulunamadı ve yetkisiz ekranları; "İçeriğe geç" bağlantısı ilk odak; etkin menü
  `aria-current="page"`; telefon genişliğinde menü düğmesi `aria-expanded` ile, yatay kaydırma yok (e2e).
- **Hesabım:** e-posta/rol, parola değiştirme bağlantısı, kalan kurtarma kodu (3 ve altında uyarı), TOTP koduyla yeni kurtarma
  kodları (bir kez gösterilir).

### K-072 — Panel: personel ve rol yönetimi, denetim kaydı görüntüleyici ✅
- **Form yalnızca API'nin kabul edeceğini sunar** (`src/lib/staff/rules.ts`, K-030 kuralları): ADMIN rol listesinde yönetici
  rolleri yok; ADMIN yönetici hesabını, kimse kendi hesabını düzenleyemez (salt okunur + açıklama). Birim seçimi
  STAFF/UNIT_MANAGER/LIBRARY_STAFF için zorunlu, CONTENT_EDITOR ve yöneticilerde gizli. PATCH yalnızca değişen alanları
  gönderir (denetim kaydında gürültü olmasın). Son söz API'de.
- **Geçici parola bir kez gösterilir** (hesap açılışı ve "Geçici parola ver"); kopyala düğmesi, "yüz yüze ya da telefonla
  iletin" ve K-030'daki bilinen risk uyarısı. Parola, 2FA sıfırlama ve kilit açma satır içi onay ister (modal yok;
  klavye/ekran okuyucu sırası basit kalır).
- Durumlar ikon + metin rozetleri: Askıda, Kilitli, 2FA kurulmadı, Geçici parola, Etkin.
- **Denetim kaydı:** süzgeç (kişi, işlem kodu, kayıt türü/numarası, Istanbul günü aralığı → UTC sınırları) GET formu
  olarak adrese yazılır (paylaşılabilir bağlantı); anahtar sayfalama (`before`), 50'şer. İşlemi yapan kişinin adı personel
  listesinden; kaydı silinmiş kişi "bilinmeyen kullanıcı", `actorId` boş ise "Sistem". Değişiklik (`diff`) açılır JSON.
- **API eksikleri (API ajanına):** tek personel için GET ucu yok (ayrıntı sayfası listeyi çekip süzüyor; personel sayısı
  onlarla sınırlı olduğu için şimdilik yeterli). `GET /admin/staff` ve `/admin/audit-logs` yanıt şemaları OpenAPI'de yok
  (`packages/api-contract` boş 200 gösteriyor); panel tipleri servis koduna (`view()`, `auditLogs()`) bakılarak yazıldı —
  DTO'lar eklenince tipler sözleşmeden üretilmeli. Denetim kaydındaki IP panel üzerinden gelen işlemlerde panel sunucusunun
  IP'si olabilir (bkz. K-070 API notu).

### K-073 — Panel: nöbetçi eczane elle düzeltme ekranı ✅
`/content/pharmacies` (CONTENT_EDITOR, ADMIN, SUPER_ADMIN; K-050 uçları).
- **Gün bazlı:** seçilen günde (İstanbul) başlayan nöbetler; önceki/sonraki gün/bugün bağlantıları adreste (`?date=`).
  Saatler "08.12 18:30 → 09.12 08:30" biçiminde; gece yarısını geçen nöbette bitiş günü yazılır.
- **Kaynak kaydı salt okunur:** kaynaktan gelen nöbet ve eczanede düzenle düğmesi yok (yalnızca eczane gizlenebilir).
  Elle nöbet formunda "aynı saatte başlayan nöbet kaynağınkini devralır" açıklaması. Elle girilen nöbet düzeltilir ya da
  onayla silinir; eczane gizleme onay ister.
- **Saat girişi Türkiye saatiyle** (gün + saat alanları) → API'ye açık ofsetli zaman (`+03:00`, K-031). Bitiş başlangıçtan
  sonra ve en çok 48 saat kuralı API'ye gitmeden de denetlenir (aynı kural, `SHIFT_INVALID`). Varsayılan saat yazılmaz:
  nöbet saatleri değişken, uydurma varsayılan yok (§0.2); bitiş günü varsayılanı ertesi gün.
- Elle eczane: ad + adres + en az bir telefon zorunlu (her satıra bir numara, yinelenen atılır); koordinat isteğe bağlı,
  virgüllü ondalık kabul.
- Kayıtlar API tarafında denetim kaydına yazılır (K-050); panel ayrıca bir şey tutmaz.

### K-074 — Panel: randevu masası (günlük liste, check-in, telefonla randevu) ✅
`/appointments` ve `/appointments/phone` (STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN; birim kapsamı API'de, K-026). K-031/K-032 uçları.
- **Birim seçimi kapsamla sınırlı:** liste `GET /admin/units`'ten (API kapsamlı döner); adresteki kapsam dışı birim yok sayılır,
  ilk kapsam içi birime düşülür. LIBRARY_STAFF API'de masa rolü olsa da menüde Randevular yok; kütüphane ekranı ayrı (dilim 7).
- **Check-in:** tek alan. Karekod okuyucu (USB/Bluetooth, klavye gibi yazar ve Enter gönderir) `KESTELIM:APPT:…` içeriğini
  yazar → `{ qrPayload }` olduğu gibi API'ye. Vatandaşın söylediği 6 karakterlik kod ise önce bugünün listesinde aranır (büyük/küçük
  harf, boşluk önemsiz) → `{ appointmentId, code }`; eşleşme yoksa API'ye hiç gitmez (yanlış yazım denetim kaydında başarısız deneme
  olmasın). Başarıda alan temizlenir, odak geri gelir (sıradaki kişi). Kamera ile okuma yok: panel `Permissions-Policy: camera=()`
  gönderiyor; gerekirse ayrı karar (tablet kamerası + `BarcodeDetector`).
- Check-in yalnızca bugünün listesinde (API: `CHECKIN_WRONG_DAY`); başka gün liste görünür, doğrulama alanı yerine açıklama.
- **"Gelmedi"** yalnızca başlangıç saati geçmiş ve bekleyen randevuda, onayla (art arda gelmeme kısıtı uyarısıyla). **Birim iptali**
  vatandaşa iletilecek neden ister. Her işlemden sonra liste API'den yeniden okunur; `APPOINTMENT_NOT_ACTIVE` gelirse de yenilenir.
- **Telefonla randevu (§9):** hizmet + gün (bugünden ileri) → vatandaşın uygulamada gördüğü genel slot ucu (`GET /services/{id}/slots`,
  İstanbul günü) → dolu/kapalı/geçmiş saatler devre dışı ve metinle işaretli; gerekli belgeler gösterilir (vatandaşa okunur).
  Her deneme için bir `Idempotency-Key` (çift tıklama / cevabı kaybolan istek tek randevu); slot doldu/kapandı ise yeni anahtar
  (farklı slot = farklı istek, `IDEMPOTENCY_KEY_REUSED` olmasın). Sonuçta kod büyük yazılır, vatandaşa okunur.
- **Henüz yok (dilim 5b):** birim/hizmet/haftalık şablon yönetimi, slot üretimi, kapanış (toplu iptal). Ekran okuyucu için durumlar
  rozet + metin; liste kart düzeninde (telefon genişliğinde de okunur).
- **API notu:** `GET /admin/units/{id}/appointments` ve `/admin/units/{id}/services` yanıt şemaları OpenAPI'de yok (K-072 notu gibi);
  tipler servis koduna bakılarak yazıldı.

### K-075 — Panel: randevu ayarları (birim, hizmet, haftalık plan, kapanış) ✅
`/appointments/manage` ve `/appointments/manage/services/{id}` (UNIT_MANAGER kendi birimlerinde, ADMIN, SUPER_ADMIN; API'nin
MANAGERS listesi). STAFF yalnızca günlük listeyi görür; ayarlar bağlantısı ona gösterilmez, sayfa "yetkiniz yok" der. K-031/K-032 uçları.
- **Birim** ekleme/düzenleme yalnızca ADMIN/SUPER_ADMIN (API `POST/PATCH /admin/units`); birim müdürü bilgileri salt okunur görür.
  Adres/telefon için "bilginin kaynağı" alanı (§0.2); birim pasifleştirilince uyarı. Boşaltılan isteğe bağlı alan API'ye gönderilmez
  (boş metinle silinmesin diye); bir alanı silmek şimdilik mümkün değil.
- **Hizmet:** ad, açıklama, gerekli belgeler (her satıra bir; madde işareti ve yinelenen atılır, en çok 30 × 200 karakter), süre,
  randevulu/randevusuz, etkin. **Kurallar** (K-031 dokuz anahtar): boş alan = varsayılan (soluk yazılı) ve gövdeye konmaz; böylece
  varsayılan belediyeyle teyit edilip değiştiğinde onu hiç ezmemiş hizmetlere de yansır. Sınırlar API'deki `LIMITS` ile aynı.
- **Haftalık plan editörü:** satırlar kart (telefon genişliğinde ve büyük yazıda kullanılabilir), saatler SS:DD, gün 0=Pazartesi.
  Kaydetmeden önce API kuralları denetlenir (bitiş > başlangıç, aralık ≤ süre, kişi 1–500, geçerlilik tarihleri); satır başına
  "N aralık/gün · son X dk boş kalır" önizlemesi; aynı gün + saat + geçerlilik çakışması **uyarı** (API ilk satırı kullanır, hata değil).
  Kaydet tüm planı değiştirir (`PUT`); açılmış saatler ve randevular kalır — bu metinle söylenir.
- **Saatleri aç:** `POST …/slots/generate` (gün sayısı boşsa hizmetin `bookAheadDays`'i); gece işi de aynısını yapar.
- **Kapanış:** kapsam (tüm birim / tek hizmet), gün + isteğe bağlı saat (boş başlangıç = günün başı, boş bitiş = bitiş gününün sonu;
  Türkiye saati, +03:00). Geri alınamaz olduğu için tam aralık bir kez daha gösterilip onay istenir; sonuçta kapanan aralık ve iptal
  edilen randevu sayısı yazılır.
- **API eksikleri (API ajanına):** kapanışları listeleyen/geri alan uç yok (`GET/DELETE /admin/slot-exceptions`), panelde geçmiş
  kapanış görünmüyor; tek hizmet için admin GET yok (birimin listesi süzülüyor); hizmet adı çakışması `UNIT_NAME_TAKEN` döndürüyor
  (panel "Bu ad zaten kullanılıyor" diyor); birim/hizmet yanıt şemaları OpenAPI'de yok (K-072 notu).

### K-076 — Panel: şikayet gelen kutusu ve kayıt ekranı ✅
`/complaints` ve `/complaints/{id}` (STAFF, UNIT_MANAGER kendi birimlerinde; ADMIN, SUPER_ADMIN tümü). K-041…K-048 uçları.
- **Gelen kutusu:** API sırası (SLA'sı en yakın önce), 25'lik sayfalar. Süzgeçler (durum, öncelik, kategori, mahalle, yalnızca süresi
  aşılanlar, takip no/başlık araması) adres çubuğunda; geçersiz değer atılır (bozuk bağlantı 400 değil, süzgeçsiz liste). Kategori ve
  mahalle listeleri genel uçlardan (`/complaint-categories`, `/neighborhoods`). Satır kart düzeninde (telefon genişliği, büyük yazı).
- **Durum rozetleri** ikon + metin; SLA "Süre N sa aşıldı" / son 24 saatte "N sa kaldı" (saat yukarı yuvarlanır, "0 sa" yok).
- **Moderasyon kuyruğu ve gizlenenler** sekmesi yalnızca müdür ve üstüne (API de 403 veriyor); STAFF işaretli kaydı hiç görmez.
- **Kayıt ekranı:** açıklama, birim, sorumlu, SLA ve yükseltme, adres + OpenStreetMap bağlantısı, memnuniyet, fotoğraflar (yalnızca
  tarama sonucu CLEAN olan gösterilir; kısa ömürlü imzalı bağlantı), tüm zaman çizelgesi — iç kayıtlar ayrı renk + "İç kayıt (vatandaş
  görmez)" yazısı. Vatandaş iletişim bilgisi KVKK uyarısıyla (açılış API'de `COMPLAINT_VIEWED` denetim kaydı).
- **İşlemler** rol ve duruma göre: durum değişikliği yalnızca API'nin izin verdiği geçişler (complaint-status.ts aynası); çözüldü/
  reddedildi için vatandaşa açıklama zorunlu (API'ye gitmeden denetlenir). Yanıt şablonları (birim + ortak, kategoriye göre) durum
  açıklamasına ve yanıta eklenebilir, düzenlenebilir. İç not. Atama: STAFF/müdür "Bana ata / Atamayı kaldır"; yönetici birim
  personelinden seçer (`GET /admin/staff` yalnızca yöneticiye açık). Birime taşıma, öncelik, moderasyon (onayla / açıklamalı gizle,
  onaylı), yinelenen kaydı birleştirme müdür ve üstüne. Birleştirmede hedef takip no ile aranır (`kst 2026 12` gibi yazım kabul),
  kendisi seçilemez, kapanış onay ister. Her işlemden sonra sayfa API'den yeniden okunur; `COMPLAINT_STATE_INVALID` gelirse de.
- Dilim 2b (vatandaş adına kayıt, fotoğraf, rapor, şablonlar): K-077.
- **API eksikleri (API ajanına):** birim müdürünün kendi biriminin personelini listeleyeceği uç yok (müdür başkasına atayamıyor;
  yalnızca kendine); zaman çizelgesinde personel adı yok (`actorId` var, ad çözümlenemiyor); inbox/detail yanıt şemaları OpenAPI'de yok.

### K-077 — Panel: şikayet araçları (vatandaş adına kayıt, fotoğraf, rapor, şablon) ✅
`/complaints/new`, `/complaints/reports` (STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN), `/complaints/templates` (müdür ve üstü). K-044…K-048 uçları.
- **Vatandaş adına kayıt (§9):** kanal (telefon / yüz yüze), tür, kategori, başlık (5–120), açıklama (10–2000), mahalle, adres; geri
  dönüş için ad **ya da** telefon zorunlu (sabit hat da kabul: yalnızca geri arama için). Başka kurumun konusu olan kategori seçilince
  form yerine kurum + numara gösterilir, gönderilmez. Her deneme bir `Idempotency-Key`; çift tıklama tek kayıt. Yalnızca yanıtı
  kaybolan istek (ağ hatası) aynı anahtarla tekrarlanır, API'nin reddettiği istekten sonra yeni anahtar. Sonuçta takip no büyük yazılır.
- **Personel fotoğrafı:** çözüm öncesi/sonrası, bir seferde 1–5 görsel (JPEG/PNG/WebP/HEIC), her biri ≤ 8 MB — API sınırlarıyla aynı,
  yüklemeden önce denetlenir. Çok parçalı istek `/bff/api` köprüsünden olduğu gibi geçer (`bffUpload`, CSRF başlığıyla).
  Vatandaşa görünür olduğu ve EXIF'in sunucuda silindiği metinle söylenir. Reddedilen kayıtta ve birleştirilmiş kayıtta yükleme yok.
- **Rapor:** varsayılan son 30 gün; bitiş bugünden ileri olamaz, aralık en çok 366 gün, ters aralık düzeltilir. Özet kutuları (toplam,
  çözülen, süresinde çözülen %, süresi aşılmış açık, ortalama/ortanca çözüm süresi "2 gün 5 sa", memnuniyet) + durum/konu/birim/mahalle
  tabloları + puan dağılımı. Grafik yok: tablo ekran okuyucuyla okunur, yazdırılır. CSV bağlantısı aynı aralıkla `/bff/api` üstünden
  indirir (API'de `COMPLAINT_EXPORTED` denetim kaydı; metin ve kişisel veri yok).
- **Yanıt şablonları:** birim müdürü kendi birimlerine ekler/düzenler/arşivler (arşiv onaylı); ortak şablonlar (birim yok) yalnızca
  yöneticiye düzenlenebilir, müdüre salt okunur. Birim oluşturulduktan sonra değiştirilemez (API PATCH'te yok).
- **Bilinen sınır:** çok parçalı yükleme panel sunucusu üzerinden geçer; 5 × 8 MB tek istekte 40 MB'a varabilir — ters vekil/Next
  gövde sınırı üretimde buna göre ayarlanmalı (RUNBOOK'a eklenecek, `TODO`).

### K-078 — Panel: kütüphane görevlisi ekranları ✅
`/library`, `/library/resources`, `/library/rules` (LIBRARY_STAFF kendi kütüphanelerinde, ADMIN, SUPER_ADMIN). K-033 uçları.
- **Günün listesi:** anlık doluluk ("Şu an dolu masa: X / Y", genel doluluk ucundan), durum özeti (bekleniyor / içeride / bitti /
  gelmedi-serbest bırakıldı / iptal), rezervasyon kartları (saat, masa, bölge, ad, kod, giriş saati). Başka gün seçilebilir; giriş
  doğrulaması yalnızca bugün.
- **Kapıda giriş:** API yalnızca karekodla (`KESTELIM:LIB:1:…`) giriş alıyor. Okuyucunun yazdığı karekod olduğu gibi gider; ziyaretçinin
  söylediği 6 karakterlik kod bugünün bekleyen listesinde eşlenip karekod içeriğine çevrilir (yanlış yazım API'ye gitmez). Belediye
  randevusu karekodu (`KESTELIM:APPT:`) ayrıca uyarılır. Zaman penceresi (−5/+15 dk) API'de; panel metni açıklar.
- **Salon ve masalar:** tek kayıt ya da numaralı seri ("Masa" 1–20; basamak sayısı değişiyorsa 01…20, sıralama doğru olsun; en çok
  200). Tür, bölge, kat, kapasite, özellikler (priz, pencere kenarı, sessiz, bilgisayar, engelli erişimi — anahtarlar İngilizce büyük
  harf, metinler i18n). Silme yok: pasife alma onaylı; alınmış rezervasyonlar sürer.
- **Kurallar:** açılış/kapanış (24:00 kabul), saat adımı 15/30/60, sekiz sayısal kural API aralıklarıyla, tek seferlik süre ≥ adım,
  sınav dönemleri (tarih + isteğe bağlı farklı süreler, en çok 20). Hepsi API'ye gitmeden denetlenir, tümü birlikte kaydedilir.
- LIBRARY_STAFF menüsünde Randevular yok (K-074); kütüphane etkinlik kontenjanı (`feat/library-events`, K-037) main'de olmadığı için
  bu dilimde yok; içe aktarma (CSV/Excel) mevcut sistemin sağlayıcısı belli olunca (Açık Sorular).

