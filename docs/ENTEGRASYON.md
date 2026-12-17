# Entegrasyon dalı `integration/2026-12`

Paralel ajanların main'e girmemiş dallarını tek dalda toplayan, doğrulanmış birleştirme. main'e dokunulmadı (taban `4f370ff`);
PR açmak bu ortamda engelli olduğu için PR'ı kullanıcı açar:

**Tek PR bağlantısı:** https://github.com/mubinaktas/kestelim/compare/main...integration/2026-12?expand=1

Bu PR birleşince aşağıdaki 51 dalın PR'ları (açıksa) gereksiz kalır; kapatılabilirler.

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

## Atlananlar
- `feat/faz1-staff-auth` — eski ve geçersiz (görev tanımı); personel girişi main'de ve panel dallarında başka biçimde var.
- `dependabot/*` (5 dal, PR 70-74: gradle-wrapper, @aws-sdk/client-s3, s3-request-presigner, helmet 9, @types/node) — orkestratör
  talimatıyla birleştirilmedi. Özellikle helmet 8 → 9 ana sürüm; K-101 başlık testleriyle ayrıca denenmeli.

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

## Doğrulama (son durum, 2026-12-17)
| Alan | Sonuç |
|---|---|
| API lint + typecheck + `prisma validate` | temiz |
| API testleri (gerçek PostgreSQL 16) | 97 suite: 95 geçti, 1 atlandı (Redis gerektiren BullMQ testi; ortamda Redis yok); **628 test geçti, 2 atlandı, 0 hata** (631) |
| Migration | boş veritabanına `migrate deploy` tamam; `migrate diff` → boş migration (kayma 0) |
| API build + `openapi:export` | tamam |
| Panel typecheck + build | tamam |
| Panel birim testleri | 128/128 |
| Panel e2e (Playwright) | 58 test: 57 geçti; `shell.e2e.ts` "phone width: menu button…" mobil derleme aynı anda koşarken bir kez düştü, tek başına yeniden koşumda 6/6 geçti. Test `isHidden()`'ı beklemeden okuyor → yük altında kararsız (ayrı düzeltme önerilir) |
| Mobil ortak testler (`testAndroidHostTest`) | 201/201 |
| Android `assembleDebug` | APK üretildi |
| iOS klib çapraz derleme (`iosSimulatorArm64`, `iosArm64`) | tamam (cihazda/simülatörde deneme Mac gerektirir, K-022) |

Not: `prisma migrate reset --force` Prisma'nın yapay zekâ korumasıyla reddedildi (kullanıcı onayı istiyor); yerine her doğrulamada yeni,
boş bir geçici veritabanı açılıp `migrate deploy` kullanıldı.

## Açık kalanlar / kullanıcıya
- PR'ı açın (bağlantı yukarıda), CI'ı izleyin; CI'da Redis'li BullMQ testi de koşar.
- Dependabot PR'ları bu daldan sonra main'e karşı ayrı değerlendirilmeli.
- `shell.e2e.ts` kararsızlığı için küçük bir düzeltme (bekleyen `expect`/`waitFor`).
