# OWASP ZAP taraması — KESTELİM API

Sonuçlar ve yorum: `docs/GUVENLIK-TARAMASI.md` (K-123). ZAP depoya eklenmez: https://www.zaproxy.org/download/ (Crossplatform
paketi + Java 17+). Docker kullanılabiliyorsa `ghcr.io/zaproxy/zaproxy:stable` görüntüsü de aynı planı çalıştırır.

**Yalnızca yerel / atılabilir ortamda.** Aktif tarama sözleşmedeki her uca saldırı yükleri gönderir (yazma uçları dahil):
veritabanı çöp kayıtla dolar. `run-local.sh` yerel olmayan hedefi reddeder; `seed-zap.sql` adında `zap` ya da `test` geçmeyen
veritabanını reddeder. `token.mjs` jetonları API'nin `JWT_ACCESS_SECRET`'ıyla imzalar: yalnızca kendi kurduğunuz API'ye karşı.

```bash
createdb kestelim_zaptest
DATABASE_URL=postgresql://…/kestelim_zaptest npx prisma migrate deploy      # apps/api içinde
# API: NODE_ENV=staging (Swagger UI hariç tutulur), JOBS_ENABLED=false, STORAGE_DRIVER=disabled, yerel JWT_ACCESS_SECRET
ZAP_HOME=/yol/ZAP_2.16.1 JWT_ACCESS_SECRET=… ZAP_DATABASE_URL=postgresql://…/kestelim_zaptest \
  infra/zap/run-local.sh                   # guest citizen admin; ZAP_ACTIVE_MINUTES=30 varsayılan
```

| Dosya | Ne yapar |
|---|---|
| `plan.yaml` | ZAP Automation Framework planı: OpenAPI içe aktarma, ek GET'ler, pasif + aktif tarama (orta güç/eşik), HTML + JSON rapor |
| `run-local.sh` | Rol başına: fikstürü yeniden yükler, jeton üretir, planı doldurur, ZAP'ı temiz bir profil diziniyle çalıştırır |
| `filter-openapi.mjs` | Kimlikli koşumlarda taramanın kendi kimliğini bitiren uçları (`DELETE /me`, çıkış uçları) sözleşmeden çıkarır |
| `seed-zap.sql` | `[ZAP]` vatandaş ve `[ZAP]` yönetici (ADMIN) |
| `token.mjs` | Bu iki kullanıcı için 4 saatlik erişim jetonu |
| `summarize.mjs` | Raporlardan rol × risk özeti; Yüksek/Orta uyarı varsa çıkış kodu 1 |

Tarama sonrası API logunda `"level":"error"` satırlarını da sayın: ZAP 500 yanıtlarını her zaman uyarıya çevirmez (K-123'teki
NUL bayt bulgusu böyle bulundu).
