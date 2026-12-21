# Yayın Öncesi Kontrol Listesi

> CLAUDE.md §14. Her mağaza/üretim yayınından önce tüm maddeler işaretlenir.

## Marka ve izinler (engelleyici)
- [ ] **Kestel amblemi (K-065):** Belediyeden yazılı kullanım izni VAR mı? Yoksa mağazaya göndermeden önce kaldır:
  `SHOW_MUNICIPAL_LOGO = false` (`ui/components/KestelLogo.kt`), `composeResources/drawable/kestel_logo.png`,
  Android `drawable-nodpi/ic_launcher_foreground.png` + `mipmap-xxxhdpi/ic_launcher_legacy.png` (başlatıcı simgesini nötr bir işaretle değiştir),
  iOS `AppIcon.appiconset` + `LaunchLogo.imageset`; yönetim panelindeki demo amblem de aynı şekilde.
- [ ] "Bağımsız hemşehri uygulaması / resmî uygulama değildir" notu görünür (Hakkında kartı, mağaza açıklaması).
- [ ] Marka (KESTELİM) TÜRKPATENT araştırması yapıldı (§12).

## Teknik (iskelet — Faz 5'te tamamlanır)
- [ ] Veritabanı migrasyonları ve geri alma planı
- [ ] Sürüm notları
- [ ] Crashlytics / Sentry açık
- [ ] İmzalama anahtarı yedeği
