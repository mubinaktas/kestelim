# Entegrasyon dalı `integration/2026-12`

Paralel ajanların main'e girmemiş dallarını tek dalda toplayan, doğrulanmış birleştirme. main'e dokunulmadı (taban `4f370ff`);
PR açmak bu ortamda engelli olduğu için PR'ı kullanıcı açar:

**Tek PR bağlantısı:** https://github.com/mubinaktas/kestelim/compare/main...integration/2026-12?expand=1

Bu PR birleşince aşağıdaki 110 ayrı dalın (112 birleştirme) PR'ları (açıksa) gereksiz kalır; kapatılabilirler.

## Birleştirilen dallar (sırayla, `git merge --no-ff`)

**API (önce taban, sonra üstüne kurulanlar)**
1. `feat/jobs-bullmq` — BullMQ iş kuyruğu + süreç içi yedek; tüm tekrarlayan işler `JobRegistry`'de (K-054). Diğer iş dallarının tabanı.
2. `feat/complaint-media-scan` — şikayet fotoğrafı ClamAV taraması + küçük resim (K-081; jobs-bullmq üstünde).
3. `feat/complaint-notifications` — her şikayet durum değişikliğinde push + uygulama içi "yeni" işareti (K-082).
4. `feat/push-campaigns` — bildirim merkezi: hedefli, zamanlanmış, parçalı push (K-036).
5. `feat/logout-all-devices` — `POST /auth/logout-all` (K-034).
6. `feat/edevlet-auth-provider` — e-Devlet için `AuthProvider` arayüzü (K-039).
7. `feat/kvkk-complaints` — şikayetler KVKK dışa aktarma ve anonimleştirmede (K-049).
8. `feat/security-headers-cors` — helmet/CSP, birebir CORS, gövde sınırı, no-store (K-101).
9. `feat/admin-dashboard-summary` — birim kapsamlı panel özeti (K-035).
10. `feat/content-admin-api` — pazar, duyuru, acil numara, muhtar, galeri yönetim API'si (K-080).
11. `feat/appointment-reports` — randevu/kütüphane raporları, CSV + XLSX (K-038).
12. `feat/library-events` — kütüphane etkinlik kontenjanı, bekleme listesi, QR giriş (K-037).
13. `feat/library-rules-public` — kütüphane kural özeti ucu (K-108). `idor-authz-sweep`'in son commit'i buna dayanır.
14. `feat/idor-authz-sweep` — rota yetki envanteri + IDOR taraması (K-100).
15. `feat/observability-metrics` — `/metrics`, erişim logu, hata izleme kapısı (K-102; idor-authz-sweep üstünde).
16. `feat/admin-api-contract` — panel yanıt şemaları, `GET /admin/staff/:userId`, `TRUST_PROXY` aralıkları (K-103).
17. `feat/admin-catalog-endpoints` — slot istisnası listele/sil, tek hizmet ucu (K-109; admin-api-contract üstünde).
18. `feat/faz4-events` — ilçe etkinlikleri + hatırlatma + panel CRUD (K-083). Dal sonradan doküman commit'i aldı, 43. adımda yeniden alındı.
19. `feat/demo-seed` — `[DEMO]` etiketli, kişisiz demo verisi (K-107).
20. `feat/backup-runbook` — şifreli yedek, geri dönüş betikleri, RUNBOOK (K-105).
21. `feat/k6-load-tests` — k6 senaryoları ve ilk küçük ölçekli koşum (K-104).
22. `chore/dependency-secret-scan` — `effect` ReDoS override, CI üretim bağımlılığı denetimi (K-106).
23. `docs/faz5-api-status` — §19 Faz 5 durumu, açık sorular, README komutları.

**Panel (zincir)**
24. `feat/admin-staff-login` — personel girişi + TOTP + kurtarma kodları (K-070).
25. `feat/admin-shell` — rol bazlı iskelet, `/bff/api` köprüsü (K-071).
26. `feat/admin-staff-ui` — personel/rol yönetimi + denetim kaydı (K-072).
27. `feat/admin-pharmacy` — nöbetçi eczane düzeltme ekranı (K-073).
28. `feat/admin-appointments-desk` — randevu masası, check-in, telefonla randevu (K-074).
29. `feat/admin-appointments-manage` — hizmet, haftalık plan, kapanışlar (K-075).

**Mobil**
30. `feat/mobile-logout-all` — Profil'den "Tüm cihazlardan çıkış" (K-093; API dalı 5'i içerir).
31. `feat/mobile-complaint-similar` — tek seferlik konum + "Ben de yaşıyorum".
32. `feat/mobile-complaint-photos` — şikayet fotoğrafı, cihazda küçültme + EXIF silme (K-068; 31 üstünde).
33. `feat/mobile-library` — masa/oda rezervasyonu + koltuk haritası (K-067).
34. `feat/mobile-library-checkin` — giriş penceresi, canlı durum, doluluk kartı (K-069; 33 üstünde).
35. `feat/mobile-add-to-calendar` — randevuyu takvime ekle.
36. `feat/mobile-data-export` — "Verilerimi indir" (K-090).
37. `feat/mobile-push` — bildirim izni, FCM jetonu, `POST /devices` (K-091).
38. `feat/mobile-security-hardening` — hassas ekran koruması, bütünlük arayüzü (K-094).
39. `feat/mobile-senior-mode` — "Büyük yazı" + "Yaşlı modu" (K-092).
40. `feat/mobile-a11y-audit` — Compose UI erişilebilirlik denetimi (K-095).

**İkinci tur (ilk push'tan sonra gelen dallar)**
41. `feat/admin-complaints` — panel şikayet gelen kutusu + kayıt ekranı (K-076).
42. `feat/mobile-widget` — ana ekran widget'ı (K-096).
43. `feat/faz4-events` — (yeniden) K-083 dokümanı ve Faz 4 durumu.
44. `feat/faz4-poi` — harita/POI API (K-084).
45. `feat/faz4-waste-collection` — çöp toplama/temizlik günleri (K-085; 44 üstünde).
46. `feat/faz4-outages` — kesinti bildirimleri + mahalleye push (K-086; 45 üstünde).
47. `feat/faz4-surveys` — anketler, hesap başına tek gizli oy (K-087; 46 üstünde).
48. `feat/admin-complaints-tools` — vatandaş adına giriş, personel fotoğrafı, rapor + CSV, şablonlar (K-077).
49. `feat/admin-library` — kütüphane görevlisi ekranları (K-078; 48 üstünde).
50. `feat/mobile-events` — etkinlik listesi/detay/hatırlatma (K-097; API dalı 18 üstünde).
51. `feat/mobile-store-prep` — tek sürüm kaynağı, imzasız AAB, mağaza taslakları (K-098).

**Üçüncü tur (2026-12-17/18; dallar 2c26d93 üstünde, çoğu zincir)**

*API (zincir: 52→56; 57-59 ve 60 56 üstünde yapraklar; 61 hepsini birleştirir, 62-66 onun üstünde)*
52. `feat/faz4-lost-found` — kayıp/bulunan ilan panosu, moderasyon, ortak fotoğraf hattı (K-088).
53. `feat/faz4-photo-contest` — Hemşehri Objektifi yarışması (K-089).
54. `feat/faz4-business-directory` — esnaf rehberi, kaynaklı kayıt (K-120).
55. `feat/faz4-obituaries` — vefat ilanı altyapısı, varsayılan KAPALI (K-121).
56. `feat/api-panel-gaps` — birim ekibi listesi, zaman çizelgesinde personel adı, OTP bütünlük jetonu (K-122).
57. `feat/api-faz4-lost-found-report` — kayıp/bulunan "bildir" (K-126).
58. `feat/api-faz5-load-target` — hedef ölçek k6 planı, `DATABASE_POOL_MAX` (K-124).
59. `feat/api-faz5-redis-rate-limit` — Redis ortak hız sınırı (K-125).
60. `feat/api-faz5-zap-scan` — OWASP ZAP taraması, NUL bayt 500 → 400 (K-123).
61. `feat/api-faz5-openapi-docs` — benzersiz DTO adları + regresyon testi, API.md Faz 5.
62. `feat/api-faz5-contest-gallery` — yarışma fotoğrafını galeriye alma (K-127).
63. `feat/api-faz5-kvkk-runbook` — KVKK saklama/imha, envanter, aydınlatma taslağı, RUNBOOK olay müdahalesi (K-128); sonra gelen K-110 bağlantı commit'i de alındı (2 birleştirme).
64. `feat/api-faz5-test-gaps` — kapsam boşlukları, masa adı çakışması 500 → 409 (K-129).
65. `feat/api-faz5-token-retention` — süresi dolmuş yenileme jetonlarının 30 gün sonra silinmesi (K-110).

*Mobil (zincir: 66→73; 74-81 73 üstünde yapraklar)*
66. `fix/mobile-jvm-test-actuals` — entegrasyon dalında JVM erişilebilirlik test hedefinin geri getirilmesi.
67. `feat/mobile-poi` — harita/önemli yerler, "en yakın" (K-130).
68. `feat/mobile-waste-collection` — "Mahallem" + çöp günleri (K-131).
69. `feat/mobile-outages` — kesintiler + ana sayfa kartı (K-132).
70. `feat/mobile-surveys` — anketler (K-133).
71. `feat/mobile-lost-found` — kayıp/bulunan panosu (K-134).
72. `feat/mobile-i18n` — uygulama içi dil seçimi, EN iskeleti (K-135).
73. `feat/mobile-pharmacy-nearest` — nöbetçi eczanede "Bana en yakın" (K-136).
74. `feat/mobile-images` — manzara galerisi + kayıp/bulunan fotoğrafları, Coil 3 (K-137).
75. `feat/mobile-map-decision` — etkileşimli harita ertelendi (K-138).
76. `feat/mobile-a11y-more` — erişilebilirlik denetimi kalan ekranlara (K-139).
77. `feat/mobile-i18n-en-complete` — İngilizce tam çeviri + eksik anahtar testi (K-150).
78. `feat/mobile-states-review` — Faz 4 ekranlarında çevrimdışı/hata/boş durum testleri (K-151).
79. `feat/mobile-deeplinks` — derin bağlantı ve bildirim yönlendirme (K-152).
80. `feat/mobile-perf-notes` — soğuk açılış ölçüm betiği, performans notları (K-153).
81. `feat/mobile-docs-status-2` — mobil README + §19 (eski `feat/mobile-docs-status` yerine).

*Panel (zincir: 82→85; 86-90 85 üstünde yapraklar)*
82. `feat/admin-content-management` — içerik yönetimi ekranları (K-140).
83. `feat/admin-appointment-settings-k109` — randevu ayarları K-109 uçlarına bağlandı (K-141).
84. `feat/admin-faz4-content` — Faz 4 içerik ekranları (K-142).
85. `feat/admin-dashboard-home` — panel ana sayfası özet (K-079).
86. `feat/admin-lost-found` — kayıp/bulunan moderasyon ekranı (K-143).
87. `feat/admin-library-events` — kütüphane etkinlikleri ekranı (K-144).
88. `feat/admin-notifications` — bildirim merkezi ekranı (K-145).
89. `feat/admin-reports` — raporlar ekranı (K-146).
90. `feat/admin-schedule-edit` — pazar kuralı/istisnası ve çöp günü yerinde düzenleme (K-147).
91. `feat/admin-a11y-audit` — tüm ekranlarda otomatik erişilebilirlik + klavye denetimi, bulunan sorunlar düzeltildi (K-148).

**Dördüncü tur (2026-12-18; API dalları `62afd3d`, panel dalları `eff2dfa` üstünde)**

*API (hepsi yaprak; her biri aynı "fotoğraf yarışması sıralama testi" düzeltmesini ayrı commit olarak taşıyor, içerik aynı; 95 94'ü içerir)*
92. `feat/api-faz5-query-indexes` — EXPLAIN incelemesi, 5 dizin + günlük liste sorgusu, `pg_trgm` (K-111; migration `20261218170000`).
93. `feat/api-faz5-observability` — hazırlıkta yalnız DB, SIGTERM'de boşaltma, iş/veri tazelik ölçüleri, alarm kuralları (K-112).
94. `feat/api-faz5-backup-drill` — yedek tatbikatı, izleme eklentisi geri yükleme düzeltmesi, `media:verify` (K-113).
95. `feat/api-faz5-deletion-journal` — veritabanı dışı KVKK silme günlüğü + geri yüklemeden sonra yeniden uygulama (K-114).
96. `feat/api-faz5-satisfaction-trend` — ziyaret memnuniyeti + panel eğilim ucu (K-115; migration `20261218180000`).
97. `feat/api-faz5-waste-exception-patch` — çöp istisnası PATCH (K-116).
98. `feat/api-faz5-library-event-detail` — kütüphane etkinliği tek okuma ucu (K-117).
99. `feat/api-faz5-lost-found-hood-filter` — panel kayıp/bulunan mahalle süzgeci düzeltmesi; vatandaş arama ucu yok (K-118, K-119).
100. `feat/api-faz5-staff-session-hardening` — sıfırlamada oturum ölür, geçici parola sunucuda zorunlu, kilit her adımda (K-170; tur sırasında açıldı).

*Panel*
101. `feat/admin-state-coverage` — tüm ekranlarda boş/hata/kopma/bulunamadı taraması, `PartialDataNotice` (K-149).
102. `feat/admin-role-matrix` — rol matrisi e2e + menü/API `@StaffAuth` sözleşme testi.
103. `feat/admin-user-guide` — `docs/PANEL-KILAVUZU.md` taslağı.
104. `feat/admin-satisfaction-trend` — raporlar altında memnuniyet eğilimi ekranı (K-160).
105. `feat/admin-waste-exception-edit` — çöp istisnasını yerinde düzenleme (K-161).
106. `feat/admin-library-event-detail` — etkinlik ayrıntısı tek okuma ucundan, durum sayıları + gelme oranı (K-162).
107. `feat/admin-lost-found-hood-filter` — kayıp/bulunan moderasyonunda mahalle süzgeci (K-163).

**Beşinci tur (2026-12-19; API yaprakları, `e881492` üstünde, birbirinden bağımsız)**
108. `feat/api-faz5-http-policy-audit` — HTTP politika denetimi + hesap başına hız sınırı (K-171).
109. `feat/api-faz5-local-verify` — `make verify` / `scripts/verify.sh` yerel doğrulama (K-172).
110. `feat/api-faz5-contract-tests` — gerçek yanıtları OpenAPI belgesine karşı denetleyen sözleşme testleri (K-173).

## Atlananlar
- `feat/faz1-staff-auth` — eski ve geçersiz (görev tanımı); personel girişi main'de ve panel dallarında başka biçimde var.
- `feat/mobile-docs-status` — yerine `feat/mobile-docs-status-2` geçti (görev tanımı).
- `dependabot/*` (şu an 9 dal: GitHub Actions setup-node 7, upload-artifact 7, gitleaks-action 3, gradle/actions 6; mobil Gradle
  toplu güncellemesi; @aws-sdk/client-s3, s3-request-presigner, helmet 9, @types/node) — orkestratör talimatıyla birleştirilmedi. Özellikle helmet 8 → 9 ana sürüm; K-101 başlık testleriyle ayrıca denenmeli.

## Çözülen önemli çakışmalar
- **Zamanlanmış işler:** `library-events`, `push-campaigns`, `faz4-events` ve `faz4-outages` kendi `setInterval` zamanlayıcılarıyla yazılmıştı
  (yorumlarında "K-054 gelince BullMQ'ya taşınır" yazıyordu). Hepsi `JobRegistry`'ye bağlandı: `library-housekeeping` artık etkinlik
  bekleme listesi işini de çalıştırır; `push-campaigns` (1 dk), `event-reminders` (5 dk), `outage-push` (1 dk) yeni kayıtlar. Kilit (K-028)
  registry'nin yürütücüsünde. K-054'e not düşüldü. Not: `push-campaigns` ve `event-reminders` dönüşümü birleştirme commit'lerinin içinde
  (`ebb66ee`, `51a281d`), `outage-push` ayrı commit.
- **Prisma şeması:** `push_campaigns`, `library_events`, `events`, POI/çöp/kesinti/anket modelleri ve `User`/`Unit` ilişki alanları birlikte
  tutuldu. Migration klasörleri zaman damgasıyla sıralı; `20261208400000_*` ve `20261208410000_*` aynı damgalı ikişer klasör var (ada göre
  sıralanıyor, birbirinden bağımsız tablolar). Kayma 0, düzeltme migration'ı gerekmedi.
- **KVKK dışa aktarma/anonimleştirme:** şikayetler (K-049) ve kütüphane etkinlik kayıtları (K-037) aynı `Promise.all`/işlem içinde.
- **`TRUST_PROXY`:** K-103'ün liste/hop sayısı biçimi alındı; K-101'in `swaggerUi` seçeneği korundu (`main.ts`).
- **Profil (mobil):** "Tüm cihazlardan çıkış", "Verilerimi indir", bildirim izni ve "Görünüm" ayarları aynı ViewModel/ekranda; çıkışta
  `loggedOutEverywhere` ve `pushConfigured` ikisi de korunuyor.
- **Hata/i18n dosyaları** (`messages.tr.ts`, `strings.xml`, `Info.plist`, `AndroidManifest.xml`): iki tarafın anahtarları da var; yinelenen anahtar yok.
- **`openapi.json`:** elle birleştirilmedi; birleşik koddan yeniden üretildi.
- **Rota yetki envanteri (K-100):** paralel yazılan dalların herkese açık okuma uçları (`/events`, `/poi`, `/waste-collection`, `/outages`,
  `/surveys` + sonuçlar yalnız kapanınca) gözden geçirilip listeye eklendi.
- **KARARLAR dizini:** K-080…K-087 ve K-100…K-109 bölümleri vardı ama dizin satırı yoktu; eklendi. Yinelenen K-numarası yok.
- **CLAUDE.md §19:** satırlar kelime düzeyinde birleştirildi; birleştirilen işler "Kalan" listelerinden düşürüldü.
- **Bir hata ve düzeltmesi:** `library-events` çözümünde ilk denemem iki taraftaki ortak kapanış satırlarını (`}`, `}),`) tekilleştirip
  şemadan ve hesap deposundan satır düşürdü; tip kontrolü yakaladı, iki ebeveynden yeniden çözüldü (`fix:` commit'i).

- **Üçüncü tur notları:**
  - **Depo sığ klonmuştu** (`--depth 50`): `git branch -r --no-merged` ilk turdaki dalları da "birleşmemiş" gösterdi. `git fetch --unshallow`
    sonrası liste doğru çıktı; ilk 51 dalın hepsi zaten içerideydi.
  - **CLAUDE.md §19:** zincir birleştirmelerinde her seferinde bizim satır tutuldu, sonra Faz 1/4/5 satırları dal uçlarındaki (mobil
    `docs-status-2`, panel zincirleri, API yaprakları) metinlerle elle tek seferde birleştirildi; dallar §19'a yazmadıysa (ZAP, Redis,
    k6, test boşlukları, jeton saklama) KARARLAR'dan kısa not eklendi. Açık Sorular'a K-121/K-120/K-089, K-138, K-137, K-125/K-126/K-123,
    K-127 maddeleri eklendi.
  - **KARARLAR:** dizin satırları iki taraftan birleştirildi, K-088…K-153 bloğu numaraya göre sıralandı. `api-faz5-openapi-docs` diğer API
    yapraklarını kendi içinde birleştirdiği için K-122 dizin satırı ve K-123/K-126 bölümleri iki kez geldi; birebir aynı kopyalar silindi.
    Panel dalları K-143…K-148 için dizin satırı eklememişti; eklendi. Son durumda her bölümün tek dizin satırı var, yinelenen numara yok.
  - **Mobil `values-en/strings.xml`:** `mobile-images` ile `mobile-i18n-en-complete` çakıştı; iki tarafın anahtarları tutuldu, `images`
    dalının sildiği `lf_open_photo` İngilizce dosyadan da silindi. TR ve EN anahtar kümeleri birebir aynı.
  - **Mobil `AppContainer.kt`:** `createImageHttpClient` (images) ve `PendingDeepLink` (deeplinks) importlarının ikisi de tutuldu.
  - **Panel ortak dosyaları** (`menu.ts`, `menu.test.ts`, `messages/tr.ts`, `e2e/fake-api.ts`, README rota tablosu ve e2e açıklaması): kayıp/bulunan,
    kütüphane etkinlikleri, bildirim merkezi ve raporlar birlikte. Menü sırası: … kütüphane → bildirimler → raporlar → içerik; rol
    beklentileri birleşik menüye göre (ör. UNIT_MANAGER `notifications`+`reports`, LIBRARY_STAFF `reports`). Sahte API durumunda
    `lostFound`, `notifications`, `library.events/registrations` alanlarının hepsi var.
  - **Bir hata ve düzeltmesi:** Redis'i depo kökünde başlattığım için `dump.rdb` bir çakışma çözümünde `git add -A` ile birleştirme
    commit'ine girdi ve silmemden sonra Redis yeniden yazdığı için sonraki birkaç commit'e tekrar girdi (`dir` ayarı Redis 7'de korumalı,
    değişmedi). Redis durduruldu, dosya son uçtan silindi (`24028e8`); içeriği yalnızca yerel test verisiydi, kişisel veri ya da sır yok.
    Geçmişte duruyor; zorla gönderme yasak olduğu için geçmiş yeniden yazılmadı.

- **Dördüncü tur notları:**
  - Depo yine sığ klonmuştu; `git fetch --unshallow` sonrası kapsam 15 dal çıktı, birleştirmeler sırasında `feat/api-faz5-staff-session-hardening`
    (K-170) açıldı ve o da alındı. Mobile dokunan dal yok; mobil doğrulama tekrarlanmadı.
  - **`dump.rdb`:** `.gitignore`'a `dump.rdb` ve `*.rdb` eklendi (ilk commit). Redis bu turda `--dir` ile kazı alanında ve `--save ''` ile
    çalıştırıldı; depoda `.rdb` dosyası yok.
  - **KARARLAR:** çakışmalar dizin satırı / `### K-` bölümü düzeyinde üç yönlü birleştirildi (iki tarafın yeni satırları ve bölümleri
    tutuldu, yalnız bir tarafta değişen bölüm o taraftan alındı). Son durumda her bölümün tek dizin satırı var, yinelenen numara yok
    (K-111…K-119, K-149, K-160…K-163, K-170 yeni).
  - **CLAUDE.md §19:** her birleştirmede bizim satır tutuldu, dalların eklediği metin sonra elle işlendi: Faz 1 panel bölümünde kayıp/bulunan,
    kütüphane etkinlikleri, raporlar ve çöp istisnası cümleleri yenileriyle değiştirildi ("PATCH API'de yok", "eğilim ucu API'de yok"
    notları düştü), K-149/rol matrisi/kılavuz eklendi; Faz 5'e K-111…K-119 ve K-170; Açık Sorular'a K-119 (vatandaş arama ucu).
  - **API `messages.tr.ts`:** yarışma galerisi hata kodları ile `RATING_*` kodlarının ikisi de tutuldu.
  - **Panel `e2e/fake-api.ts`:** `failGets` (durum taraması), `failTrend`/`satisfactionEmpty` (eğilim) ve `failEventDetail` (etkinlik ayrıntısı)
    alanları birlikte; `a11y.e2e.ts` `EXTRA` listesinde hem `/reports/satisfaction` hem `/library/events/lev-a11y` var. README e2e açıklaması
    birleşik.
  - **Entegrasyonun ortaya çıkardığı iki test boşluğu (düzeltildi):**
    1. Rol sözleşme testi (`menu.contract.test.ts`) bildirim, rapor, kayıp/bulunan ekranlarından önce yazılmıştı → tip hatası. Bu ekranların
       uçları eklendi; kütüphane etkinlik, pazar/çöp düzenleme uçları da listeye girdi; role göre yapılan istekler (bildirimde mahalle/birim
       listesi, raporlarda şikayet memnuniyeti) ayrı bir testle denetleniyor. Ayrıştırıcı (`api-routes.ts`) `['UNIT_MANAGER', ...ADMINS]`
       yayılımını (K-122) ve `@StaffAuth([], {…})` boş listesini (K-170) okuyamıyordu; ikisi de çözüldü. Müdürün yalnız kendi birim ekibini
       veren `GET admin/staff`'ı gerekçeli daraltma (`NARROWER`) olarak yazıldı. Panelde rol hatası bulunmadı.
    2. Durum taraması (`states.e2e.ts`) `/reports`'u liste sanıyordu; `/complaints/reports` gibi özet ekranı olarak işaretlendi.

- **Beşinci tur notları:**
  - Depo sığ klonmuştu; `git fetch --unshallow` sonrası beklenen 8 API + 7 panel dalının hepsi ve K-170 zaten içerideydi (tekrar
    birleştirilmedi). Birleşmemiş tek yeni dal 3 API yaprağı çıktı (K-171…K-173). `dump.rdb`/`*.rdb` zaten `.gitignore`'da; Redis bu
    turda kazı alanında `--save ''` ile çalıştırıldı, depoda `.rdb` yok.
  - **KARARLAR:** üç dal da dizin satırı ve `### K-` bölümü sonuna eklediği için çakıştı; iki taraf tutuldu (K-171, K-172, K-173
    dizinde ve bölümlerde birer kez, yinelenen numara yok). `openapi.json` ve `API.md` otomatik birleşti; `openapi.json` birleşik
    koddan yeniden üretildi, depodakiyle birebir.
  - **Entegrasyonun ortaya çıkardığı boşluk (düzeltildi):** K-173 sözleşme testinin "gözden geçirilmiş belgesiz 200 yanıtı" listesi
    K-117'den önce yazılmıştı; `GET /admin/library/events/{id}` (K-117) listede olmadığı için test kırıldı. Uç, kardeşi
    `/registrations` gibi listeye eklendi (`fix:` commit'i). Şemasını belgelemek ayrı iş: liste küçüldükçe test sıkılaşır.

## Doğrulama (son durum, 2026-12-19)
| Alan | Sonuç |
|---|---|
| API lint + typecheck + `prisma validate` | temiz |
| API testleri (gerçek PostgreSQL 16 + Redis 7, `REQUIRE_DB_TESTS=1`) | **124 suite, 765 test geçti, 0 atlandı, 0 hata** (Redis'li BullMQ ve hız sınırı testleri dahil, `TEST_REDIS_URL`) |
| Migration | boş veritabanına `migrate deploy` (31 migration; `scripts/verify.sh` ile) tamam; `migrate diff --exit-code` → "No difference detected" (kayma 0) |
| API build + `openapi:export` | tamam; git'in birleştirdiği `openapi.json` birleşik koddan yeniden üretildi, depodakiyle birebir (fark yok) |
| Panel typecheck | temiz |
| Panel birim testleri | 190/190 (rol sözleşme testi dahil) |
| Panel e2e (Playwright, `next build` dahil) | 437/437 (erişilebilirlik K-148, durum taraması K-149, rol matrisi, memnuniyet eğilimi, etkinlik ayrıntısı, mahalle süzgeci dahil) |
| Mobil `jvmTest` | 319/319 |
| Mobil `testAndroidHostTest` | 267/267 |
| Android `assembleDebug` | APK üretildi |
| iOS klib çapraz derleme (`compileKotlinIosSimulatorArm64`, `compileKotlinIosArm64`) | tamam (cihazda/simülatörde deneme Mac gerektirir, K-022) |

Mobil doğrulama `f6df519`'da yapıldı; sonraki birleştirmeler (dördüncü tur dahil) `apps/mobile`'a dokunmadı, bu yüzden tekrarlanmadı. API ve panel
beşinci turun son ucunda (`integration/2026-12`) yeniden koşuldu (panel koduna dokunulmadı; yine de tam koşuldu). Panel lint betiği yok (`npm run lint` panelde tanımlı değil).

Not: `prisma migrate reset --force` Prisma'nın yapay zekâ korumasıyla reddedildi (kullanıcı onayı istiyor); yerine her doğrulamada yeni,
boş bir geçici veritabanı açılıp `migrate deploy` kullanıldı.

## Açık kalanlar / kullanıcıya
- PR'ı açın (bağlantı yukarıda), CI'ı izleyin; CI'da Redis'li BullMQ testi de koşar.
- Dependabot PR'ları bu daldan sonra main'e karşı ayrı değerlendirilmeli (helmet 9 ana sürüm; Actions ana sürümleri).
- Başka ajanlar dal açmaya devam ediyor: bu rapordan sonra açılan dallar içeride değil; `git fetch --unshallow` sonrası
  `git branch -r --no-merged origin/integration/2026-12` ile görülür.
