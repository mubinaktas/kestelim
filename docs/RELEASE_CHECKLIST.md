# Yayın öncesi kontrol listesi (CLAUDE.md §14)

Her mağaza yüklemesinden ve her üretim API sürümünden önce. Mobil ayrıntılar: `docs/MAGAZA.md`.

## Mobil
- [ ] `apps/mobile/version.properties`: `versionCode` +1, `versionName` güncel; `iosApp/project.yml` aynı → `./gradlew verifyAppVersion`
- [ ] Testler: `./gradlew :composeApp:testAndroidHostTest` (+ erişilebilirlik dalı birleştiyse `:composeApp:jvmTest`), iOS simülatör testleri (macOS CI)
- [ ] `./gradlew :androidApp:bundleRelease` (R8) derleniyor; eşleme dosyası (`mapping.txt`) bu sürüm için saklandı (çökme raporları için)
- [ ] Release derlemesi gerçek cihazda duman testi: giriş → eczane (çevrimdışı dahil) → randevu al/iptal → şikayet gönder
- [ ] API adresleri gerçek (`*.invalid` kalmadı, K-009) — staging/release `API_BASE_URL`, iOS `ApiConfig`
- [ ] Ekranlarda `[ÖRNEK]` veri yok; "bağımsız uygulama" notu duruyor (§12)
- [ ] Sürüm notları (Türkçe, sade dil)
- [ ] İmzalama: yükleme anahtarı kullanıcıda, yedeği ayrı yerde (ajanlar anahtara dokunmaz)
- [ ] Play Veri güvenliği / App Privacy formu koddaki değişiklikle hâlâ doğru (yeni izin, yeni SDK?)
- [ ] Kademeli yayın: %5 → %20 → %100; her adımda Crashlytics çökmesiz oturum ≥ %99,5 (§11)

## API
- [ ] Prisma migration'ları staging'de uygulandı, geri alma planı yazılı
- [ ] Yedek alındı ve geri dönüş denendi (`docs/RUNBOOK.md`)
- [ ] Zorunlu güncelleme gerekiyorsa `app_config` minimum sürümü (yalnızca güvenlik zorunluluğunda)
