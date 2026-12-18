# Kişisel Veri Saklama ve İmha Politikası — TASLAK 0.1

> **Taslak.** Hukuki incelemeden (KVKK uzmanı/avukat) ve veri sorumlusu belediyenin onayından geçmeden yürürlüğe girmez
> (docs/KVKK/README.md). Bu belge, 6698 sayılı KVKK ve "Kişisel Verilerin Silinmesi, Yok Edilmesi veya Anonim Hale
> Getirilmesi Hakkında Yönetmelik" kapsamında belediyenin hazırlayacağı politikaya **teknik girdi** olarak yazıldı: her satır
> kodda **bugün gerçekten ne olduğunu** söyler. Kodda olmayan bir şey "planlanan" diye işaretlenir.
>
> Hazırlayan: geliştirici (veri işleyen). Veri sorumlusu: belediye (sözleşmeden sonra; öncesinde pilotu yürüten taraf).
> Kaynak: `apps/api` (Prisma şeması, `RetentionService`, hesap silme ve anonimleştirme), docs/KARARLAR.md.

## 1. İlkeler
- **Veri minimizasyonu:** vatandaştan yalnızca telefon, ad-soyad ve mahalle alınır; T.C. kimlik no, doğum tarihi alınmaz
  (CLAUDE.md §10.1). Konum yalnızca kişi izin verip kullandığı anda, şikayet/ilan kaydının parçası olarak alınır.
- **Silme yerine anonimleştirme:** belediyenin hizmet kaydı olarak tutması gereken kayıtlar (randevu, şikayet) silinmez;
  kişiyle bağı kopartılır (kişi alanları boşaltılır, serbest metin "[kişisel veri silindi]" olur). İstatistik bozulmaz.
- **İki aşamalı hesap silme:** "Hesabımı sil" anında hesap kapanır, oturumlar ve cihazlar silinir, gelecekteki işlemler iptal
  edilir, herkese açık içerik yayından kalkar. **30 gün** sonra (geri dönüş ve kötüye kullanım incelemesi süresi) kalan kişisel
  alanlar kalıcı olarak anonimleştirilir (K-028). Süre `ACCOUNT_ANONYMIZE_AFTER_DAYS` ile ayarlanır.
- **Otomatik imha:** süreler saatlik çalışan işlerle uygulanır (`retention`, `lost-found-sweep`, `photo-contest-sweep`); elle
  işlem beklenmez. Her anonimleştirme denetim kaydına (`audit_logs`, `ACCOUNT_ANONYMIZED`) yazılır.
- **Fotoğraflar:** yüklenen her fotoğrafın EXIF/GPS ve cihaz bilgisi kaydedilmeden önce silinir (K-046); dosyalar özel depoda
  durur, yalnızca kısa ömürlü imzalı bağlantıyla gösterilir.

## 2. Saklama süreleri tablosu

Durum: ✅ kodda uygulanıyor · 🟡 kısmen / varsayım · ⬜ planlanan · `TODO(VERİ)` belediye/hukuk teyidi gerekir.

| Veri kategorisi | Nerede (tablo) | Süre | Süre sonunda / hesap silinince | Durum |
|---|---|---|---|---|
| OTP istekleri (telefon, kod özeti, IP) | `otp_requests` | **24 saat** | Satır silinir (`retention` işi, saatlik) | ✅ |
| Vatandaş hesabı (telefon, ad, mahalle, bildirim tercihleri, KVKK onay sürümü/zamanı) | `users` | Hesap açık kaldıkça | Silmede hesap kapanır; 30 gün sonra telefon, ad, mahalle, tercihler, onay bilgisi **boşaltılır**, satır kimliksiz kalır | ✅ |
| Oturum jetonları (yalnızca özet) | `refresh_tokens` | Erişim 15 dk, yenileme 30 gün | Silmede iptal edilir, anonimleştirmede silinir. Süresi dolmuş satırlar **süre bitiminden 30 gün sonra** silinir (çalınma tespiti için; dal `feat/api-faz5-token-retention`, K-110) | ✅ (K-110 birleşince) |
| Cihaz kayıtları (FCM jetonu, platform, sürüm) | `devices` | Hesap açık kaldıkça | Silmede hemen silinir | ✅ |
| Randevular (zaman, hizmet, durum, not) | `appointments`, `library_reservations` | Belediye hizmet kaydı: `TODO(VERİ)` | Silmede gelecek randevular iptal; anonimleştirmede not ve tekrar anahtarı silinir, zaman/durum istatistik için kalır | ✅ (süre `TODO(VERİ)`) |
| Kütüphane etkinlik kayıtları | `library_event_registrations` | `TODO(VERİ)` | Silmede gelecek kayıtlar iptal; anonimleştirmede tekrar anahtarı silinir | ✅ |
| Şikayet / talep (metin, konum, adres, mahalle) | `complaints`, `complaint_events` | Belediye mevzuatına göre: `TODO(VERİ)` (belediye arşiv mevzuatı) | Anonimleştirmede kişi bağı, iletişim adı/telefonu, memnuniyet notu ve kişinin zaman çizelgesindeki kendi yazdıkları silinir; olay türü/zamanı ve personel yanıtları kalır (K-049) | ✅ (süre `TODO(VERİ)`) |
| Şikayet fotoğrafları | `complaint_media` + nesne deposu | Şikayetle birlikte | Yükleyen bağı anonimleştirmede kopar; dosya şikayet kaydıyla kalır (kanıt). Virüslü dosya hemen silinir | 🟡 (şikayetle aynı süre) |
| "Ben de yaşıyorum" destekleri | `complaint_supports` | Şikayetle birlikte | Anonimleştirmede silinir | ✅ |
| Kayıp/bulunan ilanları (metin, yer, isteğe bağlı telefon) | `lost_found_posts` | Yayında en çok **60 gün** | Süre dolunca kapanır ve **telefon silinir**; kapanan/reddedilen ilanın fotoğrafları saatlik işle silinir. Hesap silinince açık ilan hemen kapanır; anonimleştirmede başlık/açıklama/yer silinir (K-088) | ✅ |
| Kayıp/bulunan "bildir" kayıtları | `lost_found_reports` | Moderasyon bitince sayım için kalır | Anonimleştirmede bildiren ve not silinir (K-126) | ✅ |
| Fotoğraf yarışması gönderileri | `photo_contest_entries`, `community_media` | Yarışma arşivi 1 yıl listelenir; kayıt süresi `TODO(VERİ)` | Hesap silinince gönderi geri çekilir, fotoğraf saatlik işle silinir; anonimleştirmede başlık/fotoğrafçı adı "[silindi]" (K-089). Galeriye alınmış kopya hemen gizlenir, sonra silinir (K-127) | ✅ |
| Yarışma oyları | `photo_contest_votes` | Yarışmayla birlikte | Anonimleştirmede kişi bağı kopar, oy sayısı kalır | ✅ |
| Anket oyları | `survey_ballots`, `survey_answers` | Anketle birlikte | Oy gizli (yanıt ile kişi ayrı tutulur, K-087); hesap satırı anonimleşince bağlı kimlik kimseyi göstermez | 🟡 (süre `TODO(VERİ)`) |
| Etkinlik hatırlatmaları | `event_reminders` | Etkinlik bitene kadar | Hesap silinince hemen silinir | ✅ |
| Personel hesabı (e-posta, ad, parola özeti, TOTP sırrı şifreli, kurtarma kodu özetleri) | `users`, `staff_credentials`, `staff_recovery_codes` | Görev süresince | Görevden ayrılan personel **askıya alınır**, denetim kayıtlarındaki kimliği korunur; silme/anonimleştirme süreci `TODO(VERİ)` (belediye İK) | 🟡 |
| Denetim kayıtları (kim, ne, ne zaman, IP, tarayıcı) | `audit_logs` | **Değiştirilemez, silinemez** (veritabanı tetikleyicisi); süre `TODO(VERİ)` (öneri: 2 yıl) | Kayıtta kişisel veri en aza indirilir (fark alanlarında telefon numaraları maskelenir, parola/jeton gibi sırlar yazılmaz); süre dolunca arşivleme yöntemi hukukla belirlenecek | 🟡 |
| Uygulama logları (JSON, istek kimliği) | barındırma log sistemi | Öneri: **30 gün** | Telefon son 2 hane dışında maskeli; sağlayıcıda otomatik silme ayarlanacak (barındırma seçilince) | ⬜ |
| Yedekler (şifreli `pg_dump`) | yedek sunucusu + ikinci konum | **30 gün** (`RETENTION_DAYS`) | Süresi dolan yedek silinir; geri yüklenen eski bir yedekte silinmiş hesap varsa anonimleştirme işi ilk çalışmada yeniden uygular (iş idempotent) | ✅ (K-105) |
| Toplu bildirim (push) kampanyaları | `push_campaigns` | Rapor için kalır | Kişi hedefli kampanyada hedef kimlik listesi tutulur: süre `TODO(VERİ)` | 🟡 |

## 3. Hesap silme anında olanlar (sırasıyla, tek işlemde)
1. Hesap `DELETED`; telefon numarası giriş alanından çıkarılıp yalnızca 30 günlük inceleme süresi için ayrı alanda tutulur,
   oturumlar iptal edilir, cihazlar ve etkinlik hatırlatmaları silinir.
2. Gelecek randevular, kütüphane rezervasyonları ve etkinlik kayıtları iptal edilir (kontenjan diğer vatandaşlara açılır).
3. Açık kayıp/bulunan ilanları kapanır, ilandaki telefon silinir.
4. Açık yarışma gönderileri geri çekilir, onlara verilen oylar silinir; galeriye alınmış kopyası gizlenir.
5. Saatlik işler fotoğraf dosyalarını depodan siler.
6. **30 gün sonra** anonimleştirme (§2 tablosundaki "anonimleştirmede" sütunu).

Test: `apps/api/src/account/*.int.spec.ts`, ilgili modüllerin "KVKK" başlıklı entegrasyon testleri (her modülde zorunlu).

## 4. Veri sahibinin hakları — teknik karşılıkları
| Hak (KVKK m.11) | Uygulamada |
|---|---|
| Bilgi talep etme / erişme | Profil → "Verilerimi indir" (`GET /api/v1/me/export`, JSON): hesap, randevular, şikayetler, destekler, etkinlik kayıtları, kayıp/bulunan ilanları ve bildirimleri, yarışma gönderileri (galeri izni dahil) ve oyları |
| Düzeltme | Profil: ad, mahalle, bildirim tercihleri (`PATCH /api/v1/me`). Telefon değişikliği: yeni hesap (pilot) |
| Silme | Profil → "Hesabımı sil" (`DELETE /api/v1/me`); mağaza kuralları için web'den silme talep sayfası `TODO` (docs/MAGAZA.md) |
| İtiraz / şikayet | Veri sorumlusunun başvuru adresi `TODO(VERİ)` (aydınlatma metni) |
| Açık rızayı geri alma | Bildirim tercihleri anında kapatılabilir; konum izni cihaz ayarından; yarışma galeri izni için şimdilik başvuru (K-127) |

## 5. Bilinen eksikler (kod tarafı) ve öneriler
- ~~Süresi dolmuş/iptal edilmiş yenileme jetonları birikiyor~~ → K-110: süre bitiminden 30 gün sonra saatlik işle silinir
  (döndürülmüş eski jetonla deneme 30 gün boyunca aileyi iptal etmeye devam eder).
- Denetim kaydı saklama süresi ve arşivleme yöntemi hukukla belirlenmeli (tablo değiştirilemez olduğu için silme ayrı, kayıtlı bir
  yönetici işlemi olacak).
- Şikayet ve randevu kayıtlarının yasal saklama süresi belediyenin arşiv mevzuatından alınmalı; süre gelince anonim istatistik
  tablosuna devredilip kayıtlar silinebilir.
- Uygulama logları ve izleme (Sentry/eşdeğeri) için saklama ve yurt içi barındırma barındırma seçimine bağlı (K-102).

## 6. Gözden geçirme
Bu politika her yeni veri türü eklendiğinde (yeni tablo / yeni kişisel alan) ve en az yılda bir gözden geçirilir. Yeni modül
eklerken geliştirici kontrol listesi: (1) tabloya bu belgede satır ekle, (2) hesap silme ve anonimleştirme kodunu güncelle,
(3) "Verilerimi indir" çıktısına ekle, (4) KVKK entegrasyon testi yaz.
