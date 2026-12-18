# Kişisel Veri İşleme Envanteri ve Veri Akışı — TASLAK 0.1

> **Taslak.** VERBİS kaydı ve envanter yükümlülüğü veri sorumlusu belediyenindir; bu belge geliştiricinin (veri işleyen)
> teknik girdisidir. Hukuki sebepler (KVKK m.5/m.6) **öneridir**, hukukçu onaylamadan kesinleşmez. Saklama süreleri:
> [saklama-ve-imha-politikasi.md](saklama-ve-imha-politikasi.md).

## 1. Veri akışı

```
 Vatandaş (mobil: Android/iOS)                      Belediye personeli (web panel)
   │  HTTPS (TLS 1.2+), jeton cihazda                 │  HTTPS, parola + TOTP, httpOnly çerez
   │  Keystore/Keychain                               │
   ▼                                                  ▼
 ┌──────────────────────────── KESTELİM API (NestJS) ─────────────────────────────┐
 │  girdi doğrulama · yetki (rol + birim kapsamı) · hız sınırı · denetim kaydı     │
 │  loglarda telefon maskeli · fotoğrafta EXIF/GPS silme                          │
 └──┬──────────────┬──────────────┬───────────────┬──────────────┬────────────────┘
    │              │              │               │              │
    ▼              ▼              ▼               ▼              ▼
 PostgreSQL     Nesne deposu    Redis          SMS sağlayıcı   Bildirim (FCM → APNs)
 (yurt içi)     (S3 uyumlu,     (hız sınırı    (OTP: telefon   (cihaz jetonu + kısa
 şifreli yedek  yurt içi;       sayaçları,     + kod)          metin; kişisel veri
 → 2. konum     fotoğraflar)    kişisel veri   TODO(VERİ):     içermez) — yurt dışı
                ClamAV taraması  yok)          sağlayıcı        aktarım değerlendirmesi
                                                                TODO(VERİ)
```

- **Yurt dışı aktarım adayları:** Firebase Cloud Messaging / Apple Push (cihaz jetonu + bildirim metni), Firebase Crashlytics
  (çökme raporu; kişisel veri göndermeyecek şekilde ayarlanacak), hata izleme (Sentry ya da yurt içi eşdeğeri, K-102).
  Bildirim metinleri kişisel veri içermeyecek şekilde yazılır (ör. "Şikayetinizde yeni bir gelişme var", K-082). KVKK m.9
  değerlendirmesi ve gerekiyorsa standart sözleşme/açık rıza `TODO(VERİ)` (hukuk).
- **Harita:** OpenStreetMap karoları istemciden çekilir; konum sunucuya gönderilmez, yalnızca kişi şikayet/ilan kaydına
  eklerse kayıtla birlikte gelir.

## 2. Envanter

| # | Süreç | Veri sahibi | Veri kategorileri | Amaç | Hukuki sebep (öneri) | Alıcılar | Saklama |
|---|---|---|---|---|---|---|---|
| 1 | Giriş (OTP) | Vatandaş | Telefon, IP, kod özeti | Kimlik doğrulama, kötüye kullanımı önleme | m.5/2-c sözleşmenin ifası; m.5/2-f meşru menfaat (IP sınırı) | SMS sağlayıcı (telefon + kod) | 24 saat |
| 2 | Hesap / profil | Vatandaş | Ad-soyad, telefon, mahalle, bildirim tercihleri, KVKK onay sürümü | Hizmetin sunulması, mahalleye özel bilgi | m.5/2-c | — | Hesap süresi + 30 gün |
| 3 | Bildirimler | Vatandaş | Cihaz jetonu, platform, uygulama sürümü | Push bildirimi | Açık rıza (bildirim izni, tercihlerle ayrıca kapatılabilir) | FCM/APNs | Hesap süresi |
| 4 | Randevu | Vatandaş | Randevu zamanı, hizmet, not, kod/QR | Belediye hizmeti randevusu | m.5/2-c; m.5/2-e (kamu hizmeti kaydı) | İlgili birim personeli | `TODO(VERİ)` |
| 5 | Kütüphane | Vatandaş | Masa/oda rezervasyonu, giriş saati, gelmeme sayısı, etkinlik kaydı | Kaynak paylaşımı, adil kullanım kuralları | m.5/2-c | Kütüphane görevlisi | `TODO(VERİ)` |
| 6 | Şikayet / talep | Vatandaş (ve vatandaş adına giren personel) | Metin, konum, adres, fotoğraf, iletişim bilgisi, memnuniyet puanı | Talebin çözülmesi, SLA takibi | m.5/2-e hukuki yükümlülük (belediye mevzuatı) / m.5/2-c | Birim personeli, müdür; başka kuruma yönlendirmede **veri aktarılmaz** (kişiye numara gösterilir) | `TODO(VERİ)` (belediye arşiv mevzuatı) |
| 7 | Kayıp / bulunan | Vatandaş | İlan metni, yer, fotoğraf, isteğe bağlı telefon | Eşyanın sahibine ulaşması | Açık rıza (telefon paylaşımı isteğe bağlı) / m.5/2-c | Telefon yalnızca girişli vatandaşa tek ilan için; moderatör | 60 gün yayın |
| 8 | Fotoğraf yarışması | Vatandaş | Fotoğraf, fotoğrafçı adı (takma ad olabilir), açıklama, oy | Yarışma; izin verilirse galeri | Açık rıza (hak onayı; galeri izni ayrı, K-127) | Moderatör; halk (onaylı fotoğraf ve fotoğrafçı adı) | Yarışma arşivi; hesap silmede kaldırılır |
| 9 | Anket | Vatandaş | Tek oy kaydı (kimin oy verdiği) ve gizli yanıt (kimin verdiğinden ayrı) | Vatandaş katılımı | m.5/2-f / açık rıza | Yalnız toplu sonuç | `TODO(VERİ)` |
| 10 | Personel hesabı | Personel | Ad, e-posta, rol, birim, parola özeti, şifreli TOTP sırrı, giriş zamanı | Panel erişimi ve yetkilendirme | m.5/2-c (iş sözleşmesi), m.5/2-ç | — | Görev süresi; `TODO(VERİ)` |
| 11 | Denetim kaydı | Personel, vatandaş | Aktör kimliği, işlem, değişen alanlar (telefon maskeli), IP, tarayıcı | Hesap verebilirlik, güvenlik | m.5/2-ç hukuki yükümlülük, m.5/2-f | Yönetici, SUPER_ADMIN | Değiştirilemez; süre `TODO(VERİ)` |
| 12 | Yedekleme | Hepsi | Veritabanının tamamı (şifreli) | İş sürekliliği | m.5/2-f | Anahtar sahipleri (en az 2 kişi) | 30 gün |
| 13 | Vefat ilanı (kapalı özellik) | Vefat eden kişi, aile | Ad, doğum yılı, cenaze bilgisi, ailenin yazılı talebi kaydı | Kamu duyurusu (aile talebiyle) | Aile talebi / açık rıza — **belediye onayı olmadan açılmaz** (K-121) | Halk (süreli) | Süre sonunda yayından kalkar; kayıt süresi `TODO(VERİ)` |

## 3. Teknik ve idari tedbirler (özet)
Ayrıntı: docs/KVKK/README.md "Şu an kodda uygulanan teknik kontroller", docs/GUVENLIK-TARAMASI.md, docs/RUNBOOK.md.
- Erişim: rol + birim kapsamı her uçta sunucuda denetlenir; IDOR envanteri ve otomatik testleri (K-100).
- Şifreleme: aktarımda TLS; jetonlar ve OTP yalnızca özetle; TOTP sırrı AES-GCM ile; yedekler `age` ile; disk şifrelemesi
  barındırma sağlayıcısında `TODO`.
- İzleme: denetim kaydı değiştirilemez; hız sınırları; güvenlik taraması (OWASP ZAP, K-123).
- İhlal müdahalesi: RUNBOOK "Kişisel veri ihlali" bölümü (Kurul'a 72 saat).
