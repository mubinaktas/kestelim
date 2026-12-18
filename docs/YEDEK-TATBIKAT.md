# Yedekleme ve Geri Yükleme Tatbikatı

> CLAUDE.md §10.2 ("şifreli yedek, günlük, 30 gün saklama, haftalık geri dönüş tatbikatı"), §11 (RUNBOOK). Kararlar: K-105
> (betikler), K-113 (bu belge, eklenti düzeltmesi, fotoğraf denetimi). Olay anındaki adımlar: docs/RUNBOOK.md
> "Veritabanı yedekten dönme". Bu belge **tatbikatı** ve yedeklemenin **kapsamını** anlatır.

## 1. Ne yedekleniyor, ne yedeklenmiyor

| Varlık | Nasıl | Saklama | Durum |
|---|---|---|---|
| PostgreSQL (tüm tablolar, migration geçmişi, eklentiler) | `infra/backup/backup.sh`: `pg_dump -Fc` → `age` (açık anahtar), günde bir | 30 gün | ✅ betik + tatbikat |
| Fotoğraflar (nesne deposu: şikayet, kayıp/bulunan, yarışma, galeri) ve KVKK silme günlüğü (K-114) | Kovada **sürümleme** + yurt içi ikinci konuma **çoğaltma** (sağlayıcı özelliği) | Eski sürümler 30 gün (veritabanı yedekleriyle aynı) | ⬜ barındırma seçilince (`TODO`) |
| Sırlar (JWT, OTP pepper, TOTP anahtarı, S3/SMS kimlikleri) | Secret manager; **TOTP anahtarı kaybolursa personel 2FA'sı yeniden kurulur** | — | ⬜ barındırma |
| `age` gizli anahtarı | Çevrimdışı, en az iki kişide (K-105) | — | `TODO(VERİ)`: anahtar sahipleri |
| Redis | Yedeklenmez: yalnız hız sınırı sayaçları ve iş kuyruğu; kaybı zararsız (işler idempotent, K-054) | — | bilinçli |
| Uygulama logları | Barındırmanın log sistemi | 30 gün | ⬜ |

**Fotoğraflar için neden sürümleme + çoğaltma** (ayrı bir döküm yerine): dosyalar değişmez (her yükleme yeni anahtar), sayıları
büyür; sağlayıcının nesne sürümlemesi silinen/üzerine yazılan dosyayı 30 gün geri getirebilir, çoğaltma bölge/hesap kaybına karşı
korur. KVKK notu: kalıcı silinen fotoğraf (hesap silme, reddedilen ilan) eski sürüm olarak 30 gün daha durur; saklama
politikasındaki "yedekler 30 gün" satırıyla aynı süre ve aynı erişim kısıtı (docs/KVKK/saklama-ve-imha-politikasi.md).

## 2. Haftalık otomatik tatbikat (`infra/backup/drill.sh`)
Yedek al → **yeni, boş** bir veritabanına geri yükle → her tablonun satır sayısını ve migration geçmişini karşılaştır → sil.
Çıkış 0 değilse alarm. Gizli anahtar tatbikat makinesinde yalnızca tatbikat süresince bulunur (anahtar sahibi getirir) ya da
tatbikata özel ayrı bir anahtar çifti yedeğin ikinci alıcısı olarak eklenir (K-105: birden çok alıcı).
```bash
SOURCE_DATABASE_URL=…(okuma kopyası olabilir) ADMIN_DATABASE_URL=…(CREATE DATABASE yetkili) \
AGE_RECIPIENTS_FILE=/etc/kestelim/backup.pub AGE_IDENTITY_FILE=/güvenli/drill.key infra/backup/drill.sh
```
Hata yollarının öz testi: `ADMIN_DATABASE_URL=… [SUPERUSER_DATABASE_URL=…] infra/backup/test.sh` (13 kontrol: yanlış anahtar,
oynanmış dosya, dolu hedef, yedek sunucusunda gizli anahtar, saklama süresi, izleme eklentisi atlama…).

## 3. Üç ayda bir tam tatbikat (elle, ~1 saat)
Haftalık tatbikat "döküm açılıyor mu"yu kanıtlar; tam tatbikat "hizmet geri gelir mi"yi ve geri dönüş süresini (RTO) ölçer.
Her adımın saatini not et.

1. **Yedeği seç:** dünkü döküm; ikinci konumdaki kopyadan indir (ikinci konum da çalışıyor mu?). `sha256sum --check`.
2. **Anahtar sahibini çağır:** gizli anahtarın erişilebilir olduğunu kanıtla (anahtar kaybı en olası felakettir).
3. **Boş veritabanı aç ve geri yükle:** `createdb kestelim_tatbikat_<tarih>` →
   `AGE_IDENTITY_FILE=… infra/backup/restore.sh <döküm> <url>`. Kaynakta izleme eklentisi (`pg_stat_statements`) varsa
   süper kullanıcı olmayan rolle yükleme onu atlar ve bunu yazar (`RESTORE_SKIP_EXTENSIONS`); zorunlu `pg_trgm` asla atlanmaz.
4. **Migration'ı ileri al:** `DATABASE_URL=… npx prisma migrate deploy` (yedek eski sürümdeyse); `npx prisma migrate status`.
5. **API'yi bu veritabanıyla başlat** (ayrı port, `JOBS_ENABLED=false`): `GET /health/ready` → 200, `db: up`.
6. **Duman testi:** ana sayfa, nöbetçi eczane, bir vatandaşın Randevularım ve Bildirimlerim (test hesabı), panelde gelen kutusu
   ve denetim kaydı. Hata yoksa geçti.
7. **Fotoğraf denetimi:** `npm run media:verify` (aynı `DATABASE_URL`, üretim kovasına salt okunur kimlik) — veritabanının
   işaret ettiği her dosya depoda mı? Eksik varsa kovanın eski sürümlerinden/ikinci konumdan getir; getirilemeyen dosya için
   uygulama zaten "fotoğraf yok" gösterir (bağlantı `null`).
8. **KVKK:** `npm run kvkk:replay-deletions` (§4). Tatbikatta en az bir test hesabını yedekten *sonra* silip yeniden
   uygulamanın onu tekrar sildiğini gör.
9. **Kapat:** API'yi durdur, tatbikat veritabanını sil, RUNBOOK "Tatbikat kayıtları" tablosuna satır ekle (süreler, sonuç, kim).

## 4. Geri yüklemeden sonra (gerçek olayda da)
- **Yedekten sonra yazılanlar kaybolur** (RPO ≤ 24 saat): o aralıktaki randevu/şikayetler için duyuru (RUNBOOK).
- **Yedekten sonra hesabını silenler (K-114):** geri yüklenen veritabanında bu hesaplar yeniden *etkin* görünür ve silme
  kaydı (`audit_logs`) da aynı veritabanında olduğu için kaybolmuştur — kişinin silme talebi geri alınmış olurdu. Bu yüzden
  her silme ayrıca nesne deposuna, veritabanı **dışına** yazılır (`kvkk/deleted-accounts/<zaman>_<uuid>`; telefon/ad yok;
  40 gün tutulur). **API trafiğe açılmadan önce** `npm run kvkk:replay-deletions` çalıştırılır: günlükte olup geri yüklenen
  veritabanında etkin görünen hesaplar özgün silme zamanıyla yeniden silinir (oturumlar biter, gelecek randevular iptal,
  açık ilanlar kapanır), denetim kaydı `ACCOUNT_DELETION_REPLAYED`. Komut idempotenttir; çıktısındaki `replayed` sayısı
  olay notuna yazılır. Kova da kaybolduysa günlük, kovanın çoğaltılmış kopyasından gelir (§1).
- **Yedekten sonra silinen fotoğraflar** (KVKK süpürmesi): veritabanı onları yeniden gösterir ama dosya yoktur; `media:verify`
  bunları "eksik" raporlar — bu durumda dosyayı **geri getirme**: silmeler yeniden uygulanınca (K-114) saatlik süpürmeler
  satırları da kaldırır.
- Saklama işi (`retention`) ilk çalıştığında, yedekte "silinmiş" görünen ve 30 günü dolmuş hesapları anonimleştirir (iş
  idempotent).

## 5. Ölçülen tatbikat (2026-12-18, geliştirme kabı)
| | Sonuç |
|---|---|
| Veri | `infra/perf/seed-volume.sql` (K-111): bir yıllık hedef ölçek, 60 tablo, **1 756 440 satır**, veritabanı 515 MB |
| Yedek | 115,6 MB şifreli döküm, **8 sn** |
| Geri yükleme | **8 sn** (dizinler dahil), boş veritabanına, tek işlem |
| Karşılaştırma | Her tablonun satır sayısı ve migration geçmişi **aynı** |
| Bulunan sorun | Kaynakta `pg_stat_statements` varken (K-111 önerisi) süper kullanıcı olmayan rolle geri yükleme **tamamen başarısız** oluyordu (`permission denied to create extension`; tek işlem olduğu için hiçbir şey yüklenmedi). Düzeltme: `restore.sh` içindekiler listesinden yalnız izleme eklentilerini çıkarır (`RESTORE_SKIP_EXTENSIONS`), dökümü diske açmadan iki geçişte okur. |
| İkinci bulgu | İçindekiler listesi okunurken `age`'in SIGPIPE ile bitmesi `pipefail` yüzünden betiği **sessizce** durduruyordu; artık beklenen durum, gerçek hatalar (yanlış anahtar) yine durdurur. |

Sonuç: bu ölçekte RTO'nun belirleyeni veri boyutu değil, insanlar (anahtar sahibine ulaşmak, karar, duyuru). Öneri RTO ≤ 2 saat
rahat; üretim donanımında ve gerçek veriyle ilk tam tatbikat barındırma kurulunca (`TODO`).
