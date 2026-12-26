# KESTELİM — Mobil (Android + iOS)

Kotlin Multiplatform + Compose Multiplatform (Material 3). Tek kod tabanı, iki uygulama (docs/KARARLAR.md K-021).
Ktor + kotlinx.serialization, JetBrains Navigation/Lifecycle, elle bağımlılık (`AppContainer`).
Android: minSdk 24 · targetSdk 36 · compileSdk 37.1 · AGP 9 · JDK 17. iOS: 15+ · Xcode 16.

## Yapı
```
composeApp/                      ortak KMP kütüphanesi: ekranlar + iş kuralları, iOS framework'ü (ComposeApp)
└── src/
    ├── commonMain/kotlin/app/kestelim/
    │   ├── core/                saf Kotlin yardımcıları (telefon numarası, platform bilgisi)
    │   ├── data/auth/           AuthRepository (Ktor), SecureTokenStore, kurulum kimliği
    │   ├── data/network/        HTTP istemcisi, API + DTO
    │   ├── data/remote/         ApiResult: hata gövdesi { code, message, requestId } → ApiError
    │   ├── data/cache/          JsonCache: son başarılı yanıt, çevrimdışı gösterim (K-060)
    │   ├── data/pharmacy/       nöbetçi eczane API'si + depo
    │   ├── data/market/, data/localinfo/, data/home/   pazar, numaralar/muhtarlar/duyurular, ana sayfa özeti
    │   ├── data/auth/           giriş, güvenli jeton deposu, AuthorizedClient (tek seferde yenileme, K-063)
    │   ├── data/profile/        /me: profil, KVKK onayı, bildirim tercihleri, hesap silme
    │   ├── data/storage/        KeyValueStore arayüzü
    │   ├── di/                  AppContainer (elle bağımlılık)
    │   ├── core/time/           Europe/Istanbul saat yardımcıları (K-061)
    │   ├── feature/             home (Bugün kartı), auth, profile (KVKK, bildirimler, hesap silme), services,
    │   │                        pharmacy, market, emergency (numaralar), neighborhood (muhtarlar), announcement
    │   └── ui/                  tema, navigasyon (5 sekme), ortak bileşenler
    ├── commonMain/composeResources/values/strings.xml   tüm kullanıcı metinleri (iki platform)
    ├── commonTest/              ortak testler (JVM'de ve iOS simülatöründe koşar)
    └── iosMain/                 MainViewController (Swift'ten çağrılır), Keychain saklama
androidApp/                      Android uygulaması: Application, MainActivity, manifest, simge,
                                 Keystore şifreli saklama, derleme türleri (debug/staging/release)
iosApp/                          SwiftUI kabuğu; Xcode projesi project.yml'den XcodeGen ile üretilir
```

## Web sitesinden türetilen uygulama (K-180…K-186)
Varsayılan giriş artık `KestelimRoot(edition = AppEdition.WEB)`: içerik, menü, tema ve istek/öneri akışı yalnızca https://www.kestel.bel.tr
sitesinden türetilir (API gerekmez). Eski API tabanlı ekranlar `AppEdition.LEGACY` ile aynı kodda duruyor.
```
composeApp/src/commonMain/kotlin/app/kestelim/web/
├── source/   HtmlScan, WebParsers, KestelWebFetcher (1 istek/sn, yalnız www.kestel.bel.tr), KestelWebContent (15 dk taze, çevrimdışı kopya)
├── request/  Report: istek ve şikâyet formunun metni ve sınırları; mesaj telefonun kendi e-posta uygulamasından gider (K-247)
├── brand/    BrandAssets: logo yer tutucusu (izin yok, K-183)
└── ui/       WebTheme (site CSS jetonları), WebShell (5 sekme), WebScreens, ExternalSites/InAppBrowser (izin listesi)
```
Analiz ve site haritası: `docs/KESTEL-WEB-ANALIZ.md`. Testler gerçek sayfalardan kısaltılmış örnek HTML kullanır; testler ve geliştirme sırasında
siteye form **gönderilmez**. Uygulama resmî uygulama değildir; ekranlarda bu ibare görünür.

## Android
1. Android Studio ile `apps/mobile` klasörünü açın (Gradle wrapper repoda; ayrıca Gradle kurmak gerekmez).
2. API'yi yerelde başlatın (`npm run dev:api`, kök dizinden). Emülatör API'ye `http://10.0.2.2:3000/` üzerinden erişir.
3. `androidApp` → `debug` çalıştırın. OTP kodu API konsolunda `[DEV SMS]` satırında görünür.

| Tür | API adresi | Not |
|---|---|---|
| `debug` | `http://10.0.2.2:3000/` | Yalnızca bu türde düz HTTP'ye izin var |
| `staging` | `TODO` (`*.invalid` yer tutucu) | Hosting kararıyla dolacak (K-009) |
| `release` | `TODO` (`*.invalid` yer tutucu) | R8 açık |

## iOS (Mac gerekir)
```
brew install xcodegen
cd apps/mobile/iosApp && xcodegen generate && open iosApp.xcodeproj
```
Xcode derleme sırasında Kotlin kodunu Gradle ile derler (`embedAndSignAppleFrameworkForXcode`).
`Debug` yapılandırması simülatörde `http://localhost:3000/` adresine bağlanır; `Release` adresi K-009 ile dolacak.
Cihazda çalıştırma ve TestFlight için Apple Developer hesabı ve imzalama gerekir (K-022).
**Kendi iPhone'unuzda denemek (Mac ile, ücretsiz Apple ID yeter, 7 gün geçerli):** yukarıdaki komutlardan sonra Xcode'da
`iosApp` → *Signing & Capabilities* → *Team* olarak kendi Apple ID'nizi seçin, telefonu kabloyla bağlayıp ▶ basın. JDK 17 kurulu olmalı
(`brew install --cask temurin@17`). "Bundle identifier" başkasında derse sonuna bir ek yazın (ör. `app.kestelim.deneme`).
**Mac yoksa:** mobil uygulamayı değiştiren PR'larda `.github/workflows/ios.yml` ortak testleri simülatörde koşar ve uygulamayı derler. Elle
çalıştırılınca (**Run workflow**) uygulama simülatörde gezilir (`ios-smoke` görüntüleri) ve imzasız cihaz IPA'sı çıkar
(`kestelim-ios-unsigned-ipa`; Sideloadly ya da AltStore ile ücretsiz Apple ID'yle imzalanıp kurulur).

## Ana ekran widget'ı
"Bugün Kestel’de" widget'ı (Android, Glance): bugünkü nöbetçi eczaneler ve semt pazarı, internetsiz son bilgiyle (K-096).
Karar ve metin ortak kodda (`feature/widget`); iOS WidgetKit eklentisi App Group bekliyor.

## Test
```
./gradlew :composeApp:testAndroidHostTest        # ortak testler JVM'de (JDK 17)
./gradlew :composeApp:jvmTest                    # + erişilebilirlik denetimi: Compose UI testleri, %100 ve %200 yazı (K-095, K-139)
./gradlew :androidApp:assembleDebug              # Android uygulaması (debug APK)
./gradlew :composeApp:iosSimulatorArm64Test      # ortak testler iOS simülatöründe (yalnızca Mac)
./gradlew :composeApp:compileKotlinIosArm64 :composeApp:compileKotlinIosSimulatorArm64   # iOS klib derlemesi (Linux'ta da çalışır)
```
TalkBack / VoiceOver ve en büyük yazı boyutuyla **cihazda elle denetim**: `docs/ERISILEBILIRLIK-KONTROL.md` (K-139).
Soğuk açılış ve bellek ölçümü (bağlı cihaz/emülatör, yalnızca adb): `./scripts/measure-startup.sh -p app.kestelim.staging`;
yöntem, hedefler ve sonuç tablosu `docs/PERFORMANS.md` (K-153).

## Derin bağlantılar (K-152)
Bildirime dokununca (sunucu verisi `{ type, id }`) ve `kestelim://<tür>[/<kimlik>]` adresleriyle ilgili ekran açılır; bağlantı
hiçbir işlem yapmaz, kimlikler doğrulanır. Türler: `appointment`, `complaint` (takip no), `event`, `outage`, `announcement`, `survey`,
`lost-found`, `place` ve liste ekranları (`pharmacy`, `market`, `events`, `outages`, `waste`, `library`, `emergency`…).
```
adb shell am start -W -a android.intent.action.VIEW -d "kestelim://complaint/KST-2026-000123" app.kestelim.debug
xcrun simctl openurl booted kestelim://pharmacy      # iOS simülatör (Mac)
```

## Faz 1 ekranları ve API bağımlılıkları
| Ekran | API ucu | Çevrimdışı |
|---|---|---|
| Ana sayfa "Bugün" | `GET /home` | son kopya (dünkü pazar "bugün" diye gösterilmez) |
| Nöbetçi eczane | `GET /pharmacies/duty` | son kopya; "şu an nöbetçi" ve 24 saat uyarısı telefonda yeniden hesaplanır |
| Semt pazarı | `GET /markets/schedule` | son kopya |
| Acil ve önemli numaralar | `GET /emergency-contacts` | 112 kutusu gömülü + son kopya |
| Muhtarlık rehberi | `GET /neighborhoods` | son kopya |
| Duyurular | `GET /announcements`, `/announcements/{id}` | ilk sayfa |
| Profil | `/me`, `/me/kvkk-consent`, `/me/notification-settings`, `GET /me/export` (Verilerimi indir), `DELETE /me` | — (giriş gerekir) |

**Şikayet fotoğrafları (K-068):** en çok 5; telefonda 1600 px'e küçültülüp yeniden kodlanır ve EXIF/GPS silinir
(`core/photo`). Android'de Fotoğraf Seçicisi ve kamera uygulaması (depolama/kamera izni yok), iOS'ta PHPicker ve kamera
(`NSCameraUsageDescription`). İnternet yokken fotoğraflar yedeğe girmeyen uygulama dizininde bekler, gönderilince silinir.

**Kütüphane girişi (K-069):** karekodu görevli okutur; kartta okutma penceresi (−5/+15 dk) ve canlı durum gösterilir.
Ana sayfadaki "Kütüphane şu an" kartı `GET /library/units/{id}/occupancy` ile 5 dakikada bir yenilenir.

**Anlık bildirim (K-091):** Firebase değerleri depoda değildir; `~/.gradle/gradle.properties` içine
`kestelim.firebase.appId`, `kestelim.firebase.apiKey`, `kestelim.firebase.projectId`, `kestelim.firebase.senderId`
(ya da CI'da `KESTELIM_FIREBASE_APPID` …) yazılırsa Android'de push açılır. Boşsa uygulama push'suz çalışır.
İzin yalnızca Profil → Bildirimler'deki düğmeyle istenir; jeton `POST /devices` ile kaydedilir.

**Görseller (K-137):** Coil 3 (`coil-compose` + `coil-network-ktor3`, Apache-2.0), platformun Ktor motoruyla; görsel istemcisi
API istemcisinden ayrıdır ve jeton göndermez. Ana sayfadaki manzara galerisi `GET /home` → `gallery` (fotoğrafçı adı alt yazıda,
8 sn'de bir geçiş, durdur düğmesi); fotoğraf adresi yoksa (sunucuda `MEDIA_PUBLIC_BASE_URL` boş) düz renkli alan görünür.
Kayıp/bulunan fotoğrafları uygulama içinde (küçük resim + tam ekran), diske yazılmadan.

**Görünüm (K-092):** Profil → Görünüm'de "Büyük yazı" (sistem yazı boyutunun üzerine ×1,3, en çok %200) ve
"Kolay kullanım (yaşlı modu)" (ana sayfada dört büyük düğme). Girişsiz çalışır, yalnızca telefonda saklanır.

## Faz 4 ekranları ve API bağımlılıkları
| Ekran | API ucu | Çevrimdışı |
|---|---|---|
| Harita ve önemli yerler (K-130) | `GET /poi` (eczane + pazar katmanlarıyla), `GET /poi/{id}` | son kopya; süzgeç telefonda |
| Kesintiler (K-132) | `GET /outages?neighborhoodId=`, `GET /outages/{id}`; ana sayfa "Kesinti var" kartı | mahalle başına son kopya; durum telefonda yeniden hesaplanır |
| Anketler (K-133) | `GET /surveys?neighborhoodId=`, `/surveys/{id}`, `/surveys/{id}/results`, `POST /surveys/{id}/votes`, `GET /me/survey-votes` | liste son kopya; oy vermek ağ ister |
| Kayıp ve bulunan eşyalar (K-134) | `GET /lost-found`, `/lost-found/{id}`, `/lost-found/{id}/contact`, `POST /lost-found` (Idempotency-Key, ≤3 fotoğraf), `GET /me/lost-found`, `POST /lost-found/{id}/close` | ilk sayfa son kopya; ilan vermek ağ ister |
| Çöp toplama günleri (K-131) | `GET /waste-collection?neighborhoodId=&from=&to=` (14 gün) | mahalle başına son kopya; geçmiş günler düşer |

**Bana en yakın (K-130):** konum yalnızca düğmeye basınca, bir kez alınır; sıralama telefonda yapılır, konum gönderilmez.
İzin verilmezse liste normal sırasıyla çalışır. Harita ve yol tarifi telefonun harita uygulamasında açılır.

**Etkileşimli harita (K-138):** MapLibre şimdilik eklenmedi (karo kaynağı/barındırma kararı, Android'de ~15 MB yerel kod, 1.0 öncesi
kütüphane, iOS'un denenememesi). Önemli yerler ve eczaneler liste olarak gösterilir; eklenme koşulları K-138'de.

**Mahallem (K-131):** yerel listeler (çöp günleri, kesintiler) telefonda seçilen mahalleye göre gösterilir; girişsiz de
çalışır. İlk seferde girişliyse profildeki mahalle kullanılır. Seçim profili değiştirmez.

Uç henüz sunucuda yoksa ekran "Tekrar dene" + "Telefonla ulaşın" gösterir; sahte veri yoktur. Testlerdeki örnek veriler `[ÖRNEK]` etiketlidir.

Kullanıcıya görünen metinler kodda yazılmaz; yalnızca `composeResources/values/strings.xml` içindedir (CLAUDE.md §0.7).

**Çok dilli altyapı (K-135, K-150):** Türkçe kaynak `values/`, çeviriler `values-<dil>/strings.xml`. İngilizce tam (her Türkçe
anahtarın İngilizcesi var; yeni metin eklerken İngilizcesini de ekleyin, `StringResourcesTest` eksik anahtarı yakalar). Dil Profil → "Dil / Language" ile seçilir, varsayılan Türkçe (telefon dili İngilizce olsa da).
Yeni dil: `values-xx/strings.xml` + `AppLanguage` girişi + dil adı (`language_xx`, kendi dilinde). `StringResourcesTest` her çevirinin
Türkçede var olduğunu ve yer tutucularının (`%1$s`) aynı olduğunu denetler.
