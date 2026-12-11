# İzleme (Monitoring)

Faz 5'te doldurulacak (bkz. CLAUDE.md §11): Prometheus + Grafana panoları, uptime kontrolleri,
alarm kanalları (Telegram/e-posta), scraper ve SMS sağlık panoları.

Şu an API'de yalnızca `GET /health` (canlılık) ve `GET /health/ready` (veritabanı bağlantısı) vardır.

## Prometheus

`prometheus.yml`: API kazıma örneği. `/metrics` yalnızca `METRICS_TOKEN` ile açılır (K-102); iç ağdan kazınır, internete açılmaz.
