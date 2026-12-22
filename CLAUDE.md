# KESTELİM — Kestel (Bursa) Hemşehri Mobil Uygulaması
## Claude Code Proje Brief'i (CLAUDE.md olarak kullanılabilir)

> Bu dosya projenin tek doğruluk kaynağıdır. Claude Code her oturumun başında bu dosyayı okumalı, her fazın sonunda "Faz Durumu" bölümünü (en alta) güncellemelidir.

---

## 0. Claude Code İçin Çalışma Kuralları (ÖNCE OKU)

1. **Faz faz ilerle.** Bir fazı bitirmeden sonrakine geçme. Her faz sonunda: testler yeşil, uygulama derlenir, README güncel, "Faz Durumu" güncel.
2. **Uydurma veri yok.** Eczane, pazar yeri, birim, telefon, adres verisi gerçek kaynaktan gelmeli. Gerçek veri bulunamayan yerde `TODO(VERİ)` işaretle, sahte veriyi yalnızca `seed/dev` ortamında ve `[ÖRNEK]` etiketiyle kullan. Production'a sahte veri girmesi **kabul edilemez**.
3. **Sır yok.** API anahtarı, SMS sağlayıcı şifresi, DB şifresi, keystore repoya girmez. `.env.example` tut, gerçek değerler ortam değişkeni / secret manager'da olur.
4. **Emin olmadığın bir iş kararı varsa** (ör. belediyenin hangi birimleri var, randevu süreleri) varsayım yapıp `docs/KARARLAR.md` dosyasına yaz ve ilerle; kullanıcıya sor yalnızca geri dönülemez ya da maliyetli kararlarda.
5. **Her özellik için test yaz** (birim + entegrasyon). Randevu çakışması, OTP, yetkilendirme, KVKK silme akışı için test zorunlu.
6. **Küçük, anlamlı commit'ler.** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).
7. **Türkçe arayüz, İngilizce kod.** Kod, değişken, commit İngilizce; kullanıcıya görünen tüm metinler Türkçe ve `strings.xml` / i18n dosyalarında (hard-code metin yok).
8. **Erişilebilirlik ve yaşlı kullanıcı** önceliklidir (bkz. §9).
9. **Ölçek varsayımı:** İlçe nüfusu ~70.000. Hedef: 25.000 aylık aktif kullanıcı, 3.000 eşzamanlı kullanıcı tepe yükü (sabah randevu açılışı, pazar günü, afet/duyuru anı). Tasarımı buna göre yap (bkz. §11).
10. **Paralel ajan kuralları (birden çok Claude oturumu aynı anda çalışır — yerel ve bulut).**
    - İşe başlamadan: `git fetch origin main` ve açık PR'ları listele (`gh pr list --state open` ya da `gh api repos/mubinaktas/kestelim/pulls`). Açık bir PR'ın kapsadığı işe **başlama**; başka bir iş seç.
    - İşi sahiplen: ilk commit'ten hemen sonra **taslak (draft) PR** aç; başlık fazı ve kapsamı söylesin (ör. `Faz 1: semt pazarı API`). Böylece diğer ajanlar o işi görür.
    - `docs/KARARLAR.md`'ye yeni K-numarası vermeden önce açık PR'larda kullanılan numaralara bak; aynı numarayı iki PR kullanmasın.
    - Küçük PR'lar. Dalı güncel tutmak için `main`'i dala **merge et** (zorla gönderme yasak olduğundan gönderilmiş dalda rebase yapma); Prisma migration çakışırsa migration'ı yeniden üret.
    - **PR birleştirmek kullanıcının işidir.** Ajan PR açar, CI'ı yeşile getirir ve PR'ın incelemeye hazır olduğunu yazar; kendi PR'ını ya da başkasınınkini birleştirmez, uzak dal silmez.
    - Kullanıcıyı bekleme: iş kararlarını `docs/KARARLAR.md`'ye yazıp ilerle; dış teyit gerektiren her şeyi `TODO(VERİ)` / Açık Sorular'a ekle ve sıradaki işe geç. İstisna (§0.4): geri dönülemez ya da para harcatan kararlar, PR birleştirme ve izin/ayar değişiklikleri kullanıcıya sorulur. Bir faz bittiğinde §19'u güncelle ve bir sonraki faza geç.
    - `.claude/settings.json` ortak izin listesidir ve **ajanlar bu dosyayı değiştirmez** (değişiklik yalnızca kullanıcının onayladığı bir PR ile yapılır). Listede engelli olanlar: zorla gönderme ve uzak dal silme, PR birleştirme, depo/sır/kimlik ayarı değiştiren `gh` komutları, `.env` ve imza anahtarlarını okuma, izin dosyasını ve `.git/hooks`'u değiştirme. `curl` ve rastgele `npx`/`node -e` listede yok: gerekirse izin istenir.

---

## 1. Proje Özeti

**KESTELİM**, Bursa'nın Kestel ilçesinde yaşayan vatandaşların tek uygulamadan:

- Belediye birimlerinden **randevu alması**,
- Belediyeye **şikayet / talep / öneri** iletmesi ve süreci **takip etmesi**,
- Güncel **nöbetçi eczaneleri** görmesi,
- Hangi gün **hangi mahallede semt pazarı** kurulduğunu görmesi,
- **Duyuru, etkinlik, kesinti, acil numara** gibi yerel bilgilere ulaşması

için tasarlanmış, **gerçek veriyle çalışan** bir mobil uygulamadır (**Android + iOS**, tek ortak Kotlin Multiplatform kod tabanı). Uygulama ayrıca belediyeye satılabilir bir ürün olarak konumlandırılacaktır; bu yüzden **belediye personeli için web yönetim paneli** de projenin ayrılmaz parçasıdır.

### Ürün Hedefleri
| Hedef | Ölçüt |
|---|---|
| Vatandaş zaman kazansın | Randevu alma ≤ 5 dokunuş, ≤ 60 sn |
| Şikayet kaybolmasın | Her şikayetin takip no'su, durum geçmişi, SLA'sı olsun |
| Veri güvenilir olsun | Nöbetçi eczane verisi her gün otomatik güncellensin; eski veri açıkça işaretlensin |
| Belediye ikna olsun | Panelde raporlama: kaç şikayet, ortalama çözüm süresi, memnuniyet |
| 70K nüfusa yetsin | Yük testinden geçmiş, ölçeklenebilir, KVKK uyumlu |

### Kapsam Dışı (şimdilik)
- Online ödeme / vergi borcu sorgulama (Faz 5+ opsiyonel; belediye otomasyon entegrasyonu gerekir)
- Belediye otomasyon sistemiyle derin entegrasyon (arayüz hazır bırakılır, bkz. §8.6)

---

## 2. Kullanıcı Tipleri (Roller)

| Rol | Açıklama | Platform |
|---|---|---|
| `CITIZEN` | Kestel sakini / ziyaretçi vatandaş | Mobil uygulama (Android / iOS) |
| `GUEST` | Girişsiz kullanıcı: eczane, pazar, duyuru, rehber görebilir | Mobil uygulama (Android / iOS) |
| `STAFF` | Birim personeli: kendi birimine ait randevu/şikayetleri yönetir | Web panel |
| `UNIT_MANAGER` | Birim müdürü: personel atar, birim raporlarını görür | Web panel |
| `CONTENT_EDITOR` | Duyuru, etkinlik, pazar takvimi, galeri yönetir | Web panel |
| `ADMIN` | Belediye bilgi işlem: kullanıcı, rol, sistem ayarları | Web panel |
| `SUPER_ADMIN` | Geliştirici (sen): tüm sistem, denetim kayıtları | Web panel |

Yetkilendirme **RBAC + birim bazlı kapsam** (STAFF yalnızca kendi birimini görür) olmalı; her endpoint'te sunucu tarafı doğrulama şart.

---

## 3. Teknoloji Mimarisi (Öneri — gerekçeleriyle)

### 3.1 Mobil uygulama (Android + iOS) — Kotlin Multiplatform
- **Kotlin Multiplatform + Compose Multiplatform** (Material 3), MVVM + Clean Architecture. Arayüz, ViewModel'ler, iş kuralları, ağ ve testler ortak kodda (`commonMain`); platforma özgü olan yalnızca giriş noktası, güvenli saklama, bildirim ve harita/izin köprüleri (bkz. `docs/KARARLAR.md` K-021)
- **Ktor** (Android: OkHttp, iOS: Darwin motoru) + **Kotlinx Serialization**, elle bağımlılık (`AppContainer`), **Room** (KMP; offline cache), **DataStore**, arka plan işleri Android'de **WorkManager** / iOS'ta BGTaskScheduler, **Coil 3** (görseller), **Navigation Compose** (JetBrains KMP sürümü)
- **Firebase Cloud Messaging** (push; iOS'ta APNs üzerinden), **Firebase Crashlytics** (çökme izleme)
- Harita: **OpenStreetMap (MapLibre)** tercih edilir (maliyetsiz, iki platformda var); "Yol tarifi al" Android'de Google/Yandex Haritalar intent'i, iOS'ta Apple Haritalar bağlantısı
- Android minSdk 24 (Android 7.0), **iOS 15+** — yaşlı kullanıcıların eski cihazları düşünülerek; targetSdk güncel Play gereksinimi
- Tek Gradle projesi ve version catalog (`libs.versions.toml`); iOS kabuğu `iosApp` (Xcode projesi XcodeGen ile üretilir). Mac olmadan iOS derlemesi CI'da (macOS runner) yapılır
- Ürün tipleri: `debug`, `staging`, `release` (farklı API URL'leri)

### 3.2 Backend
- **NestJS (TypeScript)** + **PostgreSQL** + **Prisma** + **Redis** (cache, rate-limit, kuyruk) + **BullMQ** (zamanlanmış işler: eczane scraper, hatırlatma, SLA kontrolü)
- REST API, **OpenAPI/Swagger** otomatik dokümantasyon, versiyonlu (`/api/v1`)
- Kimlik doğrulama: **JWT (kısa ömürlü access) + refresh token rotasyonu**, cihaz bazlı oturum
- Dosya depolama: S3 uyumlu nesne depolama (MinIO veya Türkiye'deki bulut sağlayıcı)
- Docker Compose (dev) + üretimde container tabanlı dağıtım
- **Hosting: Türkiye'de veri merkezi** (KVKK / kamu algısı için önemli; belediyeye satışta güçlü argüman). Sağlayıcı seçimi `docs/KARARLAR.md`'ye yazılsın.

### 3.3 Yönetim paneli (belediye personeli için)
- **Next.js (React) + TypeScript + Tailwind + shadcn/ui**
- Tablo, filtre, dışa aktarma (CSV/XLSX), grafik raporlar, rol bazlı menü

### 3.4 Repo yapısı (monorepo)
```
kestelim/
├── apps/
│   ├── mobile/             # Kotlin Multiplatform: composeApp (ortak kod) + androidApp (Android giriş noktası) + iosApp (iOS kabuğu)
│   ├── api/                # NestJS backend
│   └── admin/              # Next.js yönetim paneli
├── packages/
│   └── api-contract/       # OpenAPI şeması / paylaşılan tipler
├── infra/
│   ├── docker/             # docker-compose.dev.yml, prod compose
│   ├── ci/                 # GitHub Actions
│   └── monitoring/         # Prometheus/Grafana/Uptime ayarları
├── docs/
│   ├── KARARLAR.md         # Mimari/iş kararları günlüğü
│   ├── VERI-KAYNAKLARI.md  # Her gerçek veri kaynağı: URL, lisans/izin, güncelleme sıklığı
│   ├── KVKK/               # Aydınlatma metni, gizlilik politikası, saklama politikası
│   ├── API.md
│   └── RUNBOOK.md          # Olay müdahale, yedekten dönme, SMS kesintisi planı
├── seed/                   # Yalnızca dev/staging örnek veri
└── CLAUDE.md               # Bu dosya
```

---

## 4. Veri Modeli (PostgreSQL — ana tablolar)

> Tüm tablolarda: `id (UUID)`, `created_at`, `updated_at`, gerekirse `deleted_at` (soft delete). Zaman damgaları UTC saklanır, arayüzde `Europe/Istanbul` gösterilir.

**Kimlik / kullanıcı**
- `users` (phone_e164 UNIQUE, full_name, neighborhood_id, role, status, notif_prefs JSON, kvkk_consent_at, kvkk_version, last_login_at)
- `devices` (user_id, fcm_token, platform, app_version, last_seen_at)
- `otp_requests` (phone, code_hash, expires_at, attempts, ip, created_at) — kod **hash'li** saklanır
- `refresh_tokens` (user_id, device_id, token_hash, expires_at, revoked_at)
- `neighborhoods` (ad, muhtar_adi, muhtar_tel, muhtar_adres, geo)

**Belediye yapısı**
- `units` (ad, açıklama, adres, geo, telefon, çalışma saatleri JSON, kapasite ayarları)
- `services` (unit_id, ad, açıklama, gerekli_belgeler[], süre_dk, randevu_gerekli bool, aktif)
- `staff_members` (user_id, unit_id, rol)

**Randevu**
- `appointment_slots` (service_id, starts_at, ends_at, capacity, booked_count) — **UNIQUE(service_id, starts_at)**
- `appointments` (user_id, slot_id, service_id, status [`BOOKED, CANCELLED_BY_USER, CANCELLED_BY_UNIT, COMPLETED, NO_SHOW`], code (kısa doğrulama kodu), qr_payload, note, created_at, cancelled_at, reminder_sent_at)
- `slot_exceptions` (tatil/izin/toplantı nedeniyle kapalı günler)
- `resources` (unit_id, type [`DESK, ROOM, EVENT`], name, floor, capacity, features[], layout_x/layout_y (koltuk haritası), active) — kütüphane masa/oda/etkinlik için; `appointment_slots.resource_id` nullable
- `library_rules` (unit_id, max_hours_per_day, checkin_grace_min, noshow_penalty_rules JSON, exam_period_ranges JSON)
- `appointment_checkins` (appointment_id, checked_in_at, method [`QR, STAFF`], staff_id)
- `external_sync_state` (system [`LIBRARY_LEGACY`], last_sync_at, cursor, status, error) — mevcut kütüphane sistemiyle senkron izleme

**Şikayet / talep**
- `complaints` (tracking_no UNIQUE (ör. `KST-2026-000123`), user_id, category_id, title, description, status, priority, unit_id, neighborhood_id, geo, address_text, is_anonymous_public bool, sla_due_at, resolved_at, satisfaction_score, satisfaction_note, duplicate_of)
- `complaint_categories` (ad, varsayılan_unit_id, sla_saat, ikon)
- `complaint_media` (complaint_id, file_key, mime, size, thumb_key, scan_status)
- `complaint_events` (complaint_id, actor_id, type [`CREATED, ASSIGNED, STATUS_CHANGED, COMMENT, ESCALATED, REOPENED`], payload JSON, visible_to_citizen bool)
- Durum akışı: `RECEIVED → TRIAGED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED` (+ `REJECTED`, `REOPENED`)

**Yerel bilgi (gerçek veri)**
- `pharmacies` (ad, adres, tel, geo, neighborhood_id, resmi_kaynak_id)
- `pharmacy_duty_days` (pharmacy_id, date, starts_at, ends_at, source, fetched_at, source_hash)
- `markets` (ad, mahalle, adres, geo, açıklama, foto)
- `market_schedule` (market_id, weekday 0-6, açılış, kapanış, aktif_from, aktif_to) + `market_schedule_exceptions` (bayram, hava, yol çalışması nedeniyle iptal/taşınma)
- `announcements` (başlık, gövde, tür [`DUYURU, KESINTI, ETKINLIK, ACIL`], yayın_başlangıç/bitiş, hedef_mahalleler[], push_gönderildi)
- `events` (başlık, mekan, geo, başlangıç, bitiş, afiş)
- `poi` (önemli yerler: hastane, sağlık ocağı, okul, cami, park, otogar, kamu kurumları; kategori, geo, tel, saat)
- `emergency_contacts` (ad, numara, kategori, sıra)
- `gallery_photos` (dosya, başlık, çekim_yeri, fotoğrafçı, lisans/izin durumu, kaynak, aktif, sıra, geo)
- `surveys`, `survey_questions`, `survey_answers` (anket modülü)

**Sistem**
- `audit_logs` (actor_id, action, entity, entity_id, diff JSON, ip, user_agent) — **silinemez/değiştirilemez** (append-only)
- `data_source_runs` (kaynak, başladı, bitti, durum, kayıt_sayısı, hata) — scraper sağlık izleme
- `feature_flags`, `app_config` (zorunlu minimum sürüm, bakım modu mesajı)

---

## 5. Kimlik Doğrulama ve Hesap Güvenliği

### 5.1 Giriş yöntemi — Telefon + SMS OTP (birincil)
- Vatandaş telefon numarasını girer → 6 haneli OTP SMS ile gelir → doğrulanır → hesap açılır.
- **TC Kimlik No ilk sürümde toplanmaz.** Sebep: KVKK veri minimizasyonu + ihtiyaç doğduğunda (ör. belirli randevular) o işleme özel, açık rızayla ve şifreli alınır. Gerekirse alan-seviyesi şifreleme (AES-256-GCM, anahtar KMS/secret'ta).
- OTP: 5 dk geçerli, 5 deneme hakkı, numara başına saatte 5 istek, IP başına rate-limit, kod hash'li saklama, aynı kodu tekrar kullanamama.
- SMS sağlayıcısı soyutlanır (`SmsProvider` arayüzü): Netgsm / İleti Merkezi / Verimor gibi Türk sağlayıcılardan biri **adapter** olarak takılır; test ortamında `ConsoleSmsProvider`.
- **SMS maliyeti ve kesintisi planı:** OTP başına maliyet hesabı `docs/KARARLAR.md`'de olsun; sağlayıcı kesintisinde ikinci sağlayıcıya otomatik geçiş (fallback) tasarla.
- Sahte hesap / SMS bombalama koruması: cihaz parmak izi, Play Integrity API (Android) / App Attest (iOS) doğrulaması, CAPTCHA benzeri risk skoru (opsiyonel).

### 5.2 e-Devlet ile Giriş (Faz 5 — belediye ile birlikte)
- e-Devlet Kapısı entegrasyonu kurum başvurusu gerektirir; belediye adına yapılır. Mimari, `AuthProvider` arayüzüyle buna **hazır** bırakılır, şimdi uygulanmaz.

### 5.3 Oturum
- Access token 15 dk, refresh token 30 gün (rotasyonlu, çalınma tespitinde tüm aileyi iptal et).
- Biyometrik kilit (opsiyonel, uygulama içi ayar).
- "Tüm cihazlardan çıkış" ve "Hesabımı sil" (§10).

---

## 6. Uygulama Ekranları ve Akışlar (Android + iOS)

### 6.1 Navigasyon (alt çubuk, 5 sekme)
1. **Ana Sayfa** — manzara hero görseli, hızlı eylemler, bugünün özeti
2. **Randevu**
3. **Şikayet / Talep**
4. **Hizmetler** (eczane, pazar, duyuru, rehber, etkinlik, harita)
5. **Profil**

### 6.2 Ana Sayfa
- Üstte **Kestel manzara fotoğrafı** (günün fotoğrafı, yavaş geçişli galeri; fotoğrafçı adı + yer adı alt yazı olarak görünür).
- "Bugün" kartı: **bugün pazar nerede**, **bugün nöbetçi eczaneler (en yakın 2)**, hava durumu (günlük), aktif duyuru/kesinti uyarısı.
- Hızlı eylem ikonları: Randevu Al · Şikayet Yaz · Nöbetçi Eczane · Pazar Yeri · Acil Numaralar · Duyurular.
- Aktif randevum / açık şikayetim özet şeridi (girişliyse).
- Girişsiz kullanıcı da ana sayfayı ve bilgi modüllerini kullanabilir; randevu ve şikayette giriş istenir ("giriş duvarı" yalnızca gerektiğinde).

### 6.3 Randevu Modülü
**Akış:** Birim seç → Hizmet seç → (gerekli belgeler listesi gösterilir) → Gün seç → Saat seç → Özet/onay → Randevu kodu + QR.
- Müsait olmayan günler/saatler gri; kapasite bittiyse "Dolu" etiketi.
- **Çift rezervasyon asla olmamalı:** sunucuda veritabanı transaction'ı + `SELECT ... FOR UPDATE` veya atomik `booked_count < capacity` güncellemesi; idempotency-key ile çift dokunuş korunması.
- Kullanıcı başına kısıtlar (ör. aynı hizmet için aynı anda en fazla 1 aktif randevu; günde en fazla N randevu; art arda "gelmedi" (no-show) sonrası geçici kısıt) — ayarlanabilir.
- İptal / değiştirme (randevudan en az X saat önce; X ayarlanabilir).
- **Hatırlatma push'u:** 1 gün önce ve 2 saat önce (FCM/APNs + cihazda zamanlanmış yerel bildirim; kullanıcı kapatabilir).
- Randevu kartı: QR kod, adres, haritada göster, yol tarifi, "Takvime ekle" (.ics).
- Birim personeli QR'ı panelden/okuyucuyla doğrulayıp `COMPLETED` yapar.
- Belediye tatilleri, resmi bayramlar, birim izinleri `slot_exceptions` ile kapanır; açılmış randevular için etkilenen vatandaşlara otomatik bildirim + yeniden planlama önerisi.
- Boş slot üretimi: birim/hizmet için "haftalık şablon" → sistem N hafta ilerisini otomatik üretir (cron).

#### 6.3.1 Kestel Kütüphanesi Randevu Sistemi (ENTEGRE MODÜL)
Kestel'deki halk/belediye kütüphanesinin mevcut randevu sistemi KESTELİM'in içine alınacaktır. Kütüphane, genel randevu modülünden farklı olarak **kaynak (resource) bazlı** rezervasyon yapar; bu yüzden genel `appointments` altyapısı **kaynak türü** ile genişletilir.

**Kullanıcıya sunulacak kütüphane hizmetleri (Faz 0'da mevcut sistemle birebir doğrulanacak):**
- Çalışma masası / koltuk rezervasyonu (salon, masa no, saat aralığı; sınav dönemlerinde yoğun)
- Sessiz çalışma odası / grup çalışma odası (kapasite, saat bloğu)
- Kitap ayırtma / ödünç alma-iade randevusu (opsiyonel)
- Kütüphane etkinlikleri (çocuk atölyesi, kitap okuma, söyleşi) için kontenjanlı kayıt
- Üyelik başvurusu / kart randevusu

**Tasarım:**
- Kütüphane `units` içinde bir birimdir; salonlar/masalar/odalar `resources` tablosunda tutulur (`unit_id, type [DESK, ROOM, EVENT], name, floor, capacity, features[] (priz, pencere, sessiz), active`). Slot'lar `resource_id` ile bağlanır (`appointment_slots.resource_id` nullable; kütüphane için dolu).
- **Koltuk haritası ekranı:** salon planı üzerinde boş/dolu masalar, saat seçimi (ör. 2 saatlik bloklar), "bana en uygun masa" önerisi.
- Kütüphane kuralları ayarlanabilir: kullanıcı başına günlük en fazla N saat, ardışık uzatma, **check-in zorunluluğu** (QR ile randevu saatinden sonraki ilk 15 dk içinde giriş yapılmazsa rezervasyon otomatik serbest kalır), no-show sonrası geçici kısıt, sınav dönemi özel kuralları.
- Giriş/çıkış QR doğrulama (kütüphane görevlisi paneli veya kapıdaki tablet).
- **Mevcut sistemle ilişki (Faz 0'da karar verilecek, `KARARLAR.md`'ye yazılacak):**
  (a) Mevcut sistem API/veri dışa aktarma sunuyorsa → `LibraryIntegration` adapter'ı ile çift yönlü senkron (tek doğruluk kaynağı mevcut sistem olabilir; KESTELİM ön yüz olur),
  (b) API yoksa → mevcut sistemin işlevleri KESTELİM'e **taşınır**, geçiş döneminde iki sistem çakışmasın diye kapasite bölüştürülür (ör. %50/%50) ve mevcut kullanıcı/rezervasyon verisi kütüphaneden alınıp içe aktarılır (CSV/Excel import aracı panelde).
  Mevcut sistemin yazılım sahibi/sağlayıcısı ve sözleşmesi belirlenmeli; izinsiz entegrasyon/scraping **yapılmaz**.
- Kütüphane kullanıcıları (öğrenci, emekli, çocuk) için kullanıcı tipi/etiketi (kural ve kota farkı için); 18 yaş altı için ebeveyn rızası politikası.
- Panel: kütüphane görevlisi rolü (`LIBRARY_STAFF`) — salon/masa yönetimi, günlük doluluk, check-in listesi, kural ayarı, doluluk/kullanım raporları (en yoğun saatler, no-show oranı → belediyeye sunulabilir veri).
- Ana sayfada kütüphane kartı: "Şu an kütüphane doluluğu" (örn. 38/60 masa) ve "Bugünkü etkinlik".

### 6.4 Şikayet / Talep / Öneri Modülü
**Akış:** Kategori → Başlık + açıklama → Konum (haritadan iğne / GPS / adres) → Fotoğraf (en fazla 5, sıkıştırılmış) → Gönder → **Takip No** gösterilir.
- Kategori örnekleri (belediyeyle netleştirilecek): Yol/kaldırım, Aydınlatma, Çöp/temizlik, Su/kanalizasyon (BUSKİ ile ilgili olanlar doğru kuruma yönlendirme notu), Park/bahçe, Zabıta (işgal, gürültü), Sokak hayvanları, Ulaşım, İmar/ruhsat, Öneri/teşekkür, Diğer.
- **Doğru kuruma yönlendirme:** Belediyenin sorumluluğunda olmayan bir konu (ör. elektrik arızası, doğalgaz, CİMER konusu) için kullanıcıya "Bu konu X kurumunun sorumluluğunda, şu numaradan ulaşabilirsiniz" bilgisi gösterilir (kategori bazında yapılandırılır).
- Takip ekranı: durum zaman çizelgesi, belediye yanıtları, "Ek bilgi ekle", çözüldüyse **memnuniyet puanı (1-5) + yorum**; "Çözülmedi, yeniden aç" seçeneği.
- Çözüm öncesi/sonrası fotoğraf (personel yükler) → vatandaşa gösterilir.
- Aynı yerde aynı sorun için **yinelenen şikayet tespiti** (konum yakınlığı + kategori + son 14 gün): kullanıcıya "Benzer bir bildirim var, sen de 'Ben de yaşıyorum' diyebilirsin" öner; panelde birleştirme.
- **SLA ve yükseltme:** kategori bazlı süre; süre aşımında otomatik birim müdürüne bildirim; ikinci eşikte üst yöneticiye.
- Spam/küfür/kişisel veri filtresi: metin ön denetimi + panelde moderasyon kuyruğu. Hakaret içeren içerik yayına/işleme alınmadan önce işaretlenir; kullanıcıya nazik uyarı gösterilir.
- Kullanıcı şikayetini **herkese açık harita/liste** olarak paylaşmak isteyebilir (opsiyonel, varsayılan KAPALI; kişisel bilgi asla görünmez). Bu özellik Faz 4'te, belediye onayıyla.
- Her durum değişikliğinde push + uygulama içi bildirim.
- Acil tehlike (yangın, gaz kaçağı, yaralanma) için ekranda **kırmızı uyarı: "Acil durumda 112/110/155'i arayın"**; şikayet formu acil durumlar için değildir.

### 6.5 Nöbetçi Eczane Modülü
- Liste + harita görünümü; "Bana en yakın" sıralaması (konum izni isteğe bağlı); **ara** butonu (tel), **yol tarifi** butonu (Google/Yandex Haritalar intent).
- Üstte: "Veri tarihi: bugün 08:30'da güncellendi" göstergesi. **Veri 24 saatten eskiyse sarı uyarı:** "Bu bilgi güncel olmayabilir; lütfen aramadan önce telefonla doğrulayın / Eczacı Odası'nı arayın."
- Nöbet saatleri (ör. 19:00 → ertesi gün 09:00 gibi) gösterilir; "şu an nöbetçi" mantığı **gece yarısı sınırını doğru** hesaplar (saat dilimi + gün devri testi şart).
- **Çevrimdışı:** son başarılı veri Room'da saklanır; internet yokken son bilgi + "son güncelleme zamanı" gösterilir.
- Ana sayfa widget'ı + (opsiyonel) ana ekran widget'ı (Android App Widget / iOS WidgetKit).
- **Veri kaynağı ve toplama (backend):**
  - Birincil kaynak: Bursa Eczacı Odası'nın resmi nöbetçi eczane yayını ve/veya Kestel Belediyesi'nin web sitesi (gerçek URL/yapı Faz 0'da doğrulanacak; `docs/VERI-KAYNAKLARI.md`).
  - **Önce resmi/izinli yol:** API, RSS veya veri paylaşımı varsa onu kullan. Yoksa Eczacı Odası'ndan yazılı kullanım izni al (belediye adına yazılabilir). Web scraping yapılacaksa: `robots.txt`/kullanım şartlarına uy, düşük sıklık (günde 2-4 kez), tanımlayıcı User-Agent, önbellek.
  - Scraper bir **adapter** olarak yazılır (`PharmacySource` arayüzü); site yapısı değişirse yalnızca adapter güncellenir. Birden fazla kaynak için **yedek kaynak** ve kaynaklar arası tutarlılık kontrolü.
  - Ham HTML/JSON `source_hash` ile saklanır; şema doğrulaması (Zod) başarısızsa **eski veriyi bozma**, alarm üret (e-posta/Telegram/Slack webhook).
  - İlçe filtresi: yalnızca Kestel (gerekirse çevre ilçeler "yakın ilçelerdeki nöbetçiler" olarak ayrı sekme).
  - Admin panelinde **manuel düzeltme / manuel giriş** (kaynak çökerse belediye personeli girebilsin) ve scraper sağlık ekranı.

### 6.6 Semt Pazarı Modülü
- "Bugün pazar nerede?" büyük kartı; haftalık takvim (Pzt–Paz × mahalle/pazar yeri); her pazarın adresi, haritası, çalışma saati, otopark/ulaşım bilgisi.
- "Yarın / bu hafta" görünümü; iptal/taşınma (bayram, hava, yol çalışması) istisnaları **öne çıkan uyarı** olarak.
- Pazar günü sabahı **isteğe bağlı push**: "Bugün Kestel'de pazar: X Mahallesi, 08:00-18:00".
- **Veri kaynağı:** Gerçek pazar takvimi Kestel Belediyesi'nin (Zabıta / Fen İşleri / ilgili müdürlük) resmi duyurusudur → Faz 0'da belediye sitesinden ve/veya belediyeden yazılı olarak alınır, paneldeki `CONTENT_EDITOR` bu takvimin **tek sahibi** olur. Takvimi belediye kendi güncelleyeceği için scraping'e bağımlı olma.
- Pazar yeri fotoğrafları ve "pazarcı esnaf" bilgileri (opsiyonel, Faz 4).

### 6.7 Diğer Hizmetler (Faz 3-4)
- **Duyurular & Haberler** (push, mahalle hedefleme, "okundu" durumu)
- **Kesinti bilgisi** (su/elektrik/yol çalışması; kaynak: ilgili kurum duyuruları — otomatik çekilecekse izin + adapter; yoksa panelden giriş)
- **Acil ve önemli numaralar** (112, 110, 155, 177 orman yangını, 185 BUSKİ, belediye çağrı merkezi, Kestel Devlet Hastanesi/ASM'ler, muhtarlıklar — tümü doğrulanıp tek tek kontrol edilecek)
- **Muhtarlık rehberi** (mahalle → muhtar adı/telefon/adres)
- **Etkinlikler** (konser, şenlik, kültür-sanat, spor; takvime ekle, hatırlat)
- **Harita & önemli yerler** (hastane, ASM, okul, cami, park, kamu binaları, pazar yerleri, eczaneler)
- **Toplu taşıma bilgisi** (hat/saat; resmi kaynak varsa; yoksa belediye girişi)
- **Çöp toplama / temizlik günleri** (mahalle bazlı)
- **Anketler** ("Şu parkta ne yapılsın?") — belediye için güçlü bir satış argümanı: vatandaş katılımı
- **Hemşehri Rehberi / Esnaf Rehberi** (yerel işletmeler; ücretli reklam alanı → belediye için gelir/destek fikri)
- **Kayıp / bulunan ilan panosu** (moderasyonlu)
- **Vefat ve cenaze ilanları** (birçok belediye bunu hizmet olarak sunar; aile izniyle, belediye onayıyla; hassas içerik → moderasyon şart)
- **Geri bildirim / uygulama puanı** ve "Uygulama hakkında" ekranı

---

## 7. Görsel Kimlik ve "Kestel Manzarası" Fikri

- **Hero galeri:** Ana sayfa ve açılış ekranında Kestel'in doğal ve tarihî güzelliklerini gösteren fotoğraflar (ilçenin kendi manzaraları, dağ-yeşil dokusu, tarihî/doğal alanlar, çarşı, parklar). Fotoğraflar uzak yapılandırma (`gallery_photos`) ile gelir; uygulama güncellemesi gerektirmeden belediye panelinden değiştirilir.
- **"Günün Kestel'i":** her gün bir fotoğraf + kısa bilgi (yer adı, kısa tarihçe).
- **"Kestelim Fotoğraf Yarışması / Hemşehri Objektifi" (Faz 4):** vatandaşlar fotoğraf gönderir → belediye onaylar → galeride yayınlanır, ayın fotoğrafı seçilir. Topluluk bağlılığı ve ücretsiz içerik sağlar.
- **Fotoğraf hakları (ÖNEMLİ):** Her fotoğraf için `fotoğrafçı`, `izin/lisans` alanı zorunlu. İnternetten rastgele fotoğraf **kullanma**. Kaynaklar: (a) kendi çektiklerin, (b) belediyenin yazılı izin verdiği arşiv, (c) yarışma gönderenlerin yazılı/dijital rızası, (d) açık lisanslı (CC0/uygun CC) görseller — lisansı kayıt altında.
- **Performans:** görseller WebP/AVIF, 3 çözünürlükte (thumb/medium/large), CDN + Coil disk önbelleği; ilk açılışta uygulamaya gömülü 3-4 yüksek kaliteli yedek görsel (internet yokken de güzel görünsün). Blurhash/placeholder.
- **Tasarım dili:** Material 3; Kestel'e özgü renk paleti (doğadan: yeşil + toprak/turuncu + gökyüzü mavisi; logo/kurumsal renk belediyeden gelirse onu esas al — `docs/KARARLAR.md`'ye yaz). **Açık/koyu tema**, büyük yazı desteği, yuvarlak ve sıcak hatlar.
- **Belediye logosu/arması kullanımı** belediyeden yazılı izin olmadan **uygulama yayında kullanılmaz** (pitch/demoda "örnek" amblemle çalış). Uygulama adı KESTELİM, bağımsız bir geliştirici ürünüdür; belediyenin resmî uygulaması gibi görünmemeli, **belediye ile anlaşma olmadan "resmî" iddiası yok** (§12'de ayrıntı).
- Açılış (splash) ekranı: kısa, hafif animasyon; ilk kurulumda 3 ekranlık tanıtım (Randevu · Şikayet · Yerel bilgi).
- Boş durumlar, hata ekranları ve yüklenme iskeletleri (skeleton) Türkçe, samimi ama saygılı dille.

---

## 8. Yönetim Paneli (Belediye Personeli İçin — Satış Argümanının Kalbi)

### 8.1 Panel Modülleri
- **Gösterge paneli:** bugün gelen randevu/şikayet, bekleyen/aşılmış SLA, memnuniyet ortalaması, en çok şikayet gelen mahalle/kategori (harita ısı haritası).
- **Randevu yönetimi:** birim/hizmet/slot şablonları, kapasite, tatil, günlük liste, QR doğrulama, "gelmedi" işaretleme, toplu iptal + otomatik bildirim.
- **Şikayet yönetimi:** gelen kutusu, filtre (durum/kategori/mahalle/öncelik/SLA), atama, iç notlar (vatandaşa görünmez), yanıt şablonları, fotoğraflı kapanış, birleştirme, dışa aktarma.
- **İçerik yönetimi:** duyuru, etkinlik, pazar takvimi, eczane (manuel düzeltme), acil numaralar, muhtarlar, galeri, anketler, vefat ilanları.
- **Bildirim merkezi:** hedefli push (tüm ilçe / mahalle / belirli kullanıcı grubu), zamanlama, önizleme, gönderim raporu.
- **Kullanıcı & rol yönetimi**, **denetim kayıtları** (kim ne zaman neyi değiştirdi).
- **Raporlar:** haftalık/aylık otomatik PDF/XLSX (belediye başkanına sunulabilir özet sayfa).
- **Sistem sağlığı:** scraper durumu, SMS bakiyesi/başarı oranı, hata oranı.

### 8.2 Panel güvenliği
- Personel girişi: e-posta + güçlü parola + **2FA (TOTP)** zorunlu; oturum kısa; IP kısıtlaması opsiyonel.
- Her işlem `audit_logs`'a yazılır.

### 8.6 Belediye Otomasyon Entegrasyonu (hazırlık)
- Belediyenin kullandığı otomasyon/EBYS/çağrı merkezi sistemiyle entegrasyon için **adapter arayüzü** (`MunicipalityIntegration`) tanımla: şikayet gönderme/durum çekme, randevu senkronu. Başlangıçta `NoopIntegration` + panel kullanımı. Entegrasyon belediye BT'si ile Faz 5'te yapılır.

---

## 9. Erişilebilirlik ve Kapsayıcılık ("İnsanlar mağdur olmasın" ilkesi)

Hedef kitle çok geniş: yaşlılar, düşük dijital okuryazarlık, engelliler, eski/ucuz telefonlar, kısıtlı internet.

- **Yazı boyutu:** sistem yazı boyutuna uyum (Android yazı ölçeği, iOS Dynamic Type) + uygulama içi "Büyük yazı" seçeneği; minimum dokunma alanı 48dp (iOS: 44pt).
- **Yüksek kontrast**, renk körlüğüne uygun (durumlar yalnızca renkle değil ikon+metinle).
- **TalkBack / VoiceOver** uyumu: tüm bileşenlerde `contentDescription`, mantıklı odak sırası; iki platformda da test et.
- **Sade dil:** resmî jargon yok; kısa cümleler.
- **Yaşlı modu (isteğe bağlı):** ana sayfada 4 büyük düğme (Randevu, Şikayet, Eczane, Pazar).
- **"Yardım" ekranı:** adım adım görsel rehber + belediye çağrı merkezi/telefonla randevu alternatifi: **uygulamayı kullanamayanlar için telefonla/yüz yüze yol hep açık kalır** (belediye iş akışı bunu desteklemeli; panelde "telefonla randevu girişi" ve "vatandaş adına şikayet girişi" özelliği olsun).
- **Düşük veri/yavaş ağ:** sıkıştırılmış görseller, sayfalama, önbellek; temel bilgiler (eczane, pazar, acil numaralar) **çevrimdışı** çalışır.
- **Eski cihazlar:** Android minSdk 24, iOS 15+, düşük RAM'de akıcı (büyük liste → `LazyColumn`, görsel boyutu sınırı); 2 GB RAM cihazda test.
- **Hata durumunda asla çıkmaz sokak yok:** her hata ekranında "Tekrar dene" + alternatif iletişim (belediye telefonu).
- **Şeffaflık:** randevu/şikayet ne olduğunu her zaman kullanıcı görebilsin; hiçbir veri sessizce kaybolmasın (gönderim başarısızsa yerelde taslak olarak sakla ve ağ gelince otomatik gönder — **offline kuyruk**).
- **Çok dilli (ileri faz):** Türkçe öncelikli; Arapça/İngilizce/Rusça gibi dil desteği için i18n altyapısı baştan hazır (Kestel'de farklı kökenli yurttaşlar var; ihtiyaç belediyeyle teyit edilir).
- **Güvenlik ve yanlışlık önleme:** silme/iptal işlemlerinde onay; yanlışlıkla çift gönderim koruması.

---

## 10. Gizlilik, KVKK ve Güvenlik (Satış İçin Kritik)

### 10.1 KVKK
- **Aydınlatma metni** ilk girişte gösterilir, sürümlenir (`kvkk_version`), onay zamanı kaydedilir. **Açık rıza** gerektiren işlemler (bildirim, konum, fotoğraf paylaşımı) ayrı ve isteğe bağlı olur.
- **Veri minimizasyonu:** yalnızca gerekli veri: ad-soyad, telefon, mahalle. TC kimlik, doğum tarihi vb. ilk sürümde alınmaz.
- **Konum:** yalnızca kullanıcı onaylarsa ve yalnızca kullanım anında; arka planda sürekli konum **yok**.
- **Saklama süresi politikası:** OTP kayıtları 24 saat; silinen hesaplar 30 gün içinde kalıcı anonimleştirme; şikayet kayıtları belediye mevzuatına göre saklanır (belediye ile netleşecek) ama kişisel alanlar hesap silinince anonimleşir.
- **Haklar:** uygulama içinden "Verilerimi indir" ve **"Hesabımı sil"** (Google Play ve App Store zorunluluğu da). 
- **Veri sorumlusu** belediye olacak (belediye ile sözleşmede yazılır); geliştirici **veri işleyen** konumunda. VERBİS/aydınlatma yükümlülükleri belediyenin; teknik kontroller bizde — bunu `docs/KVKK/` altında doküman olarak hazırla (veri akış şeması, işleme envanteri taslağı, DPA/veri işleme sözleşmesi taslağı).
- Çocuk verisi: 18 yaş altı kullanıcılar için ebeveyn rızası/kısıt politikası belirle (`docs/KARARLAR.md`).

### 10.2 Teknik güvenlik (OWASP MASVS + ASVS düzeyinde)
- Tüm trafik TLS 1.2+; Android'de **network security config**, iOS'ta **App Transport Security**, sertifika sabitleme (pinning; döndürme planıyla birlikte).
- Android: R8 küçültme/obfuscation, kök/emülatör tespiti (uyarı düzeyinde), **Play Integrity API**, Keystore ile şifrelenmiş token saklama, ekran görüntüsü engeli yalnızca hassas ekranlarda, `allowBackup=false`.
- iOS: token'lar Keychain'de (`AfterFirstUnlockThisDeviceOnly`; iCloud'a/başka cihaza geçmez, yeniden kurulumda silinir), ATS açık (yalnızca yerel geliştirme istisnası), **App Attest**, jailbreak tespiti (uyarı düzeyinde), hassas ekranlarda uygulama değiştiricide içerik gizleme.
- Backend: parametreli sorgular (Prisma), girdi doğrulama (class-validator/Zod), çıktı kodlama, rate limiting (Redis), CORS sıkı, `helmet`, CSRF (panel), dosya yüklemede **MIME/uzantı/boyut doğrulama + antivirüs taraması (ClamAV)** + EXIF konum/kimlik verisi temizleme (vatandaş fotoğraflarından GPS EXIF'i sil, konum ayrı alandan alınır).
- Yetkilendirme testleri: "A kullanıcısı B'nin randevusunu/şikayetini görebilir mi?" (IDOR) için otomatik testler **zorunlu**.
- Şifreli yedek (günlük, 30 gün saklama, haftalık geri dönüş tatbikatı), dinlenme halinde şifreleme (disk/DB).
- Bağımlılık taraması (Dependabot / `npm audit` / OWASP Dependency-Check), gizli anahtar taraması (gitleaks) CI'da.
- **Sızma testi:** belediyeye sunmadan önce en az bir bağımsız/otomatik güvenlik taraması (OWASP ZAP + mobil için MobSF) raporu eklenir.
- Log'larda kişisel veri maskelenir (telefon son 2 hane hariç `*`).

---

## 11. Ölçeklenebilirlik, Performans ve Güvenilirlik (70.000 Kişi)

**Kapasite varsayımları (planlama için):**
- Kayıtlı kullanıcı: ~30.000 (ilk yıl), aylık aktif: ~15-25 bin, tepe eşzamanlı: ~2-3 bin istek/sn kısa süreli patlamalar (pazar sabahı, kesinti anı, randevu açılışı).

**Mimari önlemler:**
- Backend **stateless**, yatay ölçeklenebilir; en az 2 uygulama örneği + yük dengeleyici; DB için bağlantı havuzu (PgBouncer), okuma yoğun uç noktalar için Redis önbelleği.
- Eczane/pazar/duyuru/galeri gibi okuma yoğun uç noktalar: **HTTP cache başlıkları + CDN + ETag**; yük çoğunlukla önbellekten karşılanır. Eczane/pazar verisi günde birkaç kez değişir → agresif cache.
- Ağır işler (push toplu gönderimi, rapor üretimi, görsel işleme, scraper) **kuyruğa** alınır; API'yi bloke etmez.
- **Toplu push:** FCM topic/batch; 30 bin cihaza gönderim kuyrukla parçalanır.
- Randevu açılış anı için: slot rezervasyonu atomik; "sanal kuyruk"/rate-limit; kullanıcıya net "yoğunluk" mesajı.
- DB: kritik sorgularda indeks (`slot_id`, `user_id`, `status`, `created_at`, coğrafi sorgular için PostGIS), yavaş sorgu izleme, aylık bakım.
- **Hedefler (SLO):** API p95 < 400 ms (önbelleksiz), < 100 ms (önbellekli); aylık erişilebilirlik ≥ %99,5; kritik hata oranı < %0,5; uygulama çökmesiz oturum oranı ≥ %99,5 (Crashlytics).
- **Yük testi:** k6 ile senaryolar (OTP yoğunluğu, randevu rekabeti, ana sayfa yükü); sonuçlar `docs/` altında rapor olarak saklanır ve belediyeye gösterilebilir.
- **Gözlemlenebilirlik:** Prometheus + Grafana (veya eşdeğeri), yapılandırılmış JSON log, Sentry (hata izleme), uptime izleme + alarm (Telegram/e-posta), scraper ve SMS sağlık panoları.
- **Felaket/olay planı (`RUNBOOK.md`):** SMS sağlayıcı kesintisi, DB yedekten dönme, scraper bozulması, kötü sürüm geri alma (rollback), zorunlu güncelleme/bakım modu (`app_config`), kaynak kodu erişim/anahtar devri.
- **Geriye dönük uyumluluk:** API versiyonlama; uygulamanın eski sürümleri çalışmaya devam eder; yalnızca güvenlik zorunluluğunda "zorunlu güncelleme" ekranı.
- **Veri tutarlılığı:** randevu/şikayet işlemlerinde idempotency-key; ağ kesilirse tekrar denemede çift kayıt oluşmaz.

---

## 12. Yasal / Kurumsal / Yayın (Play Store, App Store ve Belediye)

- **Konumlandırma:** Belediye ile resmî sözleşme yapılana kadar uygulama "bağımsız hemşehri uygulaması / pilot" olarak anılır; **"T.C. Kestel Belediyesi resmî uygulamasıdır" ifadesi kullanılmaz.** Belediye logosu/arması izinsiz kullanılmaz. Anlaşma sonrası markalama ve yayın hesabı devri/ortak yönetimi planlanır.
- **Google Play:** (a) Kurumsal geliştirici hesabı (belediye adına yayın yapılacaksa belediyenin hesabı gerekebilir), (b) **Veri Güvenliği formu**, (c) gizlilik politikası URL'si, (d) **hesap silme** akışı + web'den silme talebi sayfası, (e) kamu hizmeti/hükümet uygulamaları politikasının güncel koşulları — Faz 0'da Play Console politikalarını kontrol et ve `docs/KARARLAR.md`'ye yaz.
- **App Store:** Apple Developer Program üyeliği (yıllık ücret; kurum/belediye adına yayın için D-U-N-S numaralı kurumsal hesap), **App Privacy** (gizlilik etiketleri) formu, uygulama içi hesap silme (App Store Review Guidelines 5.1.1(v)), TestFlight ile kapalı test, kamu hizmeti uygulamalarının kimin adına yayınlanacağı — Faz 0'da güncel kuralları kontrol et ve `docs/KARARLAR.md`'ye yaz.
- **Marka/isim:** "KESTELİM" için marka tescil/benzerlik araştırması (TÜRKPATENT) — pazarlamadan önce yapılmalı.
- **Lisans:** kullanılan tüm kütüphanelerin lisansı uyumlu mu (GPL bulaşması vb.) kontrol; `docs/LISANSLAR.md`.
- **Veri kaynakları:** her kaynağın kullanım izni/lisansı `docs/VERI-KAYNAKLARI.md`'de açıkça yazılı (kim, ne zaman, hangi izinle).
- **Hizmet sözleşmesi ve SLA taslağı** (belediye için): destek saatleri, hata müdahale süreleri, yedekleme, veri sahipliği, kaynak kodu/escrow, fesih durumunda veri devri.

---

## 13. Fazlar ve Yol Haritası

> Her faz için: **Kabul kriterleri** karşılanmadan bitmiş sayılmaz.

### Faz 0 — Keşif, Doğrulama, Altyapı (1-2 hafta)
- Repo/monorepo, CI (lint, test, build), Docker Compose, `.env.example`, CLAUDE.md
- **Gerçek veri kaynaklarını doğrula ve belgele** (`VERI-KAYNAKLARI.md`): nöbetçi eczane resmi kaynağı + izin durumu; semt pazarı takvimi (belediye sitesi/yazılı); mahalle listesi ve muhtar bilgileri; acil numaralar; belediye müdürlükleri ve hizmet/belge listesi; çalışma saatleri
- Belediye müdürlük/hizmet envanteri taslağı (hangi birimlerde randevu mantıklı: ör. Zabıta, İmar, Fen İşleri, Mali Hizmetler/Tahakkuk, Nikâh, Sosyal Yardım/Destek, Kültür, Veteriner, Temizlik…) — belediyeyle teyit edilecek varsayımlar `KARARLAR.md`'de
- Tasarım sistemi (renk, tipografi, bileşenler), 6-8 ana ekranın Figma/Compose prototipi
- **Kabul:** monorepo derleniyor; veri kaynakları belgeli; "Hello" API + boş uygulama CI'da yeşil

### Faz 1 — Çekirdek: Kimlik + Bilgi Modülleri (3-4 hafta)
- OTP girişi, oturum, profil (ad, mahalle), KVKK onay akışı, hesap silme
- Nöbetçi eczane (scraper + cache + offline + uyarılar + admin manuel düzeltme)
- Semt pazarı (takvim + panel girişi + bugün kartı + istisnalar)
- Ana sayfa (manzara galerisi + "bugün" kartları), acil numaralar, muhtarlar, duyurular (temel)
- Panel: giriş+2FA, içerik yönetimi (duyuru, pazar, eczane düzeltme, galeri)
- **Kabul:** girişsiz kullanıcı eczane/pazar görür; eczane verisi her gün otomatik güncellenir, bozulursa eski veri + uyarı; gece yarısı nöbet mantığı testli; çevrimdışı çalışır

### Faz 2 — Randevu + Kütüphane (4 hafta)
- **Kütüphane modülü (§6.3.1):** masa/oda rezervasyonu, koltuk haritası, check-in QR + otomatik serbest bırakma, kural motoru, mevcut sistemden veri içe aktarma/adapter, `LIBRARY_STAFF` paneli
- Birim/hizmet/slot yönetimi, rezervasyon (atomik), iptal/değiştirme, QR, hatırlatma push, takvime ekle
- Panel: günlük liste, QR doğrulama, no-show, toplu iptal+bildirim, telefonla randevu girişi
- **Kabul:** 1000 eşzamanlı rezervasyon denemesinde çift rezervasyon 0; tüm hatırlatmalar zamanında; yetki (IDOR) testleri yeşil

### Faz 3 — Şikayet/Talep (3-4 hafta)
- Form (konum, fotoğraf, kategori), takip no, durum akışı, bildirimler, memnuniyet, yeniden açma, yinelenen tespiti, SLA + yükseltme
- Panel: gelen kutusu, atama, iç not, şablon yanıtlar, fotoğraflı kapanış, raporlar
- **Kabul:** zayıf ağda gönderim kaybolmaz (offline kuyruk); fotoğraf EXIF temizleme; moderasyon çalışıyor; SLA aşımı bildirimi çalışıyor

### Faz 4 — Zenginleştirme (3-4 hafta)
- Etkinlikler, anketler, harita/POI, çöp toplama, kesinti bildirimi, Hemşehri Objektifi fotoğraf yarışması, hemşehri/esnaf rehberi, kayıp ilanları, (belediye onaylıysa) vefat ilanları, herkese açık şikayet haritası (opsiyonel)
- Ana ekran widget'ı, çok dilli altyapı, "yaşlı modu"
- **Kabul:** erişilebilirlik denetimi (TalkBack/VoiceOver + büyük yazı/Dynamic Type) geçti

### Faz 5 — Sertleştirme ve Satışa Hazırlık (2-3 hafta)
- Yük testi + rapor, güvenlik taraması + rapor, yedek/geri dönüş tatbikatı, RUNBOOK, KVKK dokümanları, Play Store ve App Store hazırlığı (kapalı test/TestFlight → açık test → üretim kademeli yayın %5→%20→%100)
- Demo ortamı (belediye yetkilisine canlı gösterim için sahte-olmayan ama kişisel veri içermeyen demo verisi), tanıtım materyali (ekran görüntüleri, 2 sayfalık özet, rapor örneği, fiyatlandırma/SLA taslağı)
- (Belediye ile) e-Devlet girişi, otomasyon entegrasyonu hazırlığı
- **Kabul:** SLO hedefleri yük testinde sağlandı; kritik/yüksek güvenlik bulgusu 0; kapalı beta (en az 50 gerçek kullanıcı, farklı yaş grupları) geri bildirimi işlendi

---

## 14. Test Stratejisi
- **Birim testler:** iş kuralları (slot hesaplama, nöbet saati aralıkları/gece yarısı, SLA hesaplama, yinelenen şikayet eşleştirme)
- **Entegrasyon testleri:** API + gerçek PostgreSQL (Testcontainers), OTP akışı, randevu yarışı (paralel istekler), yetkilendirme matrisi
- **Scraper testleri:** kayıtlı (fixture) HTML/JSON örnekleriyle; site değişikliği simülasyonu; şema bozulmasında eski veriyi koruma
- **Mobil (Android + iOS):** ortak ViewModel/iş kuralı testleri (`commonTest`, her iki platformda koşar), Compose UI testleri, kritik akış uçtan uca (Maestro, iki platform): giriş → randevu al → iptal; şikayet gönder; eczane görüntüle (çevrimdışı dahil)
- **Cihaz matrisi:** Android en az 5 cihaz/API düzeyi (API 24, 28, 31, 34 ve güncel) + küçük ekran + 2 GB RAM; iOS en eski desteklenen (iOS 15) ve güncel sürüm + küçük ekran (iPhone SE)
- **Erişilebilirlik testi:** TalkBack ve VoiceOver, %200 yazı boyutu / en büyük Dynamic Type, yüksek kontrast
- **Yük/stres:** k6; **kaos:** SMS sağlayıcı kapalı, Redis kapalı, DB yavaş senaryoları — uygulama zarifçe bozulmalı
- **Yayın öncesi kontrol listesi** (`docs/RELEASE_CHECKLIST.md`): migrasyonlar, geri alma planı, sürüm notları, Crashlytics, imzalama anahtarı yedeği

---

## 15. API Taslağı (özet; tam OpenAPI otomatik üretilecek)

```
POST   /api/v1/auth/otp/request        { phone }
POST   /api/v1/auth/otp/verify         { phone, code, deviceInfo } -> tokens
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
DELETE /api/v1/me                      # hesap silme
GET    /api/v1/me   PATCH /api/v1/me
GET    /api/v1/me/export               # KVKK veri indirme

GET    /api/v1/home                    # ana sayfa özet (bugün pazar, nöbetçi, duyuru, galeri) — cache'li
GET    /api/v1/pharmacies/duty?date=   GET /api/v1/pharmacies/{id}
GET    /api/v1/markets/today           GET /api/v1/markets/schedule?from=&to=
GET    /api/v1/announcements           GET /api/v1/events
GET    /api/v1/gallery                 GET /api/v1/poi?cat=   GET /api/v1/emergency-contacts
GET    /api/v1/neighborhoods           # muhtar bilgileriyle

GET    /api/v1/units                   GET /api/v1/units/{id}/services
GET    /api/v1/services/{id}/slots?from=&to=
POST   /api/v1/appointments            (Idempotency-Key başlığı zorunlu)
GET    /api/v1/appointments/mine       POST /api/v1/appointments/{id}/cancel

GET    /api/v1/complaint-categories
POST   /api/v1/complaints              (multipart; Idempotency-Key)
GET    /api/v1/complaints/mine         GET /api/v1/complaints/{trackingNo}
POST   /api/v1/complaints/{id}/comments POST /api/v1/complaints/{id}/rate  POST /api/v1/complaints/{id}/reopen

GET/PUT /api/v1/me/notification-settings   POST /api/v1/devices (FCM token)
GET    /api/v1/app-config              # min sürüm, bakım modu, feature flag
# /admin/* uç noktaları panel içindir; ayrı yetki ve ayrı rate-limit
```
Hata formatı: `{ "code": "SLOT_FULL", "message": "...(Türkçe)", "requestId": "..." }` — kodlar istemci tarafında çevrilir/eşlenir.

---

## 16. Belediyeye Satış Paketi (geliştirici notu — kod değil, ürün/pazarlama)

Claude Code'un `docs/satis/` altına hazırlaması beklenen çıktılar:
1. **2 sayfalık yönetici özeti:** Sorun → Çözüm → Fayda (vatandaş memnuniyeti, çağrı merkezi yükünü azaltma, şikayet çözüm süresi, şeffaflık)
2. **Canlı demo senaryosu** (5 dk): randevu al → şikayet yaz → personel panelde yanıtlar → vatandaşa bildirim → rapor ekranı
3. **Rapor örneği:** haftalık şikayet/randevu/memnuniyet özeti (başkana sunulabilir)
4. **Güvenlik & KVKK özeti** (tek sayfa) + yük testi sonuçları
5. **Fiyatlandırma modelleri taslağı:** (a) kurulum + yıllık lisans/bakım, (b) aylık abonelik, (c) pilot (3 ay ücretsiz/indirimli) → ardından ücretli; kamu alımı mevzuatı (doğrudan temin eşikleri, 4734 sayılı Kanun kapsamı) belediye mali işler/hukuk ile **netleştirilecek** — bu konuda hukuki/mali danışmanlık al.
6. **Pilot planı:** Kestel'de 2-3 mahallede/1 birimde başlangıç, ölçülecek göstergeler (kullanıcı sayısı, randevu sayısı, ortalama çözüm süresi)
7. **Gelir/destek fikirleri:** esnaf rehberi reklam alanı, sponsorlu etkinlik bölümü (belediye politikasına uygun, etik sınırlarla)

---

## 17. Ek Fikirler (Önceliklendirilmiş)

**Yüksek değer, düşük/orta efor**
- **"Mahallem" kişiselleştirme:** kullanıcı mahallesini seçer → o mahalleye özel duyuru, pazar, çöp günü, kesinti bildirimi
- **Pazar günü bildirimi** ve **nöbetçi eczane sabah bildirimi** (isteğe bağlı)
- **Acil durum / afet modu:** deprem, sel, yangın, olağanüstü durumda kırmızı banner + toplanma alanları haritası + acil iletişim (AFAD verisiyle uyumlu; toplanma alanları belediyeden)
- **Şikayet "Ben de yaşıyorum" butonu** (yinelenen sinyal → önceliği artırır)
- **Çözüm öncesi/sonrası fotoğraf** (şeffaflık ve güven)
- **QR kodlu etkinlik bileti / katılım** (ücretsiz etkinlikler için kontenjan)

**Orta değer**
- **Belediye hizmetleri için belge kontrol listesi** ("Nikâh için gerekli belgeler") — randevu öncesi eksik belgeyle gidip boşuna beklemeyi önler
- **Bekleme/yoğunluk bilgisi:** "Bugün Zabıta için en uygun saat 10-11"
- **Sokak hayvanı bildirimi** (yaralı/sahipsiz hayvan; veteriner iş birliği)
- **Gönüllülük platformu** (sosyal yardım, gıda bankası, çevre temizliği etkinliklerine kayıt)
- **Yerel tarih/kültür rehberi:** tarihî yerler, gezi rotaları, yürüyüş parkurları, doğal güzellikler (turizm tanıtımı; yerel fotoğraflarla)
- **Sesli asistan/sesle şikayet yazma** (Android/iOS konuşma tanıma; yaşlı/okuma güçlüğü olanlar için)
- **Anket → karar:** vatandaş oylamalı mini bütçe/önerge ("Hangi park yenilensin?")

**Gelecek**
- Web sürümü (PWA), WhatsApp bot üzerinden şikayet/randevu, e-Devlet girişi, ödeme (su/emlak vergisi), akıllı şehir sensörleri (çöp doluluk vb.), yapay zekâ ile şikayet otomatik kategorilendirme/önceliklendirme (insan onaylı; yanlış yönlendirme riskine karşı güven skoru + personel doğrulaması)

---

## 18. Başlangıç Komutları (Claude Code İlk Oturum İçin)

1. Bu dosyayı oku; `docs/KARARLAR.md` ve `docs/VERI-KAYNAKLARI.md` iskeletlerini oluştur.
2. Monorepo iskeletini kur (§3.4), Docker Compose ile Postgres+Redis+MinIO'yu ayağa kaldır.
3. NestJS API iskeleti: sağlık ucu (`/health`), Prisma şeması (§4 — Faz 1 tabloları), OTP akışı (ConsoleSmsProvider ile).
4. Mobil (Kotlin Multiplatform: Android + iOS) Compose iskeleti: tema, navigasyon (§6.1), giriş akışı, ana sayfa iskeleti (hero galeri + kartlar).
5. CI: lint + test + build (api, admin, android, ios).
6. **Faz 0 veri doğrulama görevi:** Nöbetçi eczane ve pazar takvimi için gerçek kaynakları araştır, bulduklarını URL + tarih + izin durumuyla `VERI-KAYNAKLARI.md`'ye yaz. Bulunamayan/emin olunmayan her şeyi `TODO(VERİ)` olarak listele ve kullanıcıya özet ver.

---

## 19. Faz Durumu (Claude Code her faz sonunda günceller)

| Faz | Durum | Not |
|---|---|---|
| 0 Keşif/Altyapı | 🟡 Teknik kabul karşılandı, dış teyitler bekleniyor (2026-12-08) | Bitti: monorepo (özel GitHub deposu), Docker Compose, API iskeleti (health, Faz 1 Prisma şeması + migration, OTP/oturum, 50 test yeşil), panel iskeleti, **mobil iskelet Android + iOS** (Kotlin Multiplatform, K-021; Android Linux CI'da, iOS macOS CI'da derleniyor ve ortak testler iki platformda yeşil), CI (api, admin, android, ios, gitleaks; Gradle wrapper 9.9.3 depoda ve doğrulamalı; AGP 9 + Compose Multiplatform 1.13), KARARLAR + VERI-KAYNAKLARI, **müdürlük/hizmet envanteri** (BIRIM-ENVANTERI.md, 23 müdürlük), **acil numaralar doğrulandı** (Bursa'da tek numara 112; BUSKİ 185, UEDAŞ 186; K-024), kütüphane kuralları ve Koha bulgusu (K-023), AFAD toplanma alanları, **tasarım sistemi** (TASARIM-SISTEMI.md, K-025; tema + bileşenler + WCAG AA kontrast testi) ve **8 ekranlık tıklanabilir prototip**, Eczacı Odası izin yazısı taslağı (docs/izin/). Kalan (dış teyit): pazar takvimi (belediyeden yazılı), Eczacı Odası yazısının gönderilmesi ve yanıtı, kütüphane rezervasyon yazılımının sağlayıcısı/API, Bursagaz arıza numarası, iOS'un gerçek cihazda/iOS 15'te denenmesi (Mac yok, K-022) |
| 1 Çekirdek | 🟡 Başladı (2026-12-08) | Bitti: nöbetçi eczane API'si (kaynak adapter'ı + doğrulamalı ayrıştırıcı, bozuk veride eski veriyi koruyan güncelleme işi + alarm, elle girişi ezmeme, gece yarısı/saat dilimi testleri, `GET /pharmacies/duty` + eski veri işareti, K-018); **panelden eczane elle giriş API'si** (eczane ekle/gizle, nöbet gir/devral/düzelt/sil, değişiklik + denetim kaydı tek işlemde, K-050); **panel içerik API'si** (pazar + haftalık kural + iptal/taşınma/saat istisnası, duyuru + yayın aralığı + hedef mahalle + bildirim isteği, acil numara ve muhtar bilgisi kaynak/kontrol tarihi zorunlu, galeri yükleme EXIF temizliği + fotoğrafçı/lisans zorunlu; denetim kaydı aynı işlemde, CDN önbellek geçersiz kılma arayüzü; K-080). **Bildirim merkezi API'si** (§8.1, K-036): ilçe/mahalle/kişi/randevu sahibi hedefli push, zamanlama + iptal, önizleme (tercihi kapalı/cihazsız sayısı), gönderim raporu, 500'lük parçalı ve kaldığı yerden devam eden gönderim; bildirim tercihlerine uyar, acil uyarı yalnız yöneticiden. Kalan: zamanlayıcı (BullMQ), panel eczane ekranı, mobil eczane ekranı + çevrimdışı önbellek, pazar takvimi, ana sayfa/galeri, acil numaralar, muhtarlar, duyurular, profil + KVKK onayı + hesap silme, panel girişi + 2FA. **Mobil (Android + iOS ortak kod):** ana sayfa Bugün kartı, nöbetçi eczane (çevrimdışı, gece yarısı kuralı, 24 saat uyarısı), semt pazarı, acil numaralar, muhtarlık rehberi, duyurular, profil (KVKK onayı, ad/mahalle, bildirim tercihleri, hesap silme), tek seferde jeton yenileme. Uçtan uca çalışması API PR'larının birleşmesine bağlı. **Panel (web):** personel girişi arayüzü (parola + TOTP kurulumu/karekod, kurtarma kodları, zorunlu parola değişimi; jetonlar httpOnly çerezde, CSRF, tek seferde yenileme, K-070; Playwright e2e); rol bazlı iskelet (menü API rol listeleriyle aynı, birim kapsamı, `/bff/api` köprüsü, Türkçe yükleniyor/hata/yetkisiz durumları, Hesabım + kurtarma kodu yenileme, K-071); personel ve rol yönetimi (rol tavanı, birim ataması, geçici parola bir kez, 2FA sıfırlama, kilit açma) + denetim kaydı görüntüleyici (süzgeç, sayfalama), K-072; nöbetçi eczane elle düzeltme ekranı (gün bazlı nöbetler, elle nöbet gir/düzelt/sil, eczane ekle/gizle, K-073); randevu masası (günlük liste, karekod okuyucu/kodla check-in, gelmedi, birim iptali, telefonla randevu + Idempotency-Key, K-074); randevu ayarları (birim, hizmet + kurallar, haftalık plan editörü, saatleri aç, onaylı kapanış, K-075); şikayet gelen kutusu + kayıt ekranı (süzgeçler, SLA, durum/yanıt şablonu/iç not/atama, moderasyon, öncelik, birleştirme, K-076); şikayet araçları (vatandaş adına kayıt, personel fotoğrafı, rapor + CSV, yanıt şablonları, K-077); kütüphane görevlisi ekranları (günün listesi + kapıda giriş, toplu masa, kurallar + sınav dönemleri, K-078); içerik yönetimi ekranları (semt pazarı haftalık kural + iptal/taşınma/saat istisnası, duyuru + yayın aralığı + hedef mahalle + bildirim isteği, acil numara, mahalle + muhtar, manzara galerisi yükleme + lisans; kaynak ve kontrol günü formda zorunlu, K-140; dal `feat/admin-content-management`, taban `integration/2026-12`); randevu ayarları K-109 uçlarına bağlandı (kapanış listesi + kaldırma, tek hizmet okuma, `SERVICE_NAME_TAKEN`, K-141; dal `feat/admin-appointment-settings-k109`, `feat/admin-content-management` üstünde); Faz 4 içerik ekranları: etkinlikler (taslak/yayınla/iptal + neden), haritadaki yerler (kaynak + koordinat zorunlu), çöp toplama günleri + istisnalar, kesinti bildirimleri (giderildi işareti, mahalleye tek seferlik bildirim isteği/geri çekme), anketler (taslak → yayınla → kapat, sonuçlar) (K-142; dal `feat/admin-faz4-content`, `feat/admin-appointment-settings-k109` üstünde); panel ana sayfası `GET /admin/dashboard/summary` özetini gösterir: gün seçici, kapsam (kendi birimleri / tümü), randevu sayıları, açık / süresi aşılan / denetim bekleyen şikayet (süzgeçli listeye bağlantı), 30 günlük memnuniyet; içerik editörü için hızlı erişim (K-079; dal `feat/admin-dashboard-home`, `feat/admin-faz4-content` üstünde). Kayıp/bulunan ilanları moderasyonu: onay kuyruğu, bildirilenler sekmesi, onay/ret/kaldır/bildirimleri kapat, maskeli telefon, mahalle süzgeci (K-143, K-163; dallar `feat/admin-lost-found`, `feat/admin-lost-found-hood-filter`). Kütüphane etkinlikleri: ekle/düzenle/iptal, katılımcı listesi, bilet koduyla kapıda giriş; ayrıntı tek okuma ucundan (eski etkinlik açılır, duruma göre kayıt sayıları + gelme oranı) (K-144, K-162; dallar `feat/admin-library-events`, `feat/admin-library-event-detail`). Bildirim merkezi: role göre kitle/tür, önce erişim hesabı sonra gönder/zamanla, gönderim raporu, durdurma (K-145; dal `feat/admin-notifications`). Raporlar: randevu + kütüphane kullanımı (hafta/ay/aralık), Excel/CSV, şikayet memnuniyeti; memnuniyet eğilimi ekranı: hafta/ay, şikayet + randevu + kütüphane, birim/kategori kırılımı, "az veri" uyarısı (K-146, K-160; dallar `feat/admin-reports`, `feat/admin-satisfaction-trend`). Pazar kuralı / pazar istisnası / çöp günü ve çöp istisnası yerinde düzenleme (K-147, K-161; dallar `feat/admin-schedule-edit`, `feat/admin-waste-exception-edit`). Panel erişilebilirlik denetimi: tüm ekranlarda otomatik e2e (etiket, ad, başlık sırası, id, odak halkası, atlama bağlantısı); bulunan 4 sorun düzeltildi (K-148; dal `feat/admin-a11y-audit`). Panel durum taraması: tüm ekranlarda boş / API hatası / bağlantı kopması / bulunamadı e2e; okunamayan yardımcı listeler artık uyarıyla (K-149; dal `feat/admin-state-coverage`). Rol matrisi: API `@StaffAuth` listeleriyle menü sözleşme testi + altı rolün her ekranda açılır/yetkisiz e2e'si, yetkisiz ekran API'ye istek atmaz (K-071'e ek; dal `feat/admin-role-matrix`). Personel kullanım kılavuzu taslağı: `docs/PANEL-KILAVUZU.md` (dal `feat/admin-user-guide`). Mobilde hazır: "Tüm cihazlardan çıkış" (K-093, API K-034) ve "Verilerimi indir" (K-090). Mobil nöbetçi eczanede "Bana en yakın" (`feat/mobile-pharmacy-nearest`, K-136). Manzara galerisi (Coil 3, fotoğrafçı alt yazılı, durdurulabilir geçiş; `feat/mobile-images`, K-137). Eczane/önemli yer etkileşimli haritası ertelendi, liste + telefonun harita uygulaması (`feat/mobile-map-decision`, K-138: karo kaynağı/barındırma kararı bekliyor). Bildirime dokununca ve `kestelim://` bağlantısıyla ilgili ekran (`feat/mobile-deeplinks`, K-152; iOS bildirim temsilcisi push bağlanınca). Kalan mobil: uygulamaya gömülü yedek manzara fotoğrafları (lisanslı fotoğraf `TODO(VERİ)`), KVKK metninin hukuki incelemesi |
| 2 Randevu | 🟡 Başladı (2026-12-07) | Bitti: randevu API çekirdeği — birim/hizmet/slot kataloğu, haftalık şablondan slot üretimi, atomik rezervasyon (1000 eşzamanlı denemede çift rezervasyon 0, gerçek PostgreSQL testi), Idempotency-Key, kullanıcı kuralları (aktif/gün/no-show), iptal + atomik yeniden planlama, QR/kısa kod, .ics (K-031). Panel uçları: birim/hizmet/şablon yönetimi, günlük liste, QR check-in, no-show, birim iptali + kapanış (toplu iptal + push), telefonla randevu (K-032). Hatırlatmalar: 1 gün ve 2 saat önce, UPDATE…RETURNING ile tek seferlik (çoklu kopyada çift gönderim yok). Kütüphane (§6.3.1, K-033): masa/oda rezervasyonu (exclusion constraint ile çakışmasız; 200 eşzamanlı denemede 1), en uygun masa önerisi, koltuk haritası verisi, anlık doluluk, QR check-in (−5/+15 dk), 15 dk'da otomatik serbest bırakma, no-show kısıtı, sınav dönemi kuralları, `LIBRARY_STAFF` panel uçları. **Randevu raporları** (K-038): haftalık/aylık özet (durum, kanal, doluluk, gelmeme oranı, gün/saat yoğunluğu, kütüphane kullanımı), CSV + XLSX, birim kapsamlı, kişisel veri içermez. **Kütüphane etkinlik kontenjanı** (K-037): kontenjanlı kayıt, bekleme listesi + otomatik terfi ve push, iptal, etkinlik iptali + bildirim, QR ile giriş, gelmeyen/süresi dolan işaretleme (60 eşzamanlı denemede kontenjan aşılmıyor). Kalan: FCM adapter'ı (Firebase projesi bekliyor; mobil istemci tarafı hazır, K-091, dal `feat/mobile-push`), mevcut kütüphane sisteminden içe aktarma + Koha adapter'ı (sağlayıcı/API bekleniyor), panel arayüzü. **Mobil:** birim → hizmet → belgeler → gün → saat → onay → kod + QR, Idempotency-Key ile çift randevu koruması, Randevularım, randevu kartı (yol tarifi, birimi ara), onaylı iptal. Mobil kütüphane: masa/oda + koltuk haritası (K-067), girişte QR zaman penceresi + canlı durum ve ana sayfa doluluk kartı (K-069; dal `feat/mobile-library-checkin`). Kalan mobil: hatırlatma push, kütüphane etkinlik kaydı (API yok) |
| 3 Şikayet | 🟡 API ve mobil temel akış hazır (2026-12-08) | API: kategoriler + kurum yönlendirme, takip no, vatandaş akışı (gönder/izle/ek bilgi/puan/yeniden aç), metin ön denetimi + moderasyon kuyruğu, benzer bildirim + "Ben de yaşıyorum", panel (gelen kutusu, atama, durum, iç not, yanıt, şablon, birleştirme), SLA yükseltme + otomatik kapanış, fotoğraf (EXIF/GPS temizliği, S3), raporlar + CSV, vatandaş adına giriş (K-041…K-048). Fotoğraf işi: arka planda ClamAV taraması + küçük resim (tarayıcı yoksa `UNSCANNED` + uyarı, asla sahte "temiz"; K-081, kuyruk dalı K-054'e bağlı). Bildirimler: her durum değişikliği/yanıt/birleştirmede push (`complaintUpdates` tercihi, metin içermez) + uygulama içi "yeni" işareti (`hasUpdate`, K-082). Kalan: FCM teslimi (Firebase projesi), panel arayüzü, kategori listesi/SLA süreleri belediyeden (`TODO(VERİ)`). **Mobil:** şikayet/talep/öneri formu, başka kuruma yönlendirme, 112 uyarısı, offline kuyruk (K-064, aynı Idempotency-Key), Bildirimlerim, zaman çizelgesi, ek bilgi, 1-5 puan, yeniden aç. Mobil fotoğraf: ≤5, cihazda küçültme + EXIF/GPS silme, izinsiz seçiciler, offline kuyrukla (K-068; dal `feat/mobile-complaint-photos`). Kalan mobil: harita iğnesi, arka planda gönderim, iOS'ta kamera/PHPicker'ın gerçek cihazda denenmesi |
| 4 Zenginleştirme | 🟡 Başladı (2026-12-08) | API: **etkinlikler** (`feat/faz4-events`, K-083: liste/detay/.ics, vatandaş hatırlatması, panel CRUD + iptal + denetim); **harita/POI** (`feat/faz4-poi`, K-084: eczane ve pazar katmanlarıyla tek harita ucu, kaynak + kontrol tarihi zorunlu; yer listeleri `TODO(VERİ)`); **çöp toplama/temizlik günleri** (`feat/faz4-waste-collection`, K-085: mahalle takvimi + iptal/taşıma istisnaları; takvim `TODO(VERİ)`); **kesinti bildirimleri** (`feat/faz4-outages`, K-086: süren/planlı/biten listesi, mahalleye hedefli tek seferlik push); **anketler** (`feat/faz4-surveys`, K-087: hesap başına tek ve gizli oy, mahalle hedefleme, kapanınca sonuç). **kayıp/bulunan ilanları** (`feat/faz4-lost-found`, K-088: temiz metin hemen yayında, hakaret/kişisel bilgi moderasyon kuyruğunda, telefon yalnızca girişli vatandaşa tek ilan için, ≤3 fotoğraf EXIF/GPS temizlikli ortak medya hattıyla, 60 gün, KVKK dışa aktarma + anonimleştirme). **Hemşehri Objektifi** (`feat/faz4-photo-contest`, `feat/faz4-lost-found` üstünde, K-089: aşamalı yarışma, hak onayı + EXIF temizlikli tek fotoğraf, her gönderi moderasyondan geçer, hesap başına tek oy, oy sayıları sonuç açıklanana kadar gizli, eşit oyda aynı sıra, KVKK). **esnaf rehberi** (`feat/faz4-business-directory`, K-120: yalnızca belediye girer, kaynak notu + kontrol tarihi zorunlu, reklam yok). **vefat ilanı altyapısı** (`feat/faz4-obituaries`, K-121: varsayılan KAPALI, yalnızca ADMIN belediye onay bilgisiyle açar, ailenin yazılı talebi zorunlu, hazırlayan yayınlayamaz, iletişim bilgisi içeremez, kendiliğinden kalkar; belediye onayı bekliyor). Kayıp/bulunan "bildir" ucu (`feat/api-faz4-lost-found-report`, K-126: kişi başına bir bildirim, 3 farklı bildirimde ilan incelemeye alınır, bildiren panelde gizli, günde 10 sınırı, KVKK). **Yarışma fotoğrafını galeriye alma** (`feat/api-faz5-contest-gallery`, K-127: ayrı isteğe bağlı galeri izni, sonuç açıklandıktan sonra tek adım, dosya kopyalanır, hesap silinince galeriden kalkar). Kalan API: yok (Faz 4 API kalemleri tamam). **Panel boşlukları** (`feat/api-panel-gaps`, K-122: müdür için kendi birim ekibi listesi, şikayet zaman çizelgesinde personel adı, OTP isteğinde uygulama bütünlük jetonu — doğrulayıcı arayüzü arkasında, Google/Apple adaptörü yok). Mobil: "Büyük yazı" + "Yaşlı modu" (K-092). Mobil harita/önemli yerler (`feat/mobile-poi`, K-130: kategori süzgeci, tek seferlik konumla "en yakın", yol tarifi; etkileşimli karo harita kalan). Mobil "Mahallem" + çöp toplama günleri (`feat/mobile-waste-collection`, K-131: 14 gün, çevrimdışı). Mobil kesintiler + ana sayfa "Kesinti var" kartı (`feat/mobile-outages`, K-132). Mobil anketler (`feat/mobile-surveys`, K-133: oy pusulası denetimi, gizli oy notu, kapanınca sonuçlar). Mobil kayıp/bulunan ilanları (`feat/mobile-lost-found`, K-134). Mobil çok dilli altyapı (`feat/mobile-i18n`, K-135: uygulama içi dil seçimi, varsayılan Türkçe, EN iskeleti + tutarlılık testi). İngilizce çeviri tamamlandı + eksik anahtar testi (`feat/mobile-i18n-en-complete`, K-150). Faz 4 ekranlarında çevrimdışı/hata/boş durum testleri (`feat/mobile-states-review`, K-151). **Mobil:** ana ekran widget'ı (Android Glance; iOS yalnız veri katmanı, `feat/mobile-widget`, K-096), etkinlikler + hatırlatma (`feat/mobile-events`, API `feat/faz4-events` üstünde, K-097), otomatik erişilebilirlik denetimi (`feat/mobile-a11y-audit`, K-095; kalan ekranlara genişletme `feat/mobile-a11y-more`, K-139; elle TalkBack/VoiceOver denetimi için kontrol listesi `docs/ERISILEBILIRLIK-KONTROL.md`, cihaz bekliyor). Kayıp/bulunan fotoğrafları uygulama içinde (`feat/mobile-images`, K-137). |
| **Mobil yeni yön (K-180…K-189)** | 🟡 Başladı (2026-12-21) | Kullanıcı kararı: mobil uygulama yalnızca kestel.bel.tr içeriğinden/bilgi mimarisinden türetilir; API ve panel durdu. Bitti: site analizi (`docs/KESTEL-WEB-ANALIZ.md`: site haritası, sayfa türleri, CSS jetonları, dış bağlantılar; dal `feat/mobile-web-analysis`); içerik katmanı (haber, duyuru, müdürlük, muhtarlık, telefon rehberi, SSS, AFAD, ihale kategorileri, imar planları ayrıştırıcıları, nazik getirici 1 istek/sn, çevrimdışı kopya, değişen sayfada eski veriyi koruma, kaynak URL + çekilme tarihi; dal `feat/mobile-web-content`, K-184); site temalı ekran grubu: 5 sekme, İstek ve Öneri (sitenin alanları önizlenir, form belediyenin kendi sayfasında açılır, otomatik gönderim yok, `RequestSubmitter` + devre dışı `DirectSubmitter` `TODO(İZİN)`, K-182), marka varlıkları paketi (logo yer tutucu, K-183), izin listeli dış bağlantılar (K-186); eski ekranlar yerinde (`AppEdition.LEGACY`); dal `feat/mobile-web-ui`. Sonrasında: ekran çizimi ve siteye yakın arayüz (K-187), menü/Hızlı Menü/arama sitedeki gibi (K-188), haber ve duyuru ayrıntıları uygulama içinde (K-189, dal `feat/mobile-web-details`). Kalan: Custom Tabs / SFSafariViewController köprüsü, müdürlük/muhtarlık/imar planı/ihale ayrıntı ayrıştırıcıları, nöbetçi eczane/zabıta (site üçüncü taraf iframe/görsel kullanıyor, tarayıcıda açılır), site görselleri URL'den yükleniyor (gömülü değil), cihazda deneme, belediyeden yazılı kullanım izni (`TODO(İZİN)`). Mağaza hazırlığı bu yönde YAPILMAZ |
| 5 Sertleştirme/Satış | 🟡 API hazırlığı başladı (2026-12-11) | Dallarda (birleştirme bekliyor): yetki envanteri + IDOR taraması (`feat/idor-authz-sweep`, K-100; açık IDOR yok), HTTP sertleştirme (helmet/CSP, birebir CORS listesi, gövde sınırı, varsayılan no-store, hatalarda telefon maskeleme; `feat/security-headers-cors`, K-101), gözlemlenebilirlik (`/metrics` jetonla, erişim logu, Sentry kapısı; `feat/observability-metrics`, K-102), panel sözleşmesi + gerçek istemci IP'si (`feat/admin-api-contract`, K-103), k6 yük testi ve ilk küçük ölçekli koşum (1000 eşzamanlı denemede çift rezervasyon 0; `feat/k6-load-tests`, docs/YUK-TESTI.md, K-104), şifreli yedek + geri dönüş tatbikatı yerelde yapıldı (`feat/backup-runbook`, RUNBOOK, K-105), üretim bağımlılıklarında yüksek bulgu 0 + CI denetimi (`chore/dependency-secret-scan`, K-106), `[DEMO]` demo verisi (`feat/demo-seed`, K-107), kütüphane kural özeti ucu (`feat/library-rules-public`, K-108). Redis ortak hız sınırı (OTP + panel girişi, atomik Lua sayaç, anahtarda kişisel veri yok; `feat/api-faz5-redis-rate-limit`, K-125). Hedef ölçek yük testi planı (açık model trafik karışımı, randevu açılış patlaması, DB havuz boyutu; `feat/api-faz5-load-target`, K-124; koşum hedef barındırmada bekliyor). OWASP ZAP taraması (API, misafir/vatandaş/yönetici; doğrulanmış yüksek/kritik bulgu 0, NUL bayt 500 → 400 düzeltildi; `feat/api-faz5-zap-scan`, K-123, `docs/GUVENLIK-TARAMASI.md`). Sözleşmede çakışan DTO adları düzeltildi + regresyon testi, API.md Faz 5 bölümü (`feat/api-faz5-openapi-docs`). **KVKK taslakları + RUNBOOK** (`feat/api-faz5-kvkk-runbook`, K-128: saklama/imha politikası koddaki gerçek sürelerle, işleme envanteri + veri akışı, kapsamlı aydınlatma metni 2.0 taslağı hukuki inceleme için; RUNBOOK'ta önem dereceleri, ilk 15 dk, kişisel veri ihlali/72 saat, sır döndürme ve oturum iptali, Redis/depo/DB/push senaryoları, geri alma ve bakım modu SQL'leri). **Test boşlukları** (`feat/api-faz5-test-gaps`, K-129: kapsam raporundan kritik yollar — personel sıfırlama/kilit, kütüphane paneli IDOR, birim/hizmet düzenleme, gece slot üretimi; masa adı çakışması 500→409 ve dışa aktarmada denetim kaydı yarışı düzeltildi). **Oturum jetonu saklama** (`feat/api-faz5-token-retention`, K-110: süresi dolmuş yenileme jetonu satırları 30 gün sonra parçalı silinir, çalınma tespiti korunur, `expires_at` dizini). **Sorgu incelemesi** (`feat/api-faz5-query-indexes`, K-111: bir yıllık sentetik veride EXPLAIN ANALYZE; 5 dizin + günlük liste sorgusu, panel araması 24,7→0,15 ms; docs/SORGU-INCELEMESI.md). **Gözlemlenebilirlik 2** (`feat/api-faz5-observability`, K-112: hazırlıkta yalnız DB + SIGTERM'de boşaltma, iş ve veri kaynağı tazelik ölçüleri, 8 alarm kuralı; docs/IZLEME.md). **Yedek tatbikatı** (`feat/api-faz5-backup-drill`, K-113: bir yıllık veride yedek/geri yükleme 8 sn/8 sn; izleme eklentisi geri yüklemeyi bozuyordu → düzeltildi; fotoğraf kapsamı + `media:verify`; docs/YEDEK-TATBIKAT.md). **KVKK silme günlüğü** (`feat/api-faz5-deletion-journal`, K-114: silmeler veritabanı dışında da tutulur, geri yüklemeden sonra `kvkk:replay-deletions` ile yeniden uygulanır). **Ziyaret memnuniyeti + eğilim** (`feat/api-faz5-satisfaction-trend`, K-115: randevu/kütüphane 1–5 puan, panel eğilim ucu birim/kategori kırılımlı). **Çöp istisnası PATCH** (`feat/api-faz5-waste-exception-patch`, K-116). **Kütüphane etkinliği tek okuma** (`feat/api-faz5-library-event-detail`, K-117). **Kayıp/bulunan mahalle süzgeci** (`feat/api-faz5-lost-found-hood-filter`, K-118: panel listesi süzgeci yok sayıyordu); vatandaş arama ucu KVKK gerekçesiyle yapılmadı (K-119). **Personel oturumu sertleştirmesi** (`feat/api-faz5-staff-session-hardening`, K-170: parola/2FA sıfırlamada erişim jetonu anında geçersiz, geçici parola sunucuda zorunlu, kilit her gizli adımda). **HTTP politika denetimi + hesap başına hız sınırı** (`feat/api-faz5-http-policy-audit`, K-171), **yerel `make verify`** (`feat/api-faz5-local-verify`, K-172), **OpenAPI sözleşme testleri** (`feat/api-faz5-contract-tests`, K-173). Kalan: hedef ölçekte yük testinin üretime eş ortamda koşulması, üretime eş ortamda ZAP tekrarı + MobSF taraması, gerçek barındırmada yedek/izleme, mağaza hazırlığı, satış paketi **Mobil:** güvenlik sertleştirmesi (`feat/mobile-security-hardening`, K-094), soğuk açılış/bellek ölçüm betiği + hedefler (`feat/mobile-perf-notes`, K-153, `docs/PERFORMANS.md`; ölçüm cihaz bekliyor), mağaza hazırlığı (`feat/mobile-store-prep`, K-098: tek sürüm dosyası, imzasız AAB, mağaza metni + Veri güvenliği taslağı, docs/MAGAZA.md, docs/RELEASE_CHECKLIST.md). İmzalama kullanıcıda |

**Açık Sorular (kullanıcıdan/belediyeden teyit edilecek):**
- Kütüphane kural sayıları (kişi başı günlük süre, tek seferde en uzun süre, ceza puanı tablosu) — şimdilik K-033 varsayımları
- Kütüphanenin mevcut randevu sistemi: hangi yazılım/sağlayıcı, API veya veri dışa aktarma var mı, hangi hizmetleri veriyor (masa, oda, kitap, etkinlik), kurallar neler, mevcut kullanıcı sayısı; entegre mi edilecek yoksa taşınacak mı
- Belediyenin kurumsal renk/logo kullanım izni ve marka rehberi
- Randevu verilecek birimler, hizmetler, çalışma saatleri, slot süreleri
- Şikayet kategorileri ve birim yönlendirme/SLA süreleri
- Nöbetçi eczane için resmî kaynak ve kullanım izni (Bursa Eczacı Odası / belediye)
- Pazar takvimini kimin güncelleyeceği (hangi müdürlük)
- e-Devlet Kapısı kimlik doğrulama başvurusu (belediye adına) ve resmî entegrasyon belgesi — hazırlık `docs/EDEVLET.md`, K-039

- Çöp toplama / sokak temizliği takvimi (mahalle bazında gün ve saat) — Temizlik İşleri Müdürlüğünden yazılı; hastane, ASM, okul, park, toplanma alanı listeleri ve koordinatları (K-084, K-085)
- Vefat ilanları: belediyenin yazılı onayı (özellik onaysız açılmaz), ilan üslubu/şablonu, kapanmış ilan kayıtlarının saklama süresi (K-121); esnaf rehberi için işletme listesinin kaynağı ve yayın izni (Esnaf Odası/belediye; K-120); Hemşehri Objektifi şartnamesi, ödül ve jüri kararı (K-089)
- Harita karo kaynağı: Kestel bölgesi için kendi barındırdığımız PMTiles (önerilen, Türkiye'de CDN) mi, ücretli sağlayıcı mı (K-138)
- Ana sayfa manzara galerisi için lisanslı/izinli 3-4 Kestel fotoğrafı + fotoğrafçı adı + izin yazısı (belediye arşivi ya da kendi çekimimiz; K-137)
- OTP için IP başına sınır (varsayılan 20/saat): mobil operatörlerde CGNAT yaygın, çok kullanıcı tek IP'den gelebilir — beta trafiğiyle gözden geçirilmeli (K-125); kayıp/bulunan ilanı kaç bildirimde incelemeye alınsın (varsayım 3, K-126); hazırlık (staging) ortamı herkese açık olacaksa Swagger UI kapatılsın mı (K-123)
- Yarışma fotoğrafının galeri izni: hesap silinince fotoğraf galeriden kaldırılıyor (K-127, muhafazakâr varsayım); yarışma şartnamesinde galeri lisansının süresi ve geri alınması hukukça netleşmeli
- Hosting sağlayıcısı ve bütçe (SMS, sunucu, CDN aylık maliyet tahmini)
- Gizli anahtar taraması: proje özel gitleaks kuralları ve eski test dosyasındaki 2 yanlış pozitifin `.gitleaksignore`'a eklenmesi kullanıcı kararı (K-106)
- Yedek şifre çözme anahtarının sahipleri (en az iki kişi) ve yedeklerin ikinci konumu (yurt içi kova) (K-105)
- Hata izleme: Sentry hesabı mı, KVKK için kendi barındırılan eşdeğer mi (K-102); barındırmadaki iç ağ aralıkları (`TRUST_PROXY`, K-103)
- Panelde vatandaş arama ucu: yapılmadı (K-119); çağrı merkezi gibi belirli bir amaç tanımlanırsa dar uç (tam numara, gerekçe zorunlu) hukukçuyla birlikte değerlendirilecek
- Play Store ve App Store yayın hesabı: kişisel/kurumsal/belediye hesabı (Apple Developer Program yıllık ücreti dahil); iOS'u cihazda denemek için Mac veya bulut Mac erişimi
