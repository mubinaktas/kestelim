# RUNBOOK — Olay Müdahale

> Kısmen dolduruldu (yedekleme ve geri dönüş, K-105); diğer bölümler Faz 5'te tatbikatlarla doldurulacak (CLAUDE.md §11). Her senaryo: belirti → ilk 15 dk → kalıcı çözüm → iletişim.

## SMS sağlayıcı kesintisi
- **Belirti:** `SMS_UNAVAILABLE` (503) oranı artar; `FailoverSmsProvider` uyarı logları.
- **İlk adım:** `SMS_FALLBACK_PROVIDER` tanımlıysa otomatik geçiş zaten devrede. Değilse ikinci sağlayıcıyı ortam değişkeniyle etkinleştir ve yeniden dağıt.
- **İletişim:** Uygulama içi bakım/duyuru mesajı (`app_config`), belediye çağrı merkezine bilgi.
- TODO: ikinci sağlayıcı sözleşmesi (docs/KARARLAR.md K-013).

## Yedekleme (K-105)
- **Ne:** `infra/backup/backup.sh` — `pg_dump -Fc` doğrudan `age` ile **açık anahtara** şifrelenir; düz döküm diske hiç yazılmaz.
  Dosya `kestelim-<UTC zaman>.dump.age` + `.sha256`, izinler 0600.
- **Ne zaman:** günde bir (öneri 03:15 Europe/Istanbul, düşük trafik), `cron`/systemd timer ile. **Saklama 30 gün**
  (`RETENTION_DAYS`), en yeni yedek saat bozuk olsa da silinmez.
- **Anahtarlar:** yedek sunucusunda yalnızca **açık** anahtar (`AGE_RECIPIENTS_FILE`) durur; betik dosyada gizli anahtar görürse
  çalışmaz. Gizli anahtar çevrimdışı, en az iki kişide (ör. belediye bilgi işlem sorumlusu + geliştirici), mühürlü zarf/donanım
  anahtarı. Birden çok alıcı yazılabilir: anahtarlardan biri kaybolsa da yedek açılır.
  `TODO`: anahtar sahiplerinin adları ve saklama yeri belediyeyle sözleşmede yazılacak.
- **Nereye:** `BACKUP_DIR` veritabanıyla **aynı disk olmamalı**; ayrıca Türkiye'deki ikinci bir konuma (S3 uyumlu kova) eşitlenir.
  `TODO`: barındırma seçilince eşitleme komutu ve kova (KVKK: yurt içi).
- **Dinlenme halinde şifreleme:** yedekler age ile; canlı DB diski için barındırma sağlayıcısının disk şifrelemesi (`TODO`).
- **Haftalık tatbikat:** `infra/backup/drill.sh` (aşağıda). Hata yollarının öz testi: `infra/backup/test.sh`.
  Kapsam (fotoğraflar dahil), üç ayda bir tam tatbikat adımları ve geri yükleme sonrası kontroller: docs/YEDEK-TATBIKAT.md.

## Veritabanı yedekten dönme
**Belirti:** veri kaybı/bozulması, yanlış migration, disk arızası. **Karar:** geri dönüş veri kaybettirir (son yedekten bu yana
yazılanlar). Bu kararı teknik sorumlu + belediye bilgi işlem birlikte verir; denetim kaydına ve olay notuna yazılır.

1. **Yazmayı durdur:** `app_config` ile bakım modu (uygulama bakım ekranı), API kopyalarını durdur ya da salt okunur moda al.
2. **Yedeği seç:** olaydan önceki en yeni dosya; `sha256sum --check` (restore betiği kendisi de denetler).
3. **Boş veritabanı aç** (asla canlı veritabanının üstüne yazma): `createdb kestelim_restore_<tarih>`.
4. **Geri yükle** (gizli anahtar sahibiyle):
   `AGE_IDENTITY_FILE=/güvenli/yer/anahtar ./infra/backup/restore.sh kestelim-….dump.age postgresql://…/kestelim_restore_<tarih>`
   — tek transaction'da; hata olursa hiçbir şey yarım kalmaz. Hedefte tablo varsa betik reddeder.
5. **Doğrula:** `_prisma_migrations` son kaydı beklenen sürüm mü; kritik tablolarda sayım (`users`, `appointments`, `complaints`);
   uygulamadan salt okunur birkaç ekran.
6. **Geçiş:** API'nin `DATABASE_URL`'ini yeni veritabanına çevir, `npx prisma migrate deploy` (yedek eski sürümdeyse),
   **`npm run kvkk:replay-deletions`** (yedekten sonra silinen hesaplar yeniden silinir, K-114; çıktıyı olay notuna yaz),
   `npm run media:verify` (K-113), API'yi aç, bakım modunu kaldır. Eski veritabanını **silme**; incelenmek üzere en az 30 gün sakla (erişimi kısıtla).
7. **Sonra:** kaybolan aralıkta yapılmış randevu/şikayetler için vatandaşa duyuru (uygulama içi + belediye çağrı merkezi);
   olay notu bu dosyanın sonuna.

**Hedefler (öneri, belediyeyle SLA'da netleşecek):** RPO ≤ 24 saat (günlük yedek), RTO ≤ 2 saat.
Daha küçük RPO için sürekli WAL arşivleme (pgBackRest/WAL-G) Faz 5+ — `TODO`.

### Tatbikat kayıtları
| Tarih | Ortam | Kaynak | Sonuç | Süre (yedek / geri yükleme) | Kim |
|---|---|---|---|---|---|
| 2026-12-11 | Geliştirme kabı, yerel PostgreSQL 16 (üretim değil) | Yük testi veritabanı: 37 tablo, 11 537 satır, tüm migration'lar | **OK** — her tablonun satır sayısı ve migration geçmişi aynı | 0 sn / 1 sn (881 KB şifreli döküm) | Claude (API ajanı) |
| 2026-12-18 | Geliştirme kabı, yerel PostgreSQL 16 (üretim değil) | Bir yıllık sentetik hacim (K-111): 60 tablo, 1 756 440 satır, 515 MB | **OK** — ilk denemede izleme eklentisi yüzünden başarısızdı, `restore.sh` düzeltildi (docs/YEDEK-TATBIKAT.md §5) | 8 sn / 8 sn (115,6 MB şifreli döküm) | Claude (API ajanı) |

Üretim verisiyle ilk tatbikat barındırma kurulunca yapılır (`TODO`); her hafta bir satır eklenir.

## Nöbetçi eczane scraper bozulması
- **Belirti:** `data_source_runs` içinde `FAILED`; uygulamada "veri 24 saatten eski" sarı uyarısı.
- **İlk adım:** Eski veri korunur (bozuk veri yazılmaz). Panelden manuel giriş yapılır.
- TODO(Faz 1): alarm kanalı + adapter güncelleme prosedürü.

## Fotoğraf virüs taraması (ClamAV) kesintisi / uyarıları (K-081)
- `complaint-media` kaynaklı uyarılar: **"Virüs taraması yapılamıyor"** → `CLAMAV_HOST` boş; fotoğraflar `UNSCANNED` saklanıyor.
  ClamAV (clamd, TCP 3310) ayağa kaldırılıp `CLAMAV_HOST` verilince bekleyen `UNSCANNED` fotoğraflar kendiliğinden taranır.
- **"Fotoğraf işlenemedi"** → clamd ya da nesne deposu 5 denemede (≈5 dk) yanıt vermedi, satır `FAILED`. Sorun giderilince yeniden
  denemek için: `UPDATE complaint_media SET scan_status='PENDING', scan_attempts=0 WHERE scan_status='FAILED';`
- **"Virüslü fotoğraf engellendi"** → dosya ve küçük resim silindi, satır `INFECTED` (kimseye gösterilmez). Kişisel veri içermez;
  aynı hesaptan tekrarlıyorsa kötüye kullanım olarak incele.

## Kötü sürüm geri alma
- TODO(Faz 5): API container rollback, mobilde `app_config.min_supported_version_code` ile zorunlu güncelleme.

## Bakım modu
- TODO(Faz 1): `app_config.maintenance_message` doldurulunca uygulama bakım ekranı gösterir.
