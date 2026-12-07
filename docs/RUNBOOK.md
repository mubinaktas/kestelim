# RUNBOOK — Olay Müdahale

> İskelet. Faz 5'te tatbikatlarla doldurulacak (CLAUDE.md §11). Her senaryo: belirti → ilk 15 dk → kalıcı çözüm → iletişim.

## SMS sağlayıcı kesintisi
- **Belirti:** `SMS_UNAVAILABLE` (503) oranı artar; `FailoverSmsProvider` uyarı logları.
- **İlk adım:** `SMS_FALLBACK_PROVIDER` tanımlıysa otomatik geçiş zaten devrede. Değilse ikinci sağlayıcıyı ortam değişkeniyle etkinleştir ve yeniden dağıt.
- **İletişim:** Uygulama içi bakım/duyuru mesajı (`app_config`), belediye çağrı merkezine bilgi.
- TODO: ikinci sağlayıcı sözleşmesi (docs/KARARLAR.md K-013).

## Veritabanı yedekten dönme
- TODO(Faz 5): yedek konumu, şifre çözme anahtarının sahibi, `pg_restore` adımları, son tatbikat tarihi.

## Nöbetçi eczane scraper bozulması
- **Belirti:** `data_source_runs` içinde `FAILED`; uygulamada "veri 24 saatten eski" sarı uyarısı.
- **İlk adım:** Eski veri korunur (bozuk veri yazılmaz). Panelden manuel giriş yapılır.
- TODO(Faz 1): alarm kanalı + adapter güncelleme prosedürü.

## Kötü sürüm geri alma
- TODO(Faz 5): API container rollback, mobilde `app_config.min_supported_version_code` ile zorunlu güncelleme.

## Bakım modu
- TODO(Faz 1): `app_config.maintenance_message` doldurulunca uygulama bakım ekranı gösterir.
