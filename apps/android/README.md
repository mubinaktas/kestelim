# KESTELİM — Android

Kotlin + Jetpack Compose (Material 3), Hilt, Retrofit + kotlinx.serialization, DataStore.
minSdk 24 · targetSdk 36 · JDK 17.

## Çalıştırma
1. Android Studio ile `apps/android` klasörünü açın. İlk açılışta Gradle wrapper yoksa Studio önerir;
   ya da yüklü Gradle ile bir kez: `gradle wrapper --gradle-version 8.14.3` (docs/KARARLAR.md K-011).
2. API'yi yerelde başlatın (`npm run dev:api`, kök dizinden). Emülatör API'ye `http://10.0.2.2:3000/` üzerinden erişir.
3. `debug` derlemesini çalıştırın. OTP kodu, API konsolunda `[DEV SMS]` satırında görünür.

## Derleme türleri
| Tür | API adresi | Not |
|---|---|---|
| `debug` | `http://10.0.2.2:3000/` | Yalnızca bu türde düz HTTP'ye izin var |
| `staging` | `TODO` (`*.invalid` yer tutucu) | Hosting kararıyla dolacak (K-009) |
| `release` | `TODO` (`*.invalid` yer tutucu) | R8 açık |

## Test
```
gradle :app:testDebugUnitTest
```

## Yapı
```
app/src/main/java/app/kestelim/
├── core/           # saf Kotlin yardımcıları (telefon numarası)
├── data/auth/      # AuthRepository, Keystore şifreli TokenStore
├── data/network/   # Retrofit API + DTO
├── feature/        # home, auth (giriş), profile
└── ui/             # tema, navigasyon (5 sekme), ortak bileşenler
```
Tüm kullanıcı metinleri `res/values/strings.xml` içindedir.
