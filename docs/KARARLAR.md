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
| K-026 | 2026-12-08 | Eczane verisinde elle düzeltme: kaynak verisi kaynağındır, personel nöbeti devralır | ✅ |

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

**Uygulama (2026-12-08, `src/staff/`):**
- **Hesap açma davetle:** `npm run staff:invite -- --email … --name … --role …` hesabı açar (ya da mevcut hesabın parolasını,
  doğrulama uygulamasını ve oturumlarını sıfırlar) ve tek kullanımlık kurulum kodunu bir kez yazar (72 saat geçerli, veritabanında
  yalnızca özeti). Personel `POST /admin/auth/enroll` ile QR'ı alır, `enroll/confirm` ile parolasını ve ilk kodu girip oturum açar.
  Panelin kendi kullanıcı yönetimi ekranı gelince betik yalnızca ilk yönetici için kalır.
- **Giriş iki adım, her seferinde:** `POST /admin/auth/login` (e-posta + parola) 5 dk geçerli ara jeton verir, oturum vermez;
  `login/totp` kodu doğrular ve oturum açar. "Bu cihazı hatırla" yok. Ara jeton erişim jetonundan türetilmiş ayrı anahtarla
  imzalanır, erişim jetonu yerine geçemez.
- **Parola:** scrypt (node:crypto, N=2^17, r=8, p=1; OWASP asgarisi), parametre yükselirse girişte yeniden özetlenir.
  Kural: en az 12 karakter, yaygın/tekrarlı parola ve e-postanın kendisi yasak (NIST 800-63B; karmaşıklık kuralı yok).
- **TOTP:** RFC 6238 (SHA-1, 30 sn, 6 hane; Google/Microsoft Authenticator uyumlu), ±1 adım saat kayması. Her kod bir kez
  kabul edilir (son kabul edilen adım saklanır). Tohum AES-256-GCM ile şifreli saklanır, anahtar `TOTP_ENCRYPTION_KEY`'den.
- **Kilitleme:** art arda 5 hatalı parola ya da kod → hesap 15 dk kilit. Bilinmeyen e-posta, yanlış parola, yanlış kod ve kilit
  aynı yanıtı alır (`STAFF_LOGIN_FAILED`); bilinmeyen e-postada da parola özeti hesaplanır (süre farkı e-postayı ele vermesin).
- **Oturum ayrımı:** jetonda `scp` (citizen/staff) alanı, refresh jetonunda `scope` sütunu. Vatandaş jetonu (rolü ne olursa olsun)
  panel uçlarını açmaz, refresh jetonları yalnızca kendi kapısında yenilenir. Personel refresh jetonu 12 saat (`STAFF_REFRESH_TOKEN_TTL_HOURS`).
- **Yetki:** `StaffGuard` her istekte kullanıcıyı veritabanından okur: askıya alınan ya da rolü düşürülen kişi jeton süresini
  beklemeden dışarıda kalır. `@StaffRoles(...)` uç bazında rol sınırlar; SUPER_ADMIN her yerden geçer.
- **Denetim:** davet, kurulum, giriş, başarısız giriş (nedeniyle) ve kilitlenme `audit_logs`'a yazılır. Parola, kod, tohum ve
  bilinmeyen e-posta adresleri yazılmaz.
- **Personel hesabı ayrı kullanıcı satırıdır:** `users.phone_e164` artık boş olabilir. Aynı kişinin vatandaş hesabı (telefon) ile
  personel hesabı (e-posta) birleşmez.
- **Yeni ortam değişkenleri** (`.env.example`'a eklenmeli, bu oturumda dosyaya erişim izni yoktu):
  `TOTP_ENCRYPTION_KEY` (32 bayt base64, `openssl rand -base64 32`; staging/production'da zorunlu, geliştirmede yoksa
  `JWT_ACCESS_SECRET`'tan türetilir ve uyarı yazılır), `STAFF_REFRESH_TOKEN_TTL_HOURS` (varsayılan 12, en çok 168).
- **Kalan:** `/admin/*` için IP başına istek sınırı (Redis gelince; şimdilik hesap kilidi var), panelde (Next.js) giriş ve kurulum
  ekranları; refresh jetonunun panelde httpOnly çerezde tutulması (panel sunucusu üzerinden) o ekranlarla birlikte gelecek.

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
  Bu yüzden `ios.yml` yalnızca `apps/mobile/**` değişen push'larda çalışır. Kota sorun olursa: iOS işi yalnızca PR'da/main'de, ya da self-hosted Mac.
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

### K-026 — Eczane verisinde elle düzeltme ✅
Panel uçları `/api/v1/admin/pharmacies` ve `/api/v1/admin/pharmacy-shifts` (CONTENT_EDITOR, ADMIN). Kural: **kaynaktan gelen veri
kaynağındır**; personel kaynağı ezmez, gerektiğinde nöbeti devralır.
- Kaynakta olmayan eczane elle eklenebilir ve düzenlenebilir. Kaynaktan gelen eczanenin adı/adresi/telefonu panelden
  değiştirilemez (bir sonraki okumada geri yazılırdı; hata Eczacı Odası'na bildirilir). Ama **gizlenebilir** (`active=false`);
  kaynak okuması bu alana dokunmaz.
- Elle nöbet: kaynak çöktüğünde ya da yanlış olduğunda girilir. Aynı eczane + aynı başlangıçta kaynaktan gelmiş bir nöbet varsa
  elle giriş onu **devralır** (kaynak MANUAL olur, kaynağın söylediği saat denetim kaydında kalır) ve kaynak okuması artık ona
  dokunmaz. Aynı yerde zaten elle girilmiş nöbet varsa üzerine yazılmaz (`SHIFT_CONFLICT`); düzenlenir.
- Yalnızca elle girilmiş nöbetler düzenlenir/silinir. Saatler açık saat dilimiyle gelir (`2026-12-08T18:30:00+03:00`);
  nöbet en çok 48 saat, başlangıç bugünden en çok 31 gün önce / 366 gün sonra (yanlış yıl gibi yazım hatalarını yakalar).
  Koordinatlar Türkiye sınırları dışındaysa reddedilir (enlem/boylam yer değiştirmesini yakalar).
- Her değişiklik ve denetim kaydı **aynı veritabanı işleminde** yazılır: kayıtsız değişiklik olmaz. Kayıtta önceki ve sonraki
  değer bulunur.
- Elle değişiklik herkese açık listedeki "veri tarihi"ni günceller; uygulama en geç 5 dk (önbellek) sonra görür.
