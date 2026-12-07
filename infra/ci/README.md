# CI

GitHub Actions iş akışları GitHub'ın zorunlu kıldığı konumda, `.github/workflows/` altındadır
(bkz. `docs/KARARLAR.md` → K-003). Bu klasör CI'a yardımcı betikler için ayrılmıştır.

| İş akışı | Ne yapar |
|---|---|
| `.github/workflows/ci.yml` → `api` | npm ci, Prisma generate, lint, typecheck, test, build |
| `.github/workflows/ci.yml` → `admin` | npm ci, typecheck, build |
| `.github/workflows/ci.yml` → `android` | JDK 17 + Gradle, unit test, `assembleDebug` |
| `.github/workflows/ci.yml` → `secrets` | gitleaks ile gizli anahtar taraması |
