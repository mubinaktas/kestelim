# İzleme: sağlık uçları, ölçüler, loglar ve alarmlar

> CLAUDE.md §11 ("gözlemlenebilirlik"). Kararlar: K-102 (temel), K-112 (bu belge). Kod: `apps/api/src/observability/`,
> `apps/api/src/health/`. Örnek yapılandırma: `infra/monitoring/prometheus.yml`, `infra/monitoring/alerts.yml`.

## 1. Sağlık uçları
Her ikisi `/api/v1` dışında, kimliksiz, `Cache-Control: no-store`. İnternete açık ters vekilde yalnızca yük dengeleyicinin
eriştiği iç adresten sunulması önerilir (kişisel veri içermezler ama sürüm bilgisi taşırlar).

| Uç | Ne zaman 200 | Ne zaman 503 | Kim kullanır |
|---|---|---|---|
| `GET /health` (canlılık) | Süreç ayakta | — (yanıt yoksa ölü) | Konteyner yöneticisi: başarısızsa **yeniden başlat** |
| `GET /health/ready` (hazırlık) | Veritabanı 2 sn içinde yanıt veriyor | Veritabanı yok (`degraded`) **ya da** kapanış başladı (`draining`) | Yük dengeleyici: 503 olan kopyaya **trafik gönderme** |

```json
GET /health        → { "status": "ok", "time": "…", "version": "a1b2c3d", "uptimeSeconds": 3600 }
GET /health/ready  → { "status": "ok", "db": "up", "checks": { "db": "up", "redis": "off", "scheduler": "in-process" }, "version": "a1b2c3d" }
```
- **Yalnızca veritabanı karar verir.** Redis (`up|down|off`) ve zamanlayıcı (`bullmq|in-process|off`) bilgi amaçlıdır: ikisinin de
  geri çekilme yolu var (K-054, K-125), Redis düştü diye bütün kopyaları trafikten çıkarmak kesintiyi büyütür.
- `db` üst düzeyde de duruyor (eski yoklamalar için); `checks.db` ile aynı.
- Canlılık yoklaması veritabanına bakmaz: veritabanı kesintisinde bütün kopyaların yeniden başlatılması hiçbir şeyi düzeltmez.

### Zarif kapanış
SIGTERM/SIGINT gelince süreç hemen kapanmaz: `/health/ready` **503 `draining`** döner, istekler **`SHUTDOWN_DRAIN_SECONDS`**
boyunca normal karşılanır, sonra uygulama kapanır (işler durur, Prisma bağlantısı kapanır), çıkış kodu 0.
- Değer: yük dengeleyicinin "sağlıksız" kararı süresinden biraz fazla (ör. 5 sn aralık × 2 hata = 10 sn → `SHUTDOWN_DRAIN_SECONDS=12`).
  Konteyner yöneticisinin kapanış bekleme süresi (ör. Docker `stop_grace_period`, Kubernetes `terminationGracePeriodSeconds`)
  bundan **uzun** olmalı. Varsayılan 0 (geliştirme ve testlerde beklemesiz).
- Yerelde denendi (2026-12-18): `SHUTDOWN_DRAIN_SECONDS=3`, SIGTERM'den sonra 0,7–2,9 sn arası hazırlık 503 / duyurular 200,
  3,6 sn'de bağlantı kapalı, çıkış kodu 0.

## 2. Ölçüler (`GET /metrics`, Prometheus)
`Authorization: Bearer $METRICS_TOKEN` ister; jeton yoksa ya da yanlışsa 404 (K-102). İç ağdan kazınır.

| Ölçü | Tür | Etiketler | Ne için |
|---|---|---|---|
| `kestelim_http_requests_total` | counter | `method, route, status` | İstek sayısı ve hata oranı. `route` **şablondur** (`/api/v1/appointments/:id`), eşleşmeyen `unmatched` |
| `kestelim_http_request_duration_seconds` | histogram | `method, route, status_class` | p95 gecikme (kovalar 0,1 s ve 0,4 s SLO sınırlarını içerir) |
| `kestelim_job_runs_total` | counter | `job, outcome` (`done`, `failed`, `skipped-locked`) | Zamanlanmış iş sonuçları; `skipped-locked` = başka kopya kilitliydi (normal) |
| `kestelim_job_duration_seconds` | histogram | `job` | İş süresi (çalışanlar) |
| `kestelim_job_last_success_timestamp_seconds` | gauge | `job` | Kopya bazında son başarılı çalışma; tümünün `max`'ı alınır |
| `kestelim_data_source_last_success_timestamp_seconds` | gauge | `source` | Dış veri kaynağının (ör. `beo.org.tr/nobetci-eczaneler`) son **başarılı** alımı; `data_source_runs`'tan, her kopyada aynı |
| `kestelim_data_source_last_run_timestamp_seconds` | gauge | `source` | Son biten alım (durumu ne olursa) |
| `kestelim_build_info` | gauge (1) | `version` | Hangi kopyada hangi sürüm (`APP_VERSION`) |
| `kestelim_process_*`, `kestelim_nodejs_*` | — | — | Node.js süreç ölçüleri (CPU, bellek, olay döngüsü gecikmesi, GC) |

**Kural:** etiketlerde kişisel veri, kimlik, takip no, telefon ya da ham URL **olmaz** (testle korunur). Veri kaynağı ölçüleri
kazıma başına en çok 30 sn'de bir küçük bir sorgu yapar; veritabanı hatası kazımayı bozmaz (son değer kullanılır).

## 3. Loglar
Üretim ve hazırlık ortamında JSON satırlar (`RedactingLogger`): telefon numaraları maskelenir, sırlar yazılmaz (K-007).

**Erişim logu** (istek başına bir satır; `ACCESS_LOG`, test dışında varsayılan açık):

| Alan | Örnek | Not |
|---|---|---|
| `msg` | `request` | Süzmek için |
| `method`, `route` | `GET`, `/api/v1/complaints/:trackingNo` | Rota şablonu; sorgu dizesi ve gövde **yok** |
| `status`, `ms` | `200`, `12` | 5xx satırları `warn` seviyesinde |
| `requestId` | `0b1d…` | Yanıttaki `X-Request-Id` ve hata gövdesindeki `requestId` ile aynı; vatandaş şikayetinde istenecek kimlik |
| `actor` | `citizen` / `staff` / `anonymous` | Yalnız kitle; kullanıcı kimliği **yazılmaz** (kim yaptı sorusu denetim kaydının işidir) |
| `bytes` | `5123` | Yanıt boyutu (biliniyorsa) |

**İş hataları:** `{ "msg": "job failed", "job": "...", "ms": 120, "error": "..." }` (seviye `error`).

Saklama: barındırmanın log sisteminde 30 gün önerilir (docs/KVKK/saklama-ve-imha-politikasi.md). Bir olayı incelerken
`requestId` → erişim logu → (varsa) hata raporu → `audit_logs` sırası izlenir.

## 4. Alarmlar (`infra/monitoring/alerts.yml`)
| Alarm | Koşul | Önem |
|---|---|---|
| `KestelimApiDown` | Bir kopya 2 dk kazınamıyor | kritik |
| `KestelimNoReadyReplica` | Hiçbir kopyanın hazırlık ucu 200 dönmüyor, 3 dk | kritik |
| `KestelimHighErrorRate` | 5xx oranı > %0,5, 10 dk (SLO) | uyarı |
| `KestelimSlowRequests` | Bir rotanın p95'i > 400 ms, 15 dk (SLO; az trafikli rotalar hariç) | uyarı |
| `KestelimDataSourceStale` | Bir dış kaynak 20 saattir başarılı alınamadı (uygulamadaki 24 saat uyarısından önce) | uyarı |
| `KestelimJobFailing` | Bir iş 1 saatte ≥ 3 kez başarısız | uyarı |
| `KestelimRetentionNotRunning` | Saklama/anonimleştirme işi 3 saattir başarısız ya da çalışmıyor (KVKK) | uyarı |
| `KestelimMixedVersions` | 30 dk'dan uzun süre birden çok sürüm | bilgi |

Kurallar YAML olarak doğrulandı; **`promtool check rules` ile henüz denetlenmedi** (bu ortamda Prometheus kurulu değil) —
izleme kurulurken ilk iş bu denetim. Alarm kanalı (Telegram/e-posta, Alertmanager) barındırma ile gelir (`TODO`).
Eşikler varsayımdır; ilk birkaç haftanın gerçek trafiğiyle ayarlanır.

## 5. Ortam değişkenleri
| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `METRICS_TOKEN` | yok (`/metrics` 404) | ≥ 32 karakter; Prometheus'ta dosyadan okunur, depoya girmez |
| `ACCESS_LOG` | test dışında açık | `true/false` |
| `SHUTDOWN_DRAIN_SECONDS` | `0` | Üretimde yük dengeleyiciye göre (yukarıda) |
| `APP_VERSION` | `unknown` | Derlemede git sha / imaj etiketi |
| `SENTRY_DSN` | yok | Hata izleme kapısı (K-102) |
