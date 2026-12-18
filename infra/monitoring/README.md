# İzleme (Monitoring)

Faz 5'te doldurulacak (bkz. CLAUDE.md §11): Prometheus + Grafana panoları, uptime kontrolleri,
alarm kanalları (Telegram/e-posta), scraper ve SMS sağlık panoları.

Sağlık uçları, ölçü listesi, log alanları ve alarm kuralları: [docs/IZLEME.md](../../docs/IZLEME.md) (K-112).

## Prometheus

`prometheus.yml`: API kazıma örneği. `/metrics` yalnızca `METRICS_TOKEN` ile açılır (K-102); iç ağdan kazınır, internete açılmaz.
