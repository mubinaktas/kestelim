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
    │   ├── data/cache/          JsonCache: son başarılı yanıt, çevrimdışı gösterim (K-050)
    │   ├── data/pharmacy/       nöbetçi eczane API'si + depo
    │   ├── data/storage/        KeyValueStore arayüzü
    │   ├── di/                  AppContainer (elle bağımlılık)
    │   ├── core/time/           Europe/Istanbul saat yardımcıları (K-051)
    │   ├── feature/             home, auth (giriş), profile, services (Hizmetler), pharmacy (nöbetçi eczane)
    │   └── ui/                  tema, navigasyon (5 sekme), ortak bileşenler
    ├── commonMain/composeResources/values/strings.xml   tüm kullanıcı metinleri (iki platform)
    ├── commonTest/              ortak testler (JVM'de ve iOS simülatöründe koşar)
    └── iosMain/                 MainViewController (Swift'ten çağrılır), Keychain saklama
androidApp/                      Android uygulaması: Application, MainActivity, manifest, simge,
                                 Keystore şifreli saklama, derleme türleri (debug/staging/release)
iosApp/                          SwiftUI kabuğu; Xcode projesi project.yml'den XcodeGen ile üretilir
```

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
**Mac yoksa:** her push'ta `.github/workflows/ios.yml` ortak testleri simülatörde koşar ve uygulamayı imzasız derler.

## Test
```
./gradlew :composeApp:testAndroidHostTest        # ortak testler JVM'de (JDK 17)
./gradlew :androidApp:assembleDebug              # Android uygulaması (debug APK)
./gradlew :composeApp:iosSimulatorArm64Test      # ortak testler iOS simülatöründe (yalnızca Mac)
```

Kullanıcıya görünen metinler kodda yazılmaz; yalnızca `composeResources/values/strings.xml` içindedir (CLAUDE.md §0.7).
