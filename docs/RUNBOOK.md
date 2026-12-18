# RUNBOOK — Olay Müdahale

> Senaryolar: belirti → ilk 15 dk → kalıcı çözüm → iletişim. Yedekleme ve geri dönüş yerel tatbikatla doğrulandı (K-105);
> diğer senaryolar üretim barındırması kurulunca tatbikatla sınanacak (CLAUDE.md §11). Komutlardaki `psql` bağlantısı, yalnızca
> olay sorumlusunun erişebildiği yönetici bağlantısıdır; her elle SQL olay notuna yazılır.

## 0. Genel olay müdahale süreci

### Önem dereceleri
| Derece | Örnek | İlk yanıt | Kim haberdar edilir |
|---|---|---|---|
| **S1 — Kritik** | API tamamen kapalı; kişisel veri sızıntısı şüphesi; çift rezervasyon / veri bozulması; yanlış ACIL push | 15 dk | Teknik sorumlu + belediye bilgi işlem sorumlusu (telefonla), gerekirse belediye iletişim birimi |
| **S2 — Yüksek** | Giriş (OTP) çalışmıyor; randevu alınamıyor; eczane verisi 24 saatten eski; fotoğraf yüklenemiyor | 1 saat | Teknik sorumlu + bilgi işlem (mesajla) |
| **S3 — Orta** | Tek bir ekran/uç hatalı; bildirimler gecikmeli; panelde rapor üretilemiyor | 1 iş günü | Teknik sorumlu |
| **S4 — Düşük** | Görsel bozukluk, yazım hatası | Sonraki sürüm | — |

`TODO(VERİ)`: nöbet listesi (ad, telefon) ve belediye tarafındaki karşılıkları hizmet sözleşmesinde yazılacak (CLAUDE.md §12).

### Roller (küçük ekip için)
- **Olay sorumlusu:** kararları verir, zaman çizelgesini tutar. Tek kişi bile olsa notu tutmak zorunludur.
- **Uygulayıcı:** komutları çalıştırır (olay sorumlusu da olabilir; S1'de mümkünse ikinci kişi komutları gözden geçirir).
- **İletişim:** belediye ve vatandaş duyuruları (S1/S2'de belediye iletişim birimi onayıyla).

### İlk 15 dakika
1. **Doğrula:** `GET /health` (canlılık) ve `GET /health/ready` (veritabanı); `/metrics` (iç ağ, `METRICS_TOKEN`) hata oranı ve
   gecikme; API logunda `requestId` ile örnek hatayı bul. Tek bir istemci mi, herkes mi?
2. **Dereceyi belirle** ve olay notunu aç (aşağıdaki şablon). Saatleri Europe/Istanbul yaz.
3. **Kanamayı durdur** (kalıcı çözümden önce): bakım modu (§ Bakım modu), sorunlu özelliği kapat (`feature_flags`), son sürümü
   geri al (§ Kötü sürüm geri alma), sorunlu işi durdur (`JOBS_ENABLED=false` ile tek kopyada).
4. **Kişisel veri etkileniyor mu?** Evetse veya bilinmiyorsa → § Kişisel veri ihlali, saat hemen başlar.
5. Vatandaşı etkiliyorsa uygulama içi duyuru / bakım mesajı; telefonla randevu ve şikayet yolu her zaman açık kalır (§9).

### Olay notu şablonu (bu dosyanın sonuna ya da olay klasörüne)
```
Olay: <kısa ad>            Derece: S?      Sorumlu: <ad>
Başlangıç (fark edilme):  <tarih saat>     Bitiş: <tarih saat>
Etki: kim, ne kadar süre, kaç kayıt; kişisel veri etkilendi mi
Zaman çizelgesi: saat — ne görüldü / ne yapıldı / kim yaptı
Kök neden:
Kalıcı çözüm ve takip işleri (sahibi, tarihi):
```
S1 ve S2 için olaydan sonraki 5 iş günü içinde suçlamasız değerlendirme yapılır; takip işleri `docs/KARARLAR.md` ya da iş
takibine girer.

## Kişisel veri ihlali (KVKK m.12/5)
**Belirti:** yetkisiz erişim şüphesi (beklenmeyen yönetici girişi, IDOR, sızmış yedek/anahtar, yanlış kişiye giden veri,
herkese açık depoda dosya), çalınmış personel hesabı, gizli anahtarın depoya girmesi.

1. **Sınırla (ilk saat):** ilgili hesapları askıya al / oturumları iptal et (§ Gizli anahtar ve oturumlar), sızan anahtarı döndür,
   açık kalan erişimi kapat. Kanıtı **silme**: logları, `audit_logs` (zaten değiştirilemez) ve ilgili dosyaları koru.
2. **Veri sorumlusuna bildir (belediye):** geliştirici veri işleyendir; ihlali fark eder etmez, gecikmeden veri sorumlusuna
   yazılı bildirir (DPA taslağındaki iletişim adresi, `TODO(VERİ)`).
3. **Kurul'a bildirim:** veri sorumlusu, ihlali öğrendiği andan itibaren **en geç 72 saat** içinde Kişisel Verileri Koruma
   Kurulu'na bildirir (Kurul'un 2019/10 sayılı kararı; Kurul'un ihlal bildirim formu). Geç kalınırsa gerekçesi de bildirilir.
   Geliştirici formun teknik kısmını hazırlar: ne oldu, ne zaman, hangi veri kategorileri, kaç kişi/kayıt, alınan tedbirler.
4. **İlgili kişilere bildirim:** etkilenen vatandaşlara makul en kısa sürede (uygulama içi + SMS ya da belediyenin seçtiği yol);
   sade dille: ne oldu, hangi bilgileriniz, ne yaptık, ne yapmalısınız, kime başvurabilirsiniz.
5. **Kapsam belirleme:** `audit_logs` (aktör, IP, zaman), erişim logları, nesne deposu erişim kayıtları. Hangi tablolar /
   kaç kişi — envantere göre (docs/KVKK/isleme-envanteri.md).
6. **Kayıt:** olay notu + ihlal kayıt defteri (Kurul ihlal olmasa da kaydı ister; veri sorumlusunda tutulur).

## Gizli anahtar ve oturumlar
Sırlar ortam değişkeni / secret manager'dadır, depoda değildir (`.env.example` yalnızca yer tutucu). Bir sır depoya girdiyse
gitleaks CI'da yakalar; geçmişten silmek yetmez, **sır döndürülür**.

| Sır | Döndürünce ne olur | Ek adım |
|---|---|---|
| `JWT_ACCESS_SECRET` | Tüm erişim jetonları geçersiz (≤ 15 dk ömürlü); uygulamalar yenileme jetonuyla sessizce yeni jeton alır | Saldırgan yenileme jetonu da çaldıysa: aşağıdaki SQL ile oturumları iptal et |
| `OTP_PEPPER` | Bekleyen giriş kodları geçersiz (kullanıcı yeni kod ister) | Yok |
| `TOTP_ENCRYPTION_KEY` | Şifreli TOTP sırları **çözülemez**: tüm personel 2FA'yı yeniden kurar | Önce ADMIN ile 2FA sıfırlama planla (panel "2FA sıfırla"); aceleyle değiştirme |
| `METRICS_TOKEN` | Prometheus kazıması durur | Prometheus yapılandırmasını aynı anda güncelle |
| SMS / S3 / Sentry kimlik bilgileri | İlgili hizmet yeni anahtarla devam eder | Sağlayıcı panelinden eskisini iptal et |
| Yedek `age` anahtarı | Eski yedekler eski gizli anahtarla açılır | Yeni açık anahtarı `AGE_RECIPIENTS_FILE`'a ekle, eskisini 30 gün (son eski yedek silinene kadar) güvenle sakla |

Oturumları iptal etmek (yenileme jetonları yalnızca özetle saklanır; iptal geri alınamaz, kişi yeniden giriş yapar):
```sql
-- Tek kişi (ör. çalınmış telefon):
UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = '<uuid>' AND revoked_at IS NULL;
-- Tüm personel oturumları:
UPDATE refresh_tokens SET revoked_at = now() WHERE audience = 'STAFF' AND revoked_at IS NULL;
-- Herkes (yalnızca S1, yaygın jeton sızıntısında):
UPDATE refresh_tokens SET revoked_at = now() WHERE revoked_at IS NULL;
```
Vatandaş kendi oturumlarını uygulamadan kapatabilir ("Tüm cihazlardan çıkış", K-034). Personel hesabını askıya almak ve kilit
açmak panelden yapılır (K-072); her işlem denetim kaydına girer.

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

## Nöbetçi eczane verisi bozulması
- **Belirti:** `data_source_runs` içinde `FAILED` ya da `PARTIAL` satırları; `AlertNotifier` uyarısı (şimdilik yalnızca log —
  `TODO`: Telegram/e-posta adaptörü barındırma ile); uygulamada "veri 24 saatten eski" sarı uyarısı
  (`PHARMACY_STALE_AFTER_HOURS`).
- **Tasarım gereği:** doğrulamadan geçmeyen veri yazılmaz, eski veri korunur, elle girilmiş nöbetler ezilmez (K-018, K-050).
- **İlk 15 dk:** son başarılı çalışmayı gör:
  `SELECT source, status, started_at, record_count, error FROM data_source_runs ORDER BY started_at DESC LIMIT 10;`
  Bugünün nöbetçileri eksikse **panel → Nöbetçi eczane → elle nöbet gir** (CONTENT_EDITOR); kaynak olarak Eczacı Odası
  telefonla doğrulaması yazılır.
- **Kalıcı:** kaynak site yapısı değiştiyse yalnızca adapter (`PharmacySource`) ve fixture testi güncellenir; kaynak izni
  (`PHARMACY_SOURCE_PERMISSION_REF`) üretimde zorunlu — izin yoksa kazıma açılmaz.
- **İletişim:** gerekirse duyuru: "Nöbetçi eczane bilgisi geçici olarak elle güncelleniyor; lütfen gitmeden önce arayın."

## Fotoğraf virüs taraması (ClamAV) kesintisi / uyarıları (K-081)
- `complaint-media` kaynaklı uyarılar: **"Virüs taraması yapılamıyor"** → `CLAMAV_HOST` boş; fotoğraflar `UNSCANNED` saklanıyor.
  ClamAV (clamd, TCP 3310) ayağa kaldırılıp `CLAMAV_HOST` verilince bekleyen `UNSCANNED` fotoğraflar kendiliğinden taranır.
- **"Fotoğraf işlenemedi"** → clamd ya da nesne deposu 5 denemede (≈5 dk) yanıt vermedi, satır `FAILED`. Sorun giderilince yeniden
  denemek için: `UPDATE complaint_media SET scan_status='PENDING', scan_attempts=0 WHERE scan_status='FAILED';`
- **"Virüslü fotoğraf engellendi"** → dosya ve küçük resim silindi, satır `INFECTED` (kimseye gösterilmez). Kişisel veri içermez;
  aynı hesaptan tekrarlıyorsa kötüye kullanım olarak incele.

## Redis kesintisi
- **Belirti:** logda Redis bağlantı uyarıları; `/metrics`'te kuyruk işleri durur.
- **Tasarım gereği zarif bozulma (K-054, K-125):** zamanlanmış işler süreç içi zamanlayıcıya + DB advisory kilidine düşer (çoklu
  kopyada iş iki kez koşmaz); OTP hız sınırı DB sayımına, panel girişi sınırı süreç içine düşer. API yanıt vermeye devam eder.
- **Dikkat:** süreç içi panel giriş sınırı kopya başınadır (N kopya = N kat deneme hakkı); kesinti uzarsa kopya sayısını azalt
  ya da Redis'i öncelikle geri getir. Redis geri gelince ek işlem gerekmez (bağlantı yenilenir).

## Nesne deposu (fotoğraflar) kesintisi
- **Belirti:** yüklemelerde 503 `MEDIA_UNAVAILABLE`; listelerde fotoğraf bağlantısı `null`.
- Şikayet fotoğrafsız kaydedilebilir (mobil offline kuyruk fotoğrafları sonra gönderir); kayıp/bulunan ve yarışma gönderisi
  fotoğraf kaydedilemezse **geri alınır** (yarım kayıt kalmaz, hak yanmaz). Depo dönünce ek işlem gerekmez.
- Depo kalıcı kaybolduysa: veritabanındaki `file_key`'ler ikinci konumdaki kopyadan geri yüklenir (`TODO`: depo çoğaltması
  barındırma ile).

## Veritabanı yavaşlığı / bağlantı tükenmesi
- **Belirti:** p95 gecikme artışı, `/health/ready` zaman aşımı, logda havuz bekleme hataları.
- **İlk adım:** `SELECT pid, now()-query_start AS süre, state, left(query,120) FROM pg_stat_activity WHERE state <> 'idle' ORDER BY 2 DESC;`
  uzun süren sorguyu `SELECT pg_cancel_backend(<pid>);` ile iptal et (asla `pg_terminate_backend` ile migration'ı kesme).
- Toplam bağlantı = kopya sayısı × `DATABASE_POOL_MAX` (K-124); PostgreSQL `max_connections`'ı aşmamalı (PgBouncer önerilir).
- Disk dolduysa: önce yedek/log dizinleri; veritabanı dosyalarına elle dokunma.

## Bildirim (push) kesintisi ya da yanlış bildirim
- **Gecikme / FCM hatası:** kampanyalar 500'lük parçalar hâlinde, kaldığı yerden devam eder (K-036); FCM dönünce kendiliğinden
  sürer. Gönderim raporu panelde.
- **Yanlış / yanlış kitleye ACIL bildirim (S1):** zamanlanmış kampanyayı panelden **iptal et** (gönderilmemiş parçalar durur;
  giden geri alınamaz). Hemen düzeltme duyurusu (aynı hedef kitle, "Az önce yanlışlıkla gönderilen bildirimi dikkate almayın").
  ACIL türü yalnızca yönetici rolüyle gönderilebilir (K-036); kim gönderdi denetim kaydında.

## Kötü sürüm geri alma
**API:**
1. Önceki imaja dön (konteyner etiketi; `TODO`: barındırma seçilince komut). API durumsuzdur, kopyalar sırayla değiştirilir.
2. **Migration geri alınmaz** (Prisma'da otomatik "down" yok). Bu yüzden migration'lar **geriye uyumlu** yazılır: önce sütun
   ekle (eski kod onu görmezden gelir), kodu dağıt, sonraki sürümde eskisini kaldır. Bozuk bir migration'da: düzeltici yeni
   migration (ileri doğru); veri bozulduysa § Veritabanı yedekten dönme.
3. Yayın öncesi kontrol listesi: docs/RELEASE_CHECKLIST.md.

**Mobil:** mağazada önceki sürüme dönülemez; kademeli yayında (%5→%20→%100) yayını **durdur** (Play Console "halt rollout",
App Store "Pause Phased Release"), düzeltilmiş sürümü yayınla. Güvenlik açığı içeren eski sürümleri kapatmak için zorunlu
güncelleme:
```sql
INSERT INTO app_config (id, key, value, updated_at) VALUES (gen_random_uuid(), 'min_version_android', '"1.4.2"', now())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
-- iOS: 'min_version_ios'; "güncelleme var" ipucu: 'latest_version_android' / 'latest_version_ios'
```
Biçim `MAJOR.MINOR.PATCH`; bozuk değer yok sayılır ve loglanır (istemciler kilitlenmez). Zorunlu güncelleme yalnızca güvenlik
gerekçesiyle (CLAUDE.md §11).

## Bakım modu
Uygulama `GET /api/v1/app-config` yanıtındaki `maintenance` alanına göre bakım ekranı gösterir. Panel ekranı henüz yok; SQL ile:
```sql
INSERT INTO app_config (id, key, value, updated_at)
VALUES (gen_random_uuid(), 'maintenance', '{"enabled": true, "message": "Sistem bakımda. Randevu için belediyeyi arayabilirsiniz."}', now())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
-- Kapatmak:
UPDATE app_config SET value = '{"enabled": false}', updated_at = now() WHERE key = 'maintenance';
```
`app-config` yanıtı CDN'de kısa süre önbelleklenebilir; açılış birkaç dakika sürebilir. **API bakım modunda yazmayı kendisi
reddetmez** — yazmayı gerçekten durdurmak gerekiyorsa (ör. yedekten dönüş) API kopyalarını durdur. Mesajda her zaman telefon
alternatifi olsun (§9).
