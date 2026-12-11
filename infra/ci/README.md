# CI

GitHub Actions iş akışları GitHub'ın zorunlu kıldığı konumda, `.github/workflows/` altındadır
(bkz. `docs/KARARLAR.md` → K-003). Bu klasör CI'a yardımcı betikler için ayrılmıştır.

| İş akışı | Ne yapar |
|---|---|
| `.github/workflows/ci.yml` → `api` | npm ci, üretim bağımlılık denetimi (`npm audit --omit=dev --audit-level=high`, K-106), Prisma generate, lint, typecheck, test, build |
| `.github/workflows/ci.yml` → `admin` | npm ci, typecheck, build |
| `.github/workflows/ci.yml` → `android` | JDK 17 + Gradle wrapper: ortak testler JVM'de (`:composeApp:testAndroidHostTest`), erişilebilirlik UI testleri (`:composeApp:jvmTest`, K-095), `:androidApp:assembleDebug` (`apps/mobile`) |
| `.github/workflows/ios.yml` → `ios` | macOS + Xcode 16: ortak testler iOS simülatöründe, XcodeGen + imzasız simülatör derlemesi. Yalnızca `apps/mobile/**`'ı değiştiren PR'larda ve sonrasında main'de çalışır; yalnızca `apps/mobile/androidApp/**` değiştiyse çalışmaz (macOS dakikaları pahalı, K-021) |
| `.github/workflows/ci.yml` → `secrets` | gitleaks ile gizli anahtar taraması |
