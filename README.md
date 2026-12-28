# KESTELİM

Kestel (Bursa) için bağımsız hemşehri uygulaması: randevu, şikayet/talep, nöbetçi eczane, semt pazarı ve yerel bilgiler.
Android + iOS mobil uygulama (Kotlin Multiplatform) + NestJS API + belediye personeli için Next.js yönetim paneli.

> Proje kuralları ve yol haritası: [CLAUDE.md](CLAUDE.md). Kararlar: [docs/KARARLAR.md](docs/KARARLAR.md).
> Veri kaynakları: [docs/VERI-KAYNAKLARI.md](docs/VERI-KAYNAKLARI.md).
>
> KESTELİM, Kestel Belediyesi ile sözleşme yapılana kadar **resmî belediye uygulaması değildir**.

## Yapı
```
apps/api        NestJS + Prisma 7 + PostgreSQL     → http://localhost:3000 (Swagger: /api/docs)
apps/admin      Next.js yönetim paneli             → http://localhost:3001
apps/mobile     Kotlin Multiplatform + Compose      → Android: Android Studio · iOS: Xcode (Mac) veya CI
packages/api-contract   OpenAPI sözleşmesi (API'den üretilir)
infra/docker    Postgres, Redis, MinIO (geliştirme)
docs/           Kararlar, veri kaynakları, API, RUNBOOK, KVKK
seed/           Yalnızca dev/staging örnek verisi ([ÖRNEK] etiketli)
```

## Hızlı başlangıç
Gereksinimler: Node 24+, Docker. Mobil uygulama için Android Studio (JDK 17); iOS için Mac + Xcode 16 (Mac yoksa iOS CI'da derlenir).

```bash
npm install
cp infra/docker/.env.example infra/docker/.env      # yerel parolaları girin
cp apps/api/.env.example apps/api/.env              # JWT_ACCESS_SECRET ve OTP_PEPPER üretin
npm run dev:infra                                   # Postgres + Redis + MinIO
npm run prisma:migrate:deploy -w apps/api           # şemayı uygula
npm run dev:api                                     # OTP kodları konsola [DEV SMS] olarak düşer
npm run dev:admin
```

## Komutlar
| Komut | Ne yapar |
|---|---|
| `TEST_DATABASE_URL=postgresql://kullanici:parola@localhost:5432/postgres make verify` | CI'ı beklemeden API doğrulaması: lint, tip, gerçek PostgreSQL testleri, build, migration kayması, OpenAPI sözleşmesinin güncelliği (`scripts/verify.sh`, K-172) |
| `make verify-quick` · `make verify-all` | Veritabanısız hızlı tur · API + panel + üretim bağımlılık denetimi |
| `npm test` | Tüm JS/TS testleri (API: birim + HTTP e2e; panel: renk kontrastı) |
| `TEST_DATABASE_URL=postgresql://kullanici:parola@localhost:5432/postgres npm test -w apps/api` | API testleri + gerçek PostgreSQL entegrasyon testleri (`*.int.spec.ts`, suite başına geçici veritabanı; K-027) |
| `npm run lint` | ESLint (API) |
| `npm run typecheck` | Tip kontrolü (API, panel) |
| `npm run build` | API ve panel derlemesi |
| `STAFF_EMAIL=… STAFF_NAME="…" STAFF_ROLE=SUPER_ADMIN STAFF_PASSWORD=… npm run staff:create -w apps/api` | İlk panel hesabını açar (önce `build`; TOTP ilk girişte kurulur — K-030) |
| `npm run openapi:export -w apps/api` | `packages/api-contract/openapi.json` üretir (önce `build`) |
| `npm run complaints:sweep -w apps/api` | Şikayet SLA yükseltme + otomatik kapanış turunu elle çalıştırır (önce `build`). Zamanlanmış işler API içinde BullMQ ile koşar (K-054) |
| `TEST_REDIS_URL=redis://… npm test -w apps/api` | BullMQ testleri gerçek Redis'le (`*.int.spec.ts`) |
| `TEST_DATABASE_URL=… npm test -w apps/api` | Gerçek PostgreSQL testleri dahil (`*.int.spec.ts`) |
| `NODE_ENV=staging DATABASE_URL=…/kestelim_demo npm run demo:seed -w apps/api` | `[DEMO]` etiketli, kişisiz demo verisi (önce `build`; K-107, `seed/README.md`) — dal: `feat/demo-seed` |
| `npm run app-content:seed -w apps/api` | Uygulamanın kendi içeriğini “Uygulama içeriği” ekranına koyar; yalnız eksikleri ekler (önce `build`; K-276). Başvuru formunun konularını da açar (K-279) |
| `npm run site-content:import -w apps/api -- <dosya>` | Belediyenin sitesinden alınan haber, duyuru, etkinlik, yer ve muhtarları resim adresleriyle ekler; dosya depoya konmaz (K-278) |
| `k6 run infra/k6/booking.js` (ve `otp.js`, `home.js`) | Yük testi senaryoları (yalnızca yerel/atılabilir DB; `infra/k6/README.md`, `docs/YUK-TESTI.md`) — dal: `feat/k6-load-tests` |
| `infra/backup/backup.sh`, `restore.sh`, `drill.sh` | Şifreli yedek, geri yükleme ve tatbikat (`docs/RUNBOOK.md`, K-105) — dal: `feat/backup-runbook` |
| `./gradlew :composeApp:testAndroidHostTest` (apps/mobile, JDK 17) | Ortak mobil testler (JVM) |
| `./gradlew :androidApp:assembleDebug` (apps/mobile, JDK 17) | Android debug APK |
| `./gradlew :composeApp:iosSimulatorArm64Test` (apps/mobile, yalnızca Mac) | Ortak testler iOS simülatöründe |

## Uygulamayı telefonda denemek (Android)
Android Studio kurmadan: CI her `main` derlemesinde kurulabilir bir debug APK saklar (14 gün).
1. GitHub → **Actions** → **CI** → en son başarılı `main` çalışması → **Artifacts** → `kestelim-android-debug-apk` indir.
   Başka bir dalı denemek için: **Run workflow** → dalı seç; bitince aynı yerden indir.
2. Zip'i açın, `.apk` dosyasını telefona atın, açın. Android "bilinmeyen kaynaklardan yükleme" izni ister; yalnızca bu dosya için verin.
3. Uygulama "KESTELİM" adıyla, mağaza sürümünden ayrı (`app.kestelim.debug`) kurulur.

Debug sürümü sunucu olarak emülatörün bilgisayar adresine (`10.0.2.2:3000`) bakar; gerçek telefonda sunucudan veri gelen
ekranlar bağlantı hatası gösterir. Ekranları ve akışı görmek için yeterlidir; gerçek veriyle denemek staging sunucusu kurulunca
(K-009) mümkün olur. iOS için TestFlight gerekir (K-022).

## Faz durumu
Bkz. [CLAUDE.md §19](CLAUDE.md#19-faz-durumu-claude-code-her-faz-sonunda-günceller).
