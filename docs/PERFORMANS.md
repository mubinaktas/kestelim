# Mobil performans: soğuk açılış ve bellek (K-153)

CLAUDE.md §9 (eski cihazlar, 2 GB RAM, düşük veri), §11 (SLO), §14 (cihaz matrisi). Bu belge **ölçüm yöntemini**, önerilen
hedefleri ve kodu okuyarak görülen riskleri anlatır. Bulut ortamında cihaz ve emülatör yok: aşağıdaki sayılar **henüz ölçülmedi**.
Ölçen kişi sonuç tablosunu doldurur.

## Hedefler (öneri, ilk ölçümden sonra gözden geçirilecek)

| Ölçü | 2 GB RAM'li eski Android (API 24–28) | Orta sınıf güncel Android | iPhone SE / iOS 15 |
|---|---|---|---|
| Soğuk açılış, ilk kare (`TotalTime`) | ≤ 2,5 sn | ≤ 1,2 sn | ≤ 1,5 sn |
| Ana sayfanın "Bugün" kartları dolu (önbellekten) | ≤ 3,5 sn | ≤ 2 sn | ≤ 2,5 sn |
| Bellek (açılıştan ~5 sn sonra, toplam PSS) | ≤ 150 MB | ≤ 200 MB | — (Xcode bellek göstergesi) |
| Kurulu uygulama boyutu (release, ABI başına) | ≤ 25 MB | | ≤ 40 MB |

Gerekçe: Google Play "Android vitals" yavaş soğuk açılış eşiği 5 sn; yaşlı kullanıcı ve eski cihaz için bunun yarısı hedeflendi.

## Ölçüm: Android

```
cd apps/mobile
./gradlew :androidApp:installStaging          # release'e en yakın (hata ayıklanamaz); debug daha yavaştır
./scripts/measure-startup.sh -p app.kestelim.staging -n 10
```

Betik yalnızca `adb` kullanır: her turda uygulamayı durdurur (`am force-stop`), `am start -W` ile açar ve `TotalTime`'ı okur
(ilk kare çizilene kadar). İlk tur (kurulumdan sonraki derleme) ortancaya katılmaz. Sonunda bellek (toplam PSS) ve kurulu APK boyutu
yazılır. Cihaz matrisi §14: API 24, 28, 31, 34 ve güncel; en az bir 2 GB RAM'li telefon.

Ek kontroller (elle):
- `adb shell dumpsys gfxinfo <paket>` — ana sayfa ve uzun listelerde (duyurular, eczaneler) kaydırırken takılan kare oranı.
- Android Studio Profiler → "App Startup" ve "System Trace": `Application.onCreate` ve ilk kompozisyonun süresi.
- Ağ yavaşken: emülatörde *Network: EDGE*; ana sayfa önce çevrimdışı kopyayı göstermeli, boş ekranda beklememeli.

## Ölçüm: iOS (Mac gerekir, K-022)

Xcode → Product → Profile → **App Launch** şablonu (iPhone SE, iOS 15 ve güncel). Simülatör sayıları gerçek cihazı temsil etmez.
Bellek için Xcode hata ayıklama gezginindeki bellek göstergesi.

## Koddan görülen riskler ve iyileştirme adayları (henüz yapılmadı)

1. **`Application.onCreate` her şeyi kuruyor:** `KestelimApplication.onCreate` kabı (`AppContainer`) hemen oluşturuyor: tüm depolar,
   Ktor/OkHttp istemcisi, Keystore ile şifreli depo (`KeystoreCrypto`; ilk açılışta anahtar üretimi eski cihazlarda yüzlerce ms
   sürebilir) ve girişliyse cihaz kaydı. Ölçüm Keystore'u öne çıkarırsa: şifreli depoyu ilk okumaya kadar ertelemek.
2. **Temel profil (Baseline Profile) yok:** Compose uygulamalarında soğuk açılışı belirgin kısaltır (ilk açılışlarda JIT yerine önceden
   derlenmiş kod). `androidx.profileinstaller` + Macrobenchmark modülüyle profil üretimi cihaz/emülatör ister. Bağımlılık eklemek
   ayrı karar; ilk ölçüm yavaşsa ilk adım bu olmalı.
3. **"Tam çizildi" bildirimi yok:** `reportFullyDrawn()` çağrılmıyor; `TotalTime` yalnızca ilk kareyi ölçer. Ana sayfanın ilk bölümü
   (önbellek ya da ağ) gelince çağırmak, Play Console'da gerçek "kullanılabilir" süresini gösterir.
4. **Önbellek düz ayar deposunda JSON:** `JsonCache` her ekranın son kopyasını ayar deposunda (SharedPreferences / NSUserDefaults)
   tutar; dosya ilk erişimde tamamen belleğe okunur. Bugünkü veri küçük; kayıp/bulunan ve anket listeleri büyürse Room'a taşımak
   (§3.1 zaten Room öngörüyor).
5. **Görseller:** manzara galerisi (K-137) Coil disk önbelleği kullanır; sunucu WebP ve uygun boyut (§7: thumb/medium/large)
   vermeli. Uygulama şimdilik tek adres alıyor; `/home` yanıtına ekran genişliğine uygun boyut eklenirse veri ve bellek azalır.
6. **Boyut:** debug APK bugün ~22 MB (küçültmesiz, tüm ABI). Release R8 ile küçültülüyor (`isMinifyEnabled`, `isShrinkResources`);
   mağazaya AAB gider, cihaz yalnızca kendi ABI'sini indirir. MapLibre eklenirse ABI başına ~15 MB artar (K-138).

## Sonuçlar

| Tarih | Cihaz / API / RAM | Derleme | Soğuk açılış ortanca (min–maks) | PSS | APK | Kişi | Not |
|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | Henüz ölçülmedi (cihaz bekliyor) |
