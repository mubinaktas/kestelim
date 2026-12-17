# k6 yük testleri

Sonuçlar ve ortam sınırları: `docs/YUK-TESTI.md` (K-104). k6 depoya eklenmez; https://k6.io adresinden kurun.

**Yalnızca yerel / atılabilir veritabanında.** `seed-loadtest.sql`, adında `load`, `test` ya da `k6` geçmeyen veritabanını reddeder.
`booking.js` jetonları API'nin `JWT_ACCESS_SECRET`'ıyla imzalar: bu yüzden yalnızca kendi kurduğunuz yerel API'ye karşı koşun.

```bash
createdb kestelim_load
DATABASE_URL=postgresql://…/kestelim_load npx prisma migrate deploy        # apps/api içinde
psql postgresql://…/kestelim_load -v users=1000 -v capacity=20 -f infra/k6/seed-loadtest.sql
# API: NODE_ENV=development, JOBS_ENABLED=false, OTP_MAX_PER_IP_PER_HOUR yüksek (otp.js için), ACCESS_LOG=false
export K6_NO_USAGE_REPORT=true
k6 run -e JWT_ACCESS_SECRET=… -e USERS=1000 -e VUS=200 infra/k6/booking.js
k6 run -e RATE=300 -e DURATION=30s infra/k6/otp.js
k6 run -e VUS=100 -e HOLD=40s infra/k6/home.js
```

| Betik | Senaryo | Eşikler |
|---|---|---|
| `booking.js` | N vatandaş aynı slota (kapasite C) | her istek 201 ya da 409; p95 < 1 s. Sonra DB'de BOOKED sayısı = C olmalı |
| `otp.js` | Sabit hızla OTP isteği | 5xx yok; p95 < 400 ms (429 beklenen yanıt sayılır) |
| `home.js` | Ana sayfa + bilgi uçları | p95 < 400 ms (`/home`), hata < %0,5 |
| `target-mix.js` | Hedef ölçek trafik karışımı, açık model; `PROFILE=smoke\|peak\|spike\|soak`, `RPS` | okuma/girişli p95 < 400 ms, p99 < 1 s; hata < %0,5 |
| `booking-open.js` | Randevu açılışı: `USERS` vatandaş `ARRIVAL` içinde `SLOTS` slota | her istek 201 ya da 409; sonra `verify-booking.sql` hepsi 0 |

## Hedef ölçek (K-124, `docs/YUK-TESTI.md` §5)

```bash
psql "$DB" -v users=3000 -v slots=300 -v capacity=5 -f infra/k6/seed-target.sql   # tekrar koşmak açılış hizmetini sıfırlar
# API: DATABASE_POOL_MAX ayarlı, REDIS_URL açık; okuma tabloları için önce: npm run demo:seed
k6 run -e PROFILE=smoke target-mix.js                                       # bağlantı denetimi
k6 run -e PROFILE=peak -e RPS=2500 -e JWT_ACCESS_SECRET=… target-mix.js     # iki üreteçte: her birine -e RPS=1250
k6 run -e JWT_ACCESS_SECRET=… -e USERS=3000 -e SLOTS=300 -e ARRIVAL=10s infra/k6/booking-open.js
psql "$DB" -f infra/k6/verify-booking.sql                                    # her satır 0 olmalı
```
`JWT_ACCESS_SECRET` olmadan `target-mix.js` yalnızca herkese açık uçları çağırır. `OTP_WEIGHT` > 0 OTP isteği ekler; tek üreteç
tek IP olduğundan API'de `OTP_MAX_PER_IP_PER_HOUR` yükseltilmezse 429 döner (beklenen yanıt sayılır).
